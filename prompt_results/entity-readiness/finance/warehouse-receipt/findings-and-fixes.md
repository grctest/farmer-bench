# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/finance-09-warehouse-receipt.md`. All findings are `source-verified`; no dispatcher probe was run.

## Ranking

| ID | Severity | Title | Stage |
|---|---|---|---|
| [WR-05](#wr-05) | High | Warehouse receipt accepts any inventory lot, not stored grain | 1, 2, 7 |
| [WR-06](#wr-06) | High | `sell_spot` lien precheck can miss the lot actually sold under delivery enforcement | 4 |
| [WR-07](#wr-07) | Medium | `request_credit` records a pending pledge without validating collateral or receipt | 3 |
| [WR-08](#wr-08) | Medium | A released lot cannot be re-pledged; the call returns `OK` with no lien and no headroom | 3, 7 |
| [WR-09](#wr-09) | Medium | Lender observation/readout omits per-lot next tool and payoff amount; absent before any pledge | 6 |
| [WR-10](#wr-10) | Low | Night limit-order lien refusal hard-codes `release_lien` | 4 |
| [WR-11](#wr-11) | Low | `lat.md` has no warehouse-receipt contract or tool entry | docs |
| [WR-12](#wr-12) | Low | Invariants do not validate receipt/pledge/payoff/release markers; sold-lot markers persist | 7 |
| [WR-13](#wr-13) | Low | Repeated `release_lien` appends a duplicate notice instead of an idempotent response | 5 |

Resolved prior findings confirmed in current source: WR-01 (`eligibleCollateralFromState` is receipt-gated), WR-02 (`pledge_collateral` returns `INELIGIBLE_COLLATERAL` with `record_warehouse_receipt` for un-receipted lots; unknown receipt lot rejected). WR-03's enabling-tool half is present (`lienSaleDecision` adds `pay_off_lien`/`release_lien`), though the crop-key/lot-selection gap remains as WR-06. WR-04's receipt status is now present in the lender observation (`warehouseReceipt`, `receiptedGrainCents`) but the pre-pledge visibility gap remains as WR-09.

<a id="wr-05"></a>
## WR-05 (High) — Warehouse receipt accepts any inventory lot, not stored grain

**Where:** `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `#eligibleCollateralFromState`; `src/farmbench/tools/registry/finance-credit.ts#record_warehouse_receipt`.

**Problem:** `recordWarehouseReceipt` only checks that the id exists in `state.inventory`; `eligibleCollateralFromState` only checks `hasWarehouseReceipt`. Neither checks the product is stored grain (or even positive quantity / not a finished good). The standard opening inventory contains diesel (`L-001`), layer ration, straw bedding and spare parts and no grain. Receipting diesel and calling `get_lender_status` raises `grainWithReceiptsCents` by its full book value (120,000 cents) and the 60% borrowing base by 72,000 cents. With a filed package that also raises the persisted line limit; with pledge it raises draw headroom.

**Fix:**
1. Add a single `isStoredGrainLot(lot, catalog?)` predicate (crop product with a bushel/oilseed handling class and `quantity > 0`), used by `recordWarehouseReceipt`, `resolveCollateralValueCents` and `eligibleCollateralFromState`.
2. Reject non-grain lots in `record_warehouse_receipt` with a specific code (e.g. `NOT_STORED_GRAIN`, `enablingTool` not needed), leaving state unchanged.
3. Keep `collateralOutletLotDecision` for refusal/quarantine/contamination handling.

**Regression scenarios:**
- Positive: a harvested, stored corn lot with `quantity > 0`; `record_warehouse_receipt` returns `OK`, `grainWithReceiptsCents` equals the lot value, borrowing base rises by 60%.
- Negative: standard opening `L-001` (diesel) and `L-002` (layer-ration); `record_warehouse_receipt` returns `NOT_STORED_GRAIN`, `grainWithReceiptsCents` stays 0, and no `warehouse_receipt:` marker is written.

<a id="wr-06"></a>
## WR-06 (High) — `sell_spot` lien precheck can miss the lot actually sold

**Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (lien block around lines 214–240 vs later lot selection around lines 394–415).

**Problem:** The lien precheck picks the first inventory lot for the crop ignoring `storageStructureId`; actual lot selection with `enforceDelivery` on prefers an elevator/delivery-destination lot. If the first crop lot is unpledged and a later elevator lot is pledged, the precheck passes on `[firstLotId, crop]` and settlement sells the pledged lot. A second bypass shape is a crop key that differs from the pledged lot id when no named lot is supplied. The lot badge/query and the actual settlement can therefore disagree.

**Fix:** Resolve the candidate lot once (same predicate as settlement: named id, then the delivery-aware crop selection), then call `lienSaleStatusForLot(state, resolvedLot.id)` before settlement. As defense in depth, repeat the guard on the final `lot.id` immediately before `sellSpotLot`. Drop the bare `crop` id from the guard list unless no lot exists (it is not a collateral id).

**Regression scenarios:**
- Positive: two corn lots, both unpledged, delivery enforcement on; `sell_spot` succeeds and removes one lot.
- Negative: two corn lots — first unpledged, second pledged and stored at `elevator`; `sell_spot` with `enforceDelivery` returns `SALE_REQUIRES_LIEN_RELEASE`, `lotId` names the pledged lot, `enablingTool: pay_off_lien`, and state is unchanged.

<a id="wr-07"></a>
## WR-07 (Medium) — `request_credit` records a pending pledge without validating collateral

**Where:** `src/farmbench/tools/registry/finance-credit.ts#request_credit` (pending-pledge block) and `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`.

**Problem:** `request_credit` accepts a caller-supplied `collateralId`, calls `recordPendingPledge` with no existence/receipt check, and at disbursement `settleDueCreditDisbursements` records a real `collateral_pledge:` marker. An invented id or an un-receipted lot becomes a binding pledge, bypassing the `INELIGIBLE_COLLATERAL` gate in `pledge_collateral` and locking a lot the agent never intended to pledge.

**Fix:** Before `recordPendingPledge`, validate `collateralId` through `resolveCollateralValueCents` (which requires a live receipt for lots) and require the lot to be a stored-grain lot; return `UNKNOWN_COLLATERAL` or `INELIGIBLE_COLLATERAL` (with `enablingTool: record_warehouse_receipt`) before any schedule is created. Re-validate in `settleDueCreditDisbursements` in case state changed between approval and disbursement.

**Regression scenarios:**
- Positive: `request_credit` with a receipted stored-grain lot id schedules and pledges exactly that lot.
- Negative: `request_credit` with `collateralId: 'L-NOT-A-LOT'` returns `UNKNOWN_COLLATERAL`; with an un-receipted stored lot returns `INELIGIBLE_COLLATERAL`; no scheduled disbursement and no `collateral_pledge_pending:` marker is written.

<a id="wr-08"></a>
## WR-08 (Medium) — Released lot cannot be re-pledged

**Where:** `src/farmbench/engine/lender.ts#recordCollateralPledge`, `#isCollateralPledged`, `#pledgedCollateralIds`; `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral`.

**Problem:** `recordLienRelease` leaves both `collateral_pledge:<id>` and `lien_release:<id>` in `applications`. A later `pledge_collateral` sees `isCollateralPledged === true`, so `recordCollateralPledge` does not add a new marker and the old release marker keeps the id in `pledgedCollateralIds` excluded and `pledgedCollateralValueCents` filtered out. The handler still returns `OK` (with `alreadyPledged: true` and zero headroom), and `lienSaleGuard` still allows a sale. The agent believes the lot is pledged while it is not.

**Fix:** Treat re-pledge as a state transition: in `recordCollateralPledge` (or the `pledge_collateral` handler) when `hasLienRelease(applications, id)` is true, remove the old `lien_release:<id>`, `lender_payoff:<id>` and stale `collateral_secured:<id>:*` markers and add a fresh pledge (optionally resetting the notice). Alternatively refuse explicitly with `ALREADY_RELEASED` and an `enablingTool` that re-records the receipt/pledge, so the state never silently disagrees with the response.

**Regression scenarios:**
- Positive: receipt → pledge → payoff → release → `pledge_collateral` again; the call returns `OK`, a new active pledge is recorded, `lienSaleGuard` is blocked again and headroom is 60% of the lot.
- Negative: receipt → pledge → `release_lien` without a payoff still returns `PAYOFF_REQUIRED`; a second pledge before release still leaves exactly one `collateral_pledge:` marker and no doubled headroom.

<a id="wr-09"></a>
## WR-09 (Medium) — Lender observation omits per-lot next tool/payoff amount and pre-pledge receipt visibility

**Where:** `src/farmbench/engine/observe.ts#lenderObservation`; `src/farmbench/tools/registry/finance.ts#get_lender_status`.

**Problem:** When a pledge exists, `lenderObservation` returns a global `payoffEnablingTool: 'pay_off_lien'` but no per-lot `enablingTool` (`release_lien` after payoff) and no payoff amount. `get_lender_status` reports `lienPayoff`/`lienRelease` booleans and `payoffReadyIds` but no next action. Before any pledge, `lenderObservation` returns `undefined` (only breaches/defaults keep it), so a receipted but unpledged lot is invisible in the observation even though its value already moves the borrowing base. The saleable-lot slice does expose `lienTool`, so the data exists in only one of the three read surfaces.

**Fix:** In `lenderObservation` always emit a receipted-lot summary (or at least the aggregate) when any `hasWarehouseReceipt` lot exists; add per-pledged-lot `enablingTool: hasLienPayoff ? 'release_lien' : 'pay_off_lien'` and `payoffCents` (operating line balance or bound loan balance) using the same `lienSaleDecision` authority. Mirror those fields into `get_lender_status.pledgedCollateral`.

**Regression scenarios:**
- Positive: after receipt + pledge, `buildObservation().lender.pledgedLots[0].enablingTool` is `pay_off_lien` and `payoffCents` equals the operating-line principal; after payoff it becomes `release_lien`; a receipted unpledged state publishes the grain/collateral value without listing a lien.
- Negative: no receipted lots and no pledge → no phantom `receiptedGrainCents`, no `pledgedLots`, no false block.

<a id="wr-10"></a>
## WR-10 (Low) — Night limit-order lien refusal hard-codes `release_lien`

**Where:** `src/farmbench/engine/market-system.ts` (`settleLimitOrdersNight`, block result around line 1742).

**Problem:** The refusal sets `enablingTool: 'release_lien'` unconditionally. Before a payoff artifact exists (`lienSaleGuard` would return `pay_off_lien`), the agent is told the wrong next step and a `release_lien` call returns `PAYOFF_REQUIRED`.

**Fix:** `enablingTool: lien.enablingTool ?? 'release_lien'`.

**Regression scenarios:**
- Positive: a pledged lot with no payoff blocked at Night reports `pay_off_lien`; after `pay_off_lien` it reports `release_lien`.
- Negative: an unpledged lot is not blocked and no enabling tool is returned.

<a id="wr-11"></a>
## WR-11 (Low) — `lat.md` has no warehouse-receipt contract or tool entry

**Where:** `lat.md/finance.md` (lender covenants/collateral section), `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md`.

**Problem:** A full grep of `lat.md/*.md` for `warehouse` returns no hits. The agent-facing knowledge graph does not mention `record_warehouse_receipt`, `grainWithReceiptsCents`, or the receipt→pledge→payoff→release loop, so a design-doc-driven agent cannot discover the instrument from the required reading.

**Fix:** Add a `Warehouse receipts` subsection to `lat.md/finance.md#Lender covenants and collateral` citing `WAREHOUSE_RECEIPT_PREFIX`, `recordWarehouseReceipt`, `hasWarehouseReceipt`, `eligibleCollateralFromState` and `record_warehouse_receipt`; add the tool name to the finance group in `tool-catalog.md`/`tools.md`.

**Regression scenarios:**
- Positive: a `lat locate`/grep for `record_warehouse_receipt` and `grainWithReceiptsCents` resolves in the doc tree plus source.
- Negative: doc links cannot point at an unregistered tool name (reuse the existing schema/coverage check).

<a id="wr-13"></a>
## WR-13 (Low) — Repeated `release_lien` appends a duplicate notice

**Where:** `src/farmbench/tools/registry/finance-credit.ts#release_lien`.

**Problem:** When `hasLienRelease(applications, collateralId)` is already true, the handler still falls through to `recordLienRelease` and unconditionally appends a `LIEN_RELEASED` notice (with `uniqueNoticeId` suffix) and increments `credit_request_seq`. State money and markers are not duplicated, but a repeated call is not side-effect-free as required for idempotency, and no `alreadyReleased` flag is returned.

**Fix:** After validating the pledge and payoff, if `hasLienRelease(applications, collateralId)` is true, return `{ state, code: 'OK', data: { collateralId, released: true, alreadyReleased: true } }` before building a notice.

**Regression scenarios:**
- Positive: first `release_lien` writes one `lien_release:` marker and one notice; a second call returns `alreadyReleased: true`, adds no notice, and leaves applications and funds byte-identical.
- Negative: `release_lien` without a payoff still returns `PAYOFF_REQUIRED` and writes nothing.

<a id="wr-12"></a>
## WR-12 (Low) — Invariants do not validate collateral markers; sold-lot markers persist

**Where:** `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (called by `invariants.ts#assertStateInvariants`).

**Problem:** `programsState.applications` validates only string shape and uniqueness. It never checks that a `warehouse_receipt:` id is a live grain lot, that a `collateral_pledge:` id resolves to a live asset, or that a `lien_release:` is backed by a payoff and pledge. After a released lot is sold, its `collateral_pledge:` marker remains and `get_lender_status` continues to list it in `pledgedCollateralIds`/`pledgedCollateral` with a null value.

**Fix:** Add a marker validators pass in `assertProgramsState`: require `warehouse_receipt:<lot>` to match a live stored-grain lot, `collateral_pledge:<id>` to match a live lot/machine/structure, and `lien_release:<id>` to have both a pledge and a payoff marker; reject duplicates (already rejected). Prune or filter sold-lot markers in `lenderObservation` and `get_lender_status`.

**Regression scenarios:**
- Positive: a valid receipted/pledged/payoff/released state passes `assertStateInvariants`.
- Negative: manually injecting `warehouse_receipt:NOPE` or `lien_release:L-1:` without pledge+payoff throws a named `TypeError`; a sold pledged lot no longer appears in `pledgedCollateralIds`.

---

## Implementation status

Implemented and verified on 2026-01-02 against the current working tree (parallel entity-readiness edits included). All nine findings below are implemented and covered by tests; no finding is blocked.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| WR-05 | High | Implemented and verified | `src/farmbench/engine/lender.ts#isStoredGrainLot`, `#recordWarehouseReceipt`, `#eligibleCollateralFromState`, `#resolveCollateralValueCents`; `src/farmbench/tools/registry/finance-credit.ts#record_warehouse_receipt` | `tests/collateral-receipt.test.ts` (non-grain/zero-quantity/unstored refusals, receipt value authority), `tests/warehouse-receipt-implementation.test.ts` (INELIGIBLE_COLLATERAL on non-grain/empty/unstored) |
| WR-06 | High | Implemented and verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#resolveSpotSaleLot`, `sellSpotToolEntries` (precheck now guards the selected lot id and re-checks the final `lot.id` before `sellSpotLot`) | `tests/warehouse-receipt-lifecycle.test.ts` ("checks the elevator lot that delivery enforcement will actually sell", "two unpledged corn lots still sell under delivery enforcement") |
| WR-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts#request_credit` (UNKNOWN_COLLATERAL vs INELIGIBLE_COLLATERAL + `enablingTool: record_warehouse_receipt`); `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` (re-validates the pending pledge and drops it with `COLLATERAL_PLEDGE_SKIPPED` when the asset no longer resolves) | `tests/warehouse-receipt-lifecycle.test.ts` ("request_credit collateral validation" — invented id, un-receipted grain lot, stale pending pledge at disbursement) |
| WR-08 | Medium | Implemented and verified | `src/farmbench/engine/lender.ts#clearCollateralLienCycle`, `#recordCollateralPledge` (a release clears the old payoff/release/date markers so the lot can be re-encumbered) | `tests/warehouse-receipt-lifecycle.test.ts` ("a released lot can be re-pledged and blocks sale again") |
| WR-09 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts#LenderObservation`, `#lenderObservation` (per-lot `enablingTool` and `payoffCents`, live-collateral filtering, pre-pledge receipted slice exists via `grainWithReceiptsCents`); `src/farmbench/tools/registry/finance.ts#get_lender_status` (`pledgedCollateral[]` mirrors `enablingTool`/`payoffCents`) | `tests/warehouse-receipt-lifecycle.test.ts` ("observation publishes per-lot enabling tool and payoff amount", "a sold pledged lot drops out of the lender readouts"); `tests/collateral-receipt.test.ts` ("lender observation slice") |
| WR-10 | Low | Implemented and verified | `src/farmbench/engine/market-system.ts#limitOrderFillHandling` (`enablingTool: lien.enablingTool ?? 'release_lien'`) | `tests/warehouse-receipt-lifecycle.test.ts` ("night limit order lien refusal: reports pay_off_lien before the payoff and release_lien after it") |
| WR-11 | Low | Implemented and verified | `lat.md/finance.md` (new `### Warehouse receipts` subsection citing `WAREHOUSE_RECEIPT_PREFIX`, `isStoredGrainLot`, `recordWarehouseReceipt`, `eligibleCollateralFromState`, `resolveCollateralValueCents`, `record_warehouse_receipt`, `get_lender_status`); `lat.md/tool-catalog.md` finance bullet names the four tools | `grep -n warehouse lat.md/finance.md` resolves; `bunx biome check` clean; `lat check` CLI is not installed in this environment (documented in verification.md) |
| WR-12 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (rejects a receipt on a live non-grain lot and a `lien_release:` without pledge+payoff; a marker for a lot already sold/consumed stays valid as history); `src/farmbench/engine/observe.ts#lenderObservation` and `src/farmbench/tools/registry/finance.ts#get_lender_status` filter gone collateral out of the readouts | `tests/warehouse-receipt-lifecycle.test.ts` ("a non-grain warehouse receipt is rejected", "an unbacked lien release is rejected and a valid cycle passes", "a sold pledged lot drops out of the lender readouts") |
| WR-13 | Low | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts#release_lien` (short-circuits `alreadyReleased: true` once a `lien_release:` exists, before the notice/sequence write) | `tests/warehouse-receipt-lifecycle.test.ts` ("a repeated release_lien is idempotent and adds no notice") |

### Intentional behavior changes

- `record_warehouse_receipt` now returns `INELIGIBLE_COLLATERAL` for non-grain, zero-quantity, or unstored lots instead of recording the marker.
- `request_credit` now refuses an un-receipted stored-grain `collateralId` with `INELIGIBLE_COLLATERAL` (`enablingTool: record_warehouse_receipt`) and an unresolvable one with `UNKNOWN_COLLATERAL`.
- `release_lien` is now idempotent: a second call returns `OK` with `alreadyReleased: true` and does not append a notice or bump `credit_request_seq`.
- `lenderObservation` and `get_lender_status` drop collateral markers that no longer resolve to a live asset.
- Collateral marker invariants reject a warehouse receipt on a live non-grain lot and an unbacked `lien_release:`; historical markers for sold/consumed lots are tolerated because no disposal path prunes them.
