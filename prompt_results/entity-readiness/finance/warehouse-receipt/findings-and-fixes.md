# Findings and fixes — warehouse receipt (source-only re-audit)

Re-derived from current `src/`; no tests and no live dispatcher run. Severity rubric per the prompt: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## WR-2026-01 — High [source-verified] — `sell_spot` guards one lot id but settles a different one under delivery enforcement

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` — guard block lines 218–248 builds `resolvedLotId` from `inventory.find(productId === crop && quantity > 0)` with **no** delivery-storage filter; `preflightLot` (lines 294–309) and the settlement `lot` (lines 404–417) apply `storageStructureId === 'elevator' || === deliveryDest`. Settlement calls `sellSpotLot(state, lot.id, …)` at lines 769–785.
- **Why:** with enforcement on (`hasDeliveryInfrastructure` at lines 84–100 or `enforceDelivery: true`) and two same-crop lots, the guard can check an unpledged first lot (and the bare `crop` key) while the consumed lot is a different, pledged lot at the elevator/delivery destination. A pledged grain lot can be sold without a recorded release — the hard sale guard is bypassed and cash/inventory move on encumbered collateral. This is a source-derived reachable branch, not a runtime proof.
- **Fix:** resolve the sale lot **once** using the settlement predicate (including `enforceDelivery`, `deliveryDest` and `storageStructureId`), then call `lienSaleGuard(state.programsState?.applications ?? [], resolvedLot.id)` on that exact id immediately before `sellSpotLot`; delete the second, differently-filtered `resolvedLotId` lookup at lines 221–231. Keep `enablingTool: lien.enablingTool` in the refusal.
- **Positive regression:** two corn lots, the earlier unpledged and not at the elevator, a later pledged lot at `deliveryDest`, `enforceDelivery: true`, `sell_spot` with only `crop`/`quantity` → `SALE_REQUIRES_LIEN_RELEASE`, cash and inventory unchanged.
- **Negative regression:** same setup with the later lot unpledged → one `OK` sale, only that lot's quantity removed, cash debited once.

## WR-2026-02 — High [source-verified] — a warehouse receipt can be filed for any inventory lot, not stored grain

- **Where:** `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (lines 178–198) checks only non-blank id and `state.inventory.find(...)`; `src/farmbench/tools/registry/finance-credit.ts#record_warehouse_receipt` (lines 1362–1404) likewise only rejects `UNKNOWN_LOT`. `eligibleCollateralFromState` prices every receipted lot through `#collateralOutletLotDecision` (lines 242–248), and `collateralAdvanceCents` advances 60% of `grainWithReceiptsCents`.
- **Why:** the instrument is documented as a receipt "on stored grain", but a clean diesel lot (`fuelLotCollateralValueCents` returns full `lot.valueCents`), flower lot, forage lot or finished-good lot can be receipted and pad the borrowing base. Materially misleading and economically exploitable; it also makes non-grain outlets relevant to the receipt path.
- **Fix:** in `recordWarehouseReceipt`, after resolving the lot require a grain/oilseed handling class (e.g. catalog `grainHandling.profiles` `handling_class === 'grain' | 'oilseed'`, or `isOilseedWeightLot`) and a positive stored quantity with a storage structure; throw a typed error. In the tool handler, catch it and return `INELIGIBLE_RECEIPT_LOT` with `enablingTool: 'get_inventory'` before appending any `WAREHOUSE_RECEIPT_PREFIX` marker. Keep the existing idempotence check.
- **Positive regression:** a stored corn lot receives a receipt; `grainWithReceiptsCents` and `borrowingBaseFromState` rise by `lot.valueCents` and `round(0.6 * lot.valueCents)`.
- **Negative regression:** a diesel or flower lot is refused; `programsState.applications` and the borrowing base are byte-identical to pre-call state (the dispatcher exposes `stateHashBefore`).

## WR-2026-03 — Medium [source-verified] — receipt state is hidden until a pledge/breach/default exists, and absent from `get_lender_status`

- **Where:** `src/farmbench/engine/observe.ts#lenderObservation` returns `undefined` when there are no pledge ids, breaches and no defaulted loan (lines 3964–3970), so `receiptedGrainCents`, `pledgedLots[].warehouseReceipt` and `advanceCents` are never emitted for a receipted-but-unpledged lot; `src/farmbench/tools/registry/finance.ts#get_lender_status` (lines 1647–1770) publishes `pledgedCollateral`, payoff/released ids and the borrowing base but no receipt flag or next-tool hint.
- **Why:** the agent files a receipt and cannot observe it or the next enabling tool (`pledge_collateral`) until it guesses the pledge call; this is material hidden state on the instrument's first stage.
- **Fix:** change the early return to also consider `state.inventory.some((lot) => hasWarehouseReceipt(applications, lot.id))`; add `receiptedLotIds` with per-lot value to `LenderObservation`; in `get_lender_status` add `receiptedGrainCents`, `warehouseReceipt` per pledged/receipted lot, and `enablingTool: 'pledge_collateral'` when a receipt is unfiled-as-pledge, `pay_off_lien`/`release_lien` after pledge.
- **Positive regression:** after `record_warehouse_receipt` with no pledge, `buildObservation(state).lender` is present, shows the lot and `receiptedGrainCents`, and names `pledge_collateral`.
- **Negative regression:** a farm with no receipt, pledge, breach and no default still has `lender === undefined` and `get_lender_status` reports a zero receipt bucket.

## WR-2026-04 — Low [source-verified] — non-grain sale outlets drop `enablingTool` on `SALE_REQUIRES_LIEN_RELEASE`

- **Where:** `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (lines 208–211), `#sell_forage` (lines 764–773) and `#sell_product` (lines 1006–1015) return the refusal code and `reason` but omit `lien.enablingTool`, although `lienSaleGuard` supplies it via `lienSaleDecision`. The grain outlets (`markets-tool-sell-spot.ts` line 244, `market-channels.ts#pledgedLotRefusal`, `marketing-contracts.ts#settleDueContract` line 1447) do publish it.
- **Fix:** add `enablingTool: lien.enablingTool ?? 'pay_off_lien'` to those three refusal `data` objects (or spread the guard result), so every outlet's refusal carries the same next tool as the badge.
- **Positive regression:** a receipted-and-pledged forage/finished-good lot sold through those tools returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien` (then `release_lien` after payoff).
- **Negative regression:** an unpledged lot still sells and no `enablingTool` appears on an `OK` result.

## WR-2026-05 — Low [source-verified] — public `pledgedSaleAllowed` still omits the enabling tool

- **Where:** `src/farmbench/engine/lender.ts#pledgedSaleAllowed` (lines 945–957) returns only `{allowed, code, reason}`; `#lienSaleDecision` (lines 856–871) is the only caller that adds `enablingTool`. The helper is exported through `src/farmbench/public/engine.ts#…` and `engine-finance.ts`, so an external caller of the raw helper gets a block with no next step.
- **Fix:** derive the enabling tool inside `pledgedSaleAllowed` from `(pledged, lenderConsent)` plus the payoff/release flags, or make the public export point at `lienSaleDecision` and keep `pledgedSaleAllowed` engine-private.
- **Positive regression:** direct call of the exported helper on a pledged, unpaid lot returns `pay_off_lien`.
- **Negative regression:** an unpledged or released lot returns `{allowed: true}` with no hint field.

## Resolved since prior audit

- **WR-01 (resolved, source-verified):** `eligibleCollateralFromState` (lines 238–311) filters inventory by `hasWarehouseReceipt` before pricing; an unreceipted lot contributes zero to `grainWithReceiptsCents`.
- **WR-02 (resolved, source-verified):** `pledge_collateral` returns `INELIGIBLE_COLLATERAL` with `enablingTool: 'record_warehouse_receipt'` for a stored lot without a receipt (lines 808–829); `record_warehouse_receipt` returns `UNKNOWN_LOT` for an invented id (lines 1378–1381).
- **WR-03 (mostly resolved, source-verified):** `lienSaleGuard` results do carry `enablingTool` because `lienSaleDecision` adds it; `sell_spot` also checks the crop key. Residual items are WR-2026-01/04/05 above. Exact-id-only `isCollateralPledged` remains, but the documented pending-pledge alias path records under a caller id that is never a real lot id, so no normal grain lot is missed.
- **WR-04 (partially resolved, source-verified):** `LenderObservation` now carries `warehouseReceipt`, `receiptedGrainCents`, `advanceCents`, `enablingTool` and `payoffEnablingTool` (observe.ts 3720–3737, 3985–3999). The gating/exposure gap is WR-2026-03.
- **Verified present (source-verified):** `resolveCollateralValueCents` (state-derived value, receipt-required for lots), idempotent `recordCollateralPledge`, payoff-gated `recordLienRelease`, once-only `sellSpotLot` settlement, and the single NAV inventory bucket in `collectRawSums` (scoring.ts 771–779).

## Verdicts

Technical support: **Partially functional**. Economic viability: **Not verifiable** (no authorized fixed-seed run; runtime not re-probed).
