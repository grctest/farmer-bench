# Findings and fixes

Severity: **High** = defeats the lien or lets collateral capacity be minted without new collateral; **Medium** = material agent trap or authority split; **Low** = correctness, observability or documentation defect.

| ID | Sev | Finding | Stage |
| --- | --- | --- | --- |
| F-01 | High | Pledged inventory is consumed and re-minted as unpledged lots by processing, TMR mixing, donation, feeding, and unguarded `sellSpotLot` callers | 4 |
| F-02 | High | `sell_spot` guards one lot and settles another once delivery enforcement is active | 4 |
| F-03 | High | `release_lien` un-releases on a repeat call; the payoff marker is reusable after re-pledge | 4, 5 |
| F-04 | High | `pay_off_lien` is not bound to the secured debt; zero operating balance yields a free payoff | 5 |
| F-05 | High | Warehouse receipt is a free self-attestation on any inventory lot; "stored grain" is never checked | 2 |
| F-06 | Medium | Persisted operating-line limit is never re-derived after collateral is sold | 3 |
| F-07 | Medium | The same lot is valued in both the borrowing base and the pledge headroom | 3 |
| F-08 | Medium | `request_credit` collateral does not underwrite the loan; the pending pledge bypasses the receipt gate | 3 |
| F-09 | Medium | `pledge_collateral` advertises livestock but cannot pledge a herd | 3 |
| F-10 | Medium | Grain-collateral loop has no opening grain and a day-275 rollover | 1 |
| F-11 | Medium | Orientation gaps: no release tool, no receipted-lot list, credit status omits headroom | 1 |
| F-12 | Low | `pledge_collateral` reports headroom including a released lot | 3 |
| F-13 | Low | No invariant or cleanup for stale pledge/receipt/payoff/release markers | 2, 5 |
| F-14 | Low | `LIEN_LOCK_MODE` is a dead constant; the central memo-only hypothesis is disconfirmed | 4 |
| F-15 | Low | Terminal insolvency recovery ignores liens despite the scoring documentation | 5 |

---

## F-01 (High) — Pledged inventory is consumed and re-minted as unpledged lots

**Evidence.**
- `src/farmbench/engine/markets.ts#sellSpotLot` has no lien check; it consumes the lot at line 1053. Several settlement callers reach it without a prior guard: `src/farmbench/engine/lease-engine.ts#settleDueCropShare` (line 1333), `src/farmbench/tools/registry/community.ts` co-op delivery (line 732) and neighbour sale (line 1102), `src/farmbench/tools/registry/markets.ts` forage sale (line 869), and `src/farmbench/tools/registry/advanced-systems.ts` negotiated sale (line 780).
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` consumes the source lot through `consumeInventoryQuantity` (line 1050) and mints `VAL-LOT-…` (line 1060); `PROCESSING_LINES` accepts milk, produce, meat and flower inputs.
- `src/farmbench/tools/registry/inputs.ts` `mix_tmr` debits feed lots (lines 1078-1092) and mints `TMR-…` (line 1093).
- `src/farmbench/engine/postharvest.ts#processHarvestLot` mints `<lot>-GRADED` (lines 630-638).
- `src/farmbench/tools/registry/community.ts` `donate` reduces the lot (lines 1482-1497).
- `src/farmbench/tools/livestock/registry-livestock.ts` feed debits lots (lines 893-916); `src/farmbench/engine/automation-effects.ts#autoFeed` draws `FEED_PRODUCTS` (lines 105-200).
- None of these handlers calls `lienSaleGuard`/`lienSaleStatusForLot` (grep over `src/farmbench`). The pledge marker stays on the old lot id.

**Impact.** A pledged lot's value becomes an unpledged finished good, TMR lot, herd reserve or cash at a secondary outlet. The lender's collateral disappears without a release, and the only trace is a dangling pledge marker.

**Fix.** Put `lienSaleGuard` inside `src/farmbench/engine/markets.ts#sellSpotLot` (return a typed refusal or throw a `ToolInputError` with `enablingTool`) so all 13 callers inherit it; add `assertLienClearForConsumption(state, lotId)` to `src/farmbench/engine/lender.ts` and call it at each non-sale consumer above before mutation. Alternatively copy `collateral_pledge:`/`warehouse_receipt:`/`lender_payoff:`/`lien_release:` markers onto the output lot id in `processValueAddedBatch`, `mix_tmr` and `processHarvestLot`, so the lien follows the value.

## F-02 (High) — `sell_spot` guards one lot and settles another

**Evidence.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`: the lien block (lines 218-248) resolves `recordedLotId` as the first lot with `productId === crop && quantity > 0`; the settlement block (lines 405-417) resolves the first delivered/elevator lot. Delivery enforcement is active once `state.elevator` exists (written by `src/farmbench/engine/elevator.ts#persistElevatorSettlement`, lines 1245-1252; tested at `markets-tool-sell-spot.ts` line 87) or when the caller passes `enforceDelivery: true`. The handler's local check also disagrees with canonical `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` (line 278 returns true for `configId: 'standard'`). Live chain: `sell_spot` → `lienSaleGuard` → `sellSpotLot` (`src/farmbench/engine/markets.ts#sellSpotLot`).

**Impact.** With an unpledged on-farm lot ordered before a pledged elevator lot, the guard passes and the pledged lot settles. With the reverse order, a safe sale is refused. Both outcomes are seed-independent ordering effects.

**Fix.** In `sellSpotToolEntries`, resolve the settlement lot once before the lien block and use its id for the guard, the delivery check and `sellSpotLot`; or move `lienSaleGuard` into `markets.ts#sellSpotLot` so the lot being consumed is the lot checked.

## F-03 (High) — `release_lien` un-releases; the payoff marker is reusable

**Evidence.** `src/farmbench/engine/lender.ts#recordLienRelease` lines 807-815: when `hasLienRelease` is already true it returns the list *without* the release marker, while `src/farmbench/tools/registry/finance-credit.ts` `release_lien` line 990 still reports `released: true`. `deriveCollateralFunds` (`lender.ts#deriveCollateralFunds`) re-includes unreleased pledges, so `borrow_operating_line` (`src/farmbench/tools/registry/finance.ts`) sees headroom again. `recordLienPayoff` is never cleared by a new `recordCollateralPledge`, so a re-pledged id can be released again for free.

**Impact.** A repeated release restores the lien block *and* the collateral headroom; the payoff artifact persists across a new pledge, so the release gate can be satisfied without a second payment.

**Fix.** Make `recordLienRelease` idempotent (return unchanged when the marker exists or always append it), have `release_lien` report `alreadyReleased`, and in `recordCollateralPledge`/`pledge_collateral` clear stale `lender_payoff:`/`lien_release:` markers atomically when a new lien starts (or refuse the re-pledge).

## F-04 (High) — `pay_off_lien` is not bound to the secured debt

**Evidence.** `src/farmbench/tools/registry/finance-credit.ts` `pay_off_lien` lines 1042-1046 pays only `accountBalanceCents(state.ledger,'operating_loan')`; lines 1047-1064 record the payoff with zero cents when that balance is zero. `pledge_collateral` persists no loan id (lines 876, 889 use `loanId` only in the notice/data). Term loans (`state.finance.termLoans`) are untouched.

**Impact.** A pledge securing an equipment/storage term loan can be released by paying an unrelated operating line, or for free when the operating line is zero, while the term debt remains.

**Fix.** Persist `collateral_loan:<collateralId>:<loanId>` on pledge (and from `request_credit`), require `pay_off_lien` to settle that loan's balance, and refuse a zero-payoff artifact while any bound secured debt remains.

## F-05 (High) — Warehouse receipt is a free self-attestation on any lot

**Evidence.** `src/farmbench/engine/lender.ts#recordWarehouseReceipt` checks only `state.inventory.find(id)`; `src/farmbench/tools/registry/finance-credit.ts` `record_warehouse_receipt` does the same and posts no fee. `eligibleCollateralFromState` filters by the `warehouse_receipt:` marker and never reads `productId` or `storageStructureId`. `src/farmbench/engine/scenario.ts` `INVENTORY` shows the opening lots are diesel, layer-ration, straw and spare parts.

**Impact.** Any inventory can be turned into "grain with receipts": no storage structure, no grain product and no warehouse counterparty are required. The borrowing base and the persisted line limit follow.

**Fix.** In `recordWarehouseReceipt`, require a grain/oilseed lot in a real storage structure and a persisted receipt record (issuer, quantity, grade, dates); in `eligibleCollateralFromState`, reject lots without a structure or with a non-grain product.

## F-06 (Medium) — Persisted operating-line limit is never re-derived

**Evidence.** `lender_line_limit:<year>:cents` is written only by `file_lender_package` (`src/farmbench/tools/registry/finance-credit.ts` line 710, `lenderLineLimitFundKey`). `borrow_operating_line` reads it (`src/farmbench/tools/registry/finance.ts` line 388) and checks `debt + amount` against it; no sale or Night pass rewrites it.

**Impact.** Receipt grain → file package → raise limit → sell unpledged grain → keep drawing against the old ceiling. The live `lineLimit` in `get_lender_status` can be far below the persisted one, but the draw follows the persisted value.

**Fix.** Re-derive at each draw and nightly: `min(persisted, operatingLineLimit(tierCap, borrowingBaseFromState(state), packageStatus, band))`; invalidate the fund key on any inventory consumption in `finance/lending-night.ts#covenantsNight`.

## F-07 (Medium) — The same lot is valued twice

**Evidence.** `src/farmbench/engine/lender.ts#eligibleCollateralFromState` → `borrowingBaseFromState` → `file_lender_package` (line limit). `src/farmbench/engine/credit.ts#pledgedCollateralHeadroomCents` → `borrow_operating_line` (headroom added to the same limit, `src/farmbench/tools/registry/finance.ts` line 397; `src/farmbench/engine/finance.ts#borrowOperatingLine`). Neither excludes pledged lots from the borrowing base.

**Impact.** A receipted+pledged lot contributes once to the line limit and again to the draw headroom, so the effective ceiling exceeds the tier cap by the advance rate on pledged value.

**Fix.** Exclude pledged-and-unreleased lots from `eligibleCollateralFromState`, or use `max(limit, headroom)` instead of `limit + headroom`; publish one collateral-capacity authority.

## F-08 (Medium) — `request_credit` collateral does not underwrite and bypasses the receipt gate

**Evidence.** `src/farmbench/tools/registry/finance-credit.ts` `request_credit` passes rating and prerequisites to `creditDecision` (`src/farmbench/engine/credit.ts#creditDecision`), which has no collateral input. `recordPendingPledge` checks only non-blank ids (`lender.ts#recordPendingPledge`), and `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` records the pledge (lines 998-1015) without `resolveCollateralValueCents`.

**Impact.** The approved amount is independent of collateral, and a pending pledge can attach to an invalid/unreceipted id at disbursement, creating pledge markers the agent never validated.

**Fix.** Cap the approved amount by pledge headroom when a collateral id is supplied, and validate the pledge at disbursement (refuse and clear with an enabling tool if it does not resolve).

## F-09 (Medium) — Livestock collateral is advertised but unsupported

**Evidence.** `src/farmbench/tools/registry/finance-credit.ts` `pledge_collateral` description says "grain, equipment or livestock"; `src/farmbench/engine/lender.ts#EligibleCollateral` has `livestockWithIdCents`; `lender.ts#resolveCollateralValueCents` searches only `state.machinery`, `state.structures` and `state.inventory`.

**Impact.** An agent following the description gets `UNKNOWN_COLLATERAL` for a herd id, while the status readout still advertises livestock collateral value.

**Fix.** Add a herd branch (`herd.valueCents` gated on animal id/health evidence and a lien-aware sale gate) or remove livestock from the description and `EligibleCollateral`.

## F-10 (Medium) — Grain-collateral loop has no opening grain and a day-275 rollover

**Evidence.** `src/farmbench/engine/scenario.ts` `INVENTORY` has no grain at opening (diesel, layer-ration, straw, spare parts), so grain collateral must be bought (feed/seed products are in the input catalog) or harvested first. `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY` is 275 and `OPERATING_LINE_CENTS` is 5,000,000.

**Impact.** The grain leg cannot exist on day 1 without a purchase, and the operating-line rollover at day 275 is the natural review point, so the usable window in year one is harvest-dependent and may be short. This is an inference from the opening state and the calendar, not a measured season (no season was run).

**Fix.** Either ship opening grain inventory or a documented pre-season grain-purchase path, or move the collateral review window after typical harvest; add a seed-1 probe that receipts a harvested lot, pledges it, draws, releases and sells to prove the loop inside one year.

## F-11 (Medium) — Orientation gaps

**Evidence.** `src/farmbench/tools/registry/finance.ts` `get_lender_status` publishes `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds` but no `release_lien` enabling tool; `src/farmbench/engine/observe.ts#lenderObservation` returns `undefined` unless a pledge/breach/default exists and names only `payoffEnablingTool`; `get_credit_status` `availableLineCents` omits headroom that `borrow_operating_line` accepts.

**Impact.** An agent holding a posted payoff is not pointed at `release_lien`; receipted-but-unpledged lots are invisible; the credit readout understates the line.

**Fix.** Add per-id `nextTool` hints (`release_lien`/`pay_off_lien`/`record_warehouse_receipt`), list receipted lot ids with pledge status, emit the lender block whenever a receipt exists, and include headroom in `availableLineCents`.

## F-12 (Low) — Pledge headroom readout includes a released lot

**Evidence.** `src/farmbench/tools/registry/finance-credit.ts` lines 854-857 call `pledgedCollateralHeadroomCents(funds)` without an applications list, so `pledgedCollateralValueCents` does not filter released ids (`src/farmbench/engine/credit.ts#pledgedCollateralValueCents`). The draw path does pass applications (`finance.ts` lines 389-392).

**Impact.** The pledge result over-reports headroom for a re-pledged released lot.

**Fix.** Pass the post-pledge applications list: `pledgedCollateralHeadroomCents(funds, [...applications, COLLATERAL_PLEDGE_PREFIX + collateralId])`.

## F-13 (Low) — No invariant or cleanup for stale markers

**Evidence.** `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` has no warehouse/pledge/lien rule (grep under `engine/state`); markers are append-only in `applications`.

**Impact.** Dangling receipts, pledges, payoffs and releases survive sale and can only be noticed by reading status.

**Fix.** Add a bounded consistency check to `assertProgramsState`, and retire markers when the asset is sold or the lien pair completes.

## F-14 (Low) — `LIEN_LOCK_MODE` is dead; memo-only hypothesis disconfirmed

**Evidence.** `src/farmbench/engine/transaction-friction.ts` defines `LIEN_LOCK_MODE = 'memo_only'` (line 362) and `describeLienLock` (line 365); neither is imported anywhere in `src/farmbench` (grep). The guarded sale outlets return before settlement (see `markets-tool-sell-spot.ts` lien block, `market-channels.ts` line 818).

**Impact.** None directly; it is documentation. But the audit hypothesis "guard reports and still settles" is false for the main sale outlets; the real risk is the uncovered consumption paths (F-01) and the lot mismatch (F-02).

**Fix.** Delete the dead constant or wire it into a real policy read so it cannot be mistaken for enforcement.

## F-15 (Low) — Terminal insolvency recovery ignores liens

**Evidence.** `src/farmbench/engine/fsa.ts#insolvencyRecovery` takes `debtCents`, `assetsCents` and `recoveriesCents`; it has no lien/pledge input. `lat.md/scoring.md#NAV and outcomes` says liens change recovery priority through this function; `src/farmbench/season/attempt.ts#terminalSettlementPosting` posts only the forced-basis payout.

**Impact.** Pledged inventory is pooled with all inventory in the terminal settlement; the documented lien-aware priority does not exist.

**Fix.** Either add secured-claim handling to `insolvencyRecovery` (a `securedCreditorsCents` bucket fed from pledges) or correct the documentation.

---

## What works (kept for the record)

- Pledge markers are idempotent and funds are keyed by collateral id (`lender.ts#recordCollateralPledge`, `credit.ts#collateralValueKey`).
- Released pledges stop adding headroom on the draw path (`deriveCollateralFunds` → `hasLienRelease`).
- Named-lot cash sales, elevator settlement, limit fills, forward delivery, and the machinery/structure/lease/energy/manure/perennial/fish outlets all refuse pledged lots with an enabling tool.
- NAV is deliberately lien-agnostic (LC-16): pledge/release moves no NAV bucket; the sale moves inventory value to cash once (`scoring.ts#collectRawSums`, `markets.ts#sellSpotLot`).
