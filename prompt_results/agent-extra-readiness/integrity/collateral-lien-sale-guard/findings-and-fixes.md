# Findings and fixes

Severity-ranked findings from the collateral lien sale guard audit. Every finding cites a file/symbol pair with its live-caller chain. No seed-1 probe was run (runner brief: no tests or season simulations), so no finding claims observed simulation output.

Counts: **Critical 1, High 4, Medium 7, Low 10**.

---

## Critical

### C1. Hauling a pledged grain lot mints an unpledged elevator lot, so the pledge can be sold

**Area:** sale blocking / pledge identity.

**Evidence:**
- `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (463): decrements the pledged source lot (565-575), creates `receivedLot` with `id: haulReceiptLotId(order.id)` (469, 577-666) and inserts it (687-690). `crop-haul.ts` has no lien/pledge reference at all.
- Caller: `haul_load` work order effect `{ kind: 'haul_grain', lotId, bushels, dest }` (`logistics.ts` 732, 1139) → `applyHaulWorkOrder` on completion.
- Sale: `settle_elevator` guards only the new lot id via `lienSaleStatusForLot(state, lotId)` (`logistics.ts` 1484) and then settles through `sellSpotLot` (`logistics.ts` 1923, `markets.ts` 932).
- Contract violated: `lat.md/finance.md` line 49 ("A pledged asset cannot be sold until a released lien is recorded"); `lat.md/catalog.md` line 13 ("guard is called from every sale outlet").

**Impact:** the canonical grain route (store → pledge → haul → elevator sale) pays cash with no lien release. The pledge marker remains on a consumed lot id while the physical grain is sold.

**Fix:**
- In `crop-haul.ts#applyHaulWorkOrder`, before consuming the source lot, call `lienSaleStatusForLot(state, effectData.lotId)`; if `saleBlocked`, return a refusal with `enablingTool` and post nothing.
- If hauling is allowed, carry the pledge: when `isCollateralPledged(applications, effectData.lotId)` and no release exists, record the pledge on `receivedLotId` (or refuse), and clear/transfer the source marker proportionally. Add an invariant that every `collateral_pledge:<id>` resolves to a live asset.

---

## High

### H1. Negotiated, co-op and neighbour sales consume pledged lots without the lien guard

**Area:** sale blocking.

**Evidence:**
- `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts` 606-...; `sellSpotLot` at 780): no lien reference anywhere in the file.
- `deliver_to_coop` (`src/farmbench/tools/registry/community.ts` 511; `sellSpotLot` at 732): no lien reference in the file.
- `trade_with_neighbour` (`community.ts` 881; `sellSpotLot` at 1102): same.
- All settle through `markets.ts#sellSpotLot` (932), which has no lien check.

**Impact:** three public cash-paying outlets let a pledged lot be sold with no release. The first is the only outlet that prices an accepted negotiation; the other two are ordinary neighbour/co-op grain sales.

**Fix:** in each handler, after the lot is resolved and before pricing/cash, call `lienSaleStatusForLot(state, lot.id)`; on `saleBlocked` return the structured refusal with `enablingTool`. For `deliver_to_coop`/`trade_with_neighbour`, check every lot the sale can consume, not only the first.

### H2. `donate` bypasses the lien guard despite the documented guarantee

**Area:** sale blocking / documentation mismatch.

**Evidence:**
- `community.ts#donate` (tool at 1386) resolves a lot (1419) and consumes it directly (inventory mutation 1482-1497) with no `lienSaleStatusForLot`/`lienSaleGuard` call.
- `lat.md/finance.md` line 51 explicitly names "donation" among the paths that ask the query.

**Impact:** pledged grain can be given away, removing the collateral, while the pledge marker survives on the dead lot. The documentation states the opposite.

**Fix:** call `lienSaleStatusForLot(state, lot.id)` in `donate` before `commitDonation`, and return `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` when blocked. Also guard `disposeRefusedLotForDonation` (community.ts 226) if it can consume a pledged lot.

### H3. Value-added processing converts a pledged lot into an unpledged finished lot

**Area:** sale blocking / pledge identity.

**Evidence:**
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (887): consumes the source lot via `consumeInventoryQuantity` (1050) and creates `VAL-LOT-...` (1060, 1115-1130) with no lien reference in the file.
- The finished lot is then saleable through `sell_product`/`sell_direct`, which guard the new id only (`markets.ts` 208, `market-channels.ts` 818).

**Impact:** a pledged raw lot becomes an unpledged finished lot that can be sold immediately; the lender's collateral disappears without a release.

**Fix:** in `processValueAddedBatch`, refuse a source lot whose `lienSaleStatusForLot` is blocked, or record the pledge on the output lot id when the source was pledged. Add the same invariant as C1.

### H4. A second waiver charge writes a duplicate `lender_cure_by` marker and crashes the Night invariant

**Area:** covenant remedy / state integrity.

**Evidence:**
- `lender.ts#covenantRemedy` (546-564) always returns `cureByDay = COVENANT_CHECK_DAY + CURE_WINDOW_DAYS = 313`.
- `lender.ts#checkLenderCovenants` charge branch appends `` `${LENDER_CURE_BY_PREFIX}${clock.yearIndex}:${remedy.cureByDay}` `` (1191) every time it charges.
- A second charge happens when a new covenant breaches after the year waiver exists: `unpriced` (1131-1140) admits a covenant with no breach/waiver marker even though `covenant_waiver:<year>` exists.
- `invariants-extra.ts#assertProgramsState` rejects duplicate application strings (1976-1988); `tick.ts#runTick` validates at night close (116-118).

**Impact:** a late-season new breach (for example insurance lapse or a new equipment loan after a day-306 waiver) crashes the run instead of charging a second fee.

**Fix:** in `checkLenderCovenants`, only append the cure marker when the exact string is absent, or replace any existing `lender_cure_by:<year>:` entry with one marker (for example `max(existing, remedy.cureByDay)`). Prefer making `covenantRemedy` take the check day and return `clock.day + CURE_WINDOW_DAYS` so the marker is unique per charge and the cure window is meaningful (see M5). Add a targeted invariant test for two charge events.

---

## Medium

### M1. `no_collateral_sale_without_consent` can never breach: the marker has no writer

**Area:** covenant check / documentation mismatch.

**Evidence:**
- `COVENANT_COLLATERAL_SALE_MARKER` (`covenant-markers.ts` 31) is read by `lender.ts#covenantInputsFromState` (1062-1066), `finance.ts#borrow_operating_line` (444-448), cleared by `lender.ts#recordLienRelease` (807-814), and validated by `invariants-extra.ts` (1966).
- It is never written: `withCovenantMarker` has one production caller, for `COVENANT_NEW_DEBT_MARKER` (`finance.ts` 467).
- `lat.md/tool-plumbing.md` line 133 says a `sell_structure` lien refusal writes the marker through `withCovenantMarker`; `structures.ts` 230-244 only returns the refusal.

**Impact:** one of the seven published covenants is permanently unbreachable, and the documented state transition does not exist.

**Fix:** in `structures.ts#sell_structure` (and any other documented refusal), return `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` together with the `SALE_REQUIRES_LIEN_RELEASE` result when a pledged asset is refused, or delete the covenant and every read of the marker. Keep the doc and code in sync.

### M2. Machinery pledged by `equipmentId` is not blocked at sale

**Area:** pledge identity.

**Evidence:**
- `lender.ts#resolveCollateralValueCents` resolves a machine by `machineId === collateralId || equipmentId === collateralId` (711-715); `pledge_collateral` accepts either.
- `machinery.ts#sell_machine` guards only `machineId` (1489-1503); `machinery-auction.ts` guards `listing.machineId`/`machine.machineId` (192-207, 456-471).
- `MachineState` carries both ids and they differ: `machinery.ts` 1165-1167 sets `machineId` (generated) and `equipmentId: equipment.id` (catalog id).

**Impact:** an agent can pledge a machine under its catalog equipment id and then sell it normally.

**Fix:** resolve the collateral id to the canonical machine id in `resolveCollateralValueCents`/`pledge_collateral` (store `machineId`), or make every machine sale guard check both `machineId` and `equipmentId`.

### M3. `sell_spot` guards a different lot than it sells when `enforceDelivery` is on

**Area:** sale blocking.

**Evidence:**
- `markets-tool-sell-spot.ts` 218-248: the lien check resolves the lot from `state.inventory` by product only, without the `enforceDelivery` filter.
- `enforceDelivery` is computed at 291-293 and used for the sold-lot selection at 405-417.
- Sale at 769 uses that selected lot.

**Impact:** if the first lot of a crop is unpledged but the elevator/destination lot selected for delivery is pledged, the guard passes and the pledged lot settles.

**Fix:** move the lien check after the sold-lot selection (405-417) and call `lienSaleGuard` on that exact `lot.id`; keep the crop-id check only as an additional display check.

### M4. Pending pledge from `request_credit` is invisible and unenforced

**Area:** pledge / settlement.

**Evidence:**
- `finance-credit.ts#request_credit` records `collateral_pledge_pending:<scheduledId>:<collateralId>` (492-514).
- `isCollateralPledged` (lender.ts 629-634) reads only `collateral_pledge:`, so `lienSaleGuard` does not block the pending asset.
- `finance.ts#settleDueCreditDisbursements` records the pledge at disbursement with no existence/value check (998-1015).
- `credit.ts#creditPledgeView` (861-890) reads `credit_<scheduledId>_pledge`; `creditDisbursementPledgeKey` (851) has no writer in `src/`. The real marker is the applications entry. The view is exposed in `finance-tax.ts` 259.

**Impact:** the lot can be sold between request and disbursement; the lender then books a pledge on a dead or bogus id; the documented pledge view always reports empty.

**Fix:** either (a) treat a pending pledge as pledged in `isCollateralPledged`, or (b) validate at disbursement that the collateral resolves and is still owned, and refuse/roll the disbursement otherwise. Make `creditPledgeView` read `pendingPledgeFor`/`collateral_pledge_pending` entries (or write the funds key at request time) and delete the unused key.

### M5. Cure window is fixed at day 313, so a late breach defaults immediately

**Area:** covenant remedy.

**Evidence:** `lender.ts#covenantRemedy` (546-564) sets `cureByDay: COVENANT_CHECK_DAY + CURE_WINDOW_DAYS` regardless of when the breach is charged; `checkLenderCovenants` reads the marker (1216-1222) and defaults when `clock.day > cureByDay` (1223-1250). The charge branch runs first (1143-1214) even at day 350.

**Impact:** a breach first charged after day 313 gets a notice saying "cure by day 313" (already past) and defaults the next Night with almost no cure opportunity.

**Fix:** pass the current day into `covenantRemedy` (or compute in the caller) and set `cureByDay = Math.max(COVENANT_CHECK_DAY, clock.day) + CURE_WINDOW_DAYS`; render the deadline from the stored marker, not a constant.

### M6. Covenant debt double-counts accrued operating interest

**Area:** covenant check.

**Evidence:**
- `finance.ts#accrueInterest` adds interest to `finance.debtCents` (409) *and* posts a credit to `accrued_interest` (423).
- `lender.ts#covenantInputsFromState` computes `totalDebtCents = finance.debtCents + termLoanDebtCents + accruedInterestCents` (1029-1034), so operating interest is added twice.

**Impact:** debt-to-NAV, current liabilities and working capital are overstated by the accrued operating interest, which can flip `max_debt_to_nav`, `min_current_ratio` or `min_working_capital` into a false breach and a false 25,000c waiver fee.

**Fix:** drop `accruedInterestCents` from the sum (term-loan interest is already inside `termLoan.balanceCents`), or change `accrueInterest` so `debtCents` excludes the interest account. Add one test asserting `debtCents === operating_loan + accrued_interest` at a Night boundary.

### M7. Covenant default is advisory beyond rating and reputation

**Area:** covenant remedy / settlement.

**Evidence:** `lender.ts` 1215-1250 writes `covenant_default:<year>` and a notice; `recordLoanDefaultConsequences` (`credit.ts` 667-677) only applies a rating event and reputation. The default marker is read only inside `checkLenderCovenants` (1116, 1215, 1225); `get_lender_status.enforcementActive` uses live breach results or `defaultedLoanId` (finance.ts 1764-1767). The line is not frozen or called.

**Impact:** the documented "the line defaults" (`lat.md/finance.md` line 49) is not an operational default: no cash event, no line call, no borrow block. Only a rating downgrade and a reputation hit follow.

**Fix:** decide the intended default consequence and implement it: set a persisted line-default flag read by `borrow_operating_line`, freeze `operatingLineCents`, and surface it in `get_lender_status.enforcementActive`. Otherwise rename the notice to a rating event and remove the "line in default" message.

---

## Low

### L1. The no-breach branch cannot clear the new-debt/collateral markers

**Evidence:** `lender.ts` 1109-1127 clears them with `withoutCovenantMarker`, then `withApplications(cured, kept...)` re-applies `kept` from the original applications (1106-1108). The branch is unreachable while a marker exists (it forces a breach), so this only bites in a multi-year run.

**Fix:** filter the markers out of `kept` (or apply the clears after `withApplications`) before returning.

### L2. `borrow_operating_line` consent persists forever

**Evidence:** `finance.ts` 435-454: `consentKey = 'lender_consent:new_debt'`; once present, every later draw is treated as consented (`consented = nextApplications.includes(consentKey)`).

**Fix:** scope consent to the draw or crop year (for example `lender_consent:new_debt:<year>:<seq>`), or require `consent:true` on each consented draw.

### L3. `LIEN_LOCK_MODE` and `describeLienLock` have no production caller

**Evidence:** `transaction-friction.ts` 362-376; the only references are in a test file. `lat.md/finance.md` line 51 and `lat.md/engine-support.md` line 67 describe the mode as meaningful.

**Fix:** either consume the constant where lien behaviour is reported (for example `get_lender_status` or a tool description), or delete it and remove the doc claims.

### L4. `get_inventory` has no lien badge

**Evidence:** `observe.ts` 421-445 returns raw lots via `optionalPage`. `lienSaleStatusForLot` is only called from `market-channels.ts` and `logistics.ts`. `lat.md/finance.md` line 51 claims a consistent lot badge.

**Fix:** annotate each lot in `get_inventory` with `lienSaleStatusForLot(state, lot.id)` (pledged, payoffReady, releaseRequired, saleBlocked, enablingTool), or drop the badge claim from the docs.

### L5. Standing band can disagree with live breach state; step-up is not surfaced

**Evidence:** `finance.ts` 1532-1537 computes `openBreaches` from markers but `breached` from live `covenantResults`; `standingBand` uses the marker count (1614-1618, 1706-1710). `persistedSpreadPts` (1674-1677) omits `lender_spread_step_up_pts`.

**Fix:** derive the band from `breached` (or report both), and add `spreadStepUpPts: funds['lender_spread_step_up_pts'] ?? 0` to the status payload.

### L6. `lenderObservation.pledgedLots` labels every collateral as a lot

**Evidence:** `observe.ts` 3985-3991 maps every pledged id (machines, structures, parcels too) into a `pledgedLots` row with warehouse-receipt semantics.

**Fix:** rename to `pledgedCollateral` or emit a `kind` field (`lot|machine|structure|parcel|other`) and only set `warehouseReceipt` for inventory ids.

### L7. The waiver fee has no cash check

**Evidence:** `lender.ts` 1157-1180 posts the fee directly; `postLedgerEntry` does not check cash, so `finance.cashCents` can go negative and feed the overdraft/payment-failure gates in `lending-night.ts` 169-191. Other obligations use `payOrAccrue` (`lat.md/finance.md` line 93).

**Fix:** use the `payOrAccrue` pattern (cash up to balance, remainder to `accounts_payable`) or explicitly document that a lender fee may overdraw and exclude it from distress counting.

### L8. `get_upcoming_obligations` hides lender deadlines without term loans

**Evidence:** `finance.ts` 273-280 adds `line_due` and `covenant_check` only inside `if ((state.finance.termLoans ?? []).length > 0)`. Both apply to an operating line alone.

**Fix:** gate on `state.finance.debtCents > 0 || (state.finance.termLoans ?? []).length > 0` (or always add the covenant check within the horizon).

### L9. No covenant pricing before day 306

**Evidence:** `lender.ts` 1081-1098: before 306 only day 275 records markers; the fee/step-up branch starts at 306. Documented at `lat.md/finance.md` line 49.

**Fix:** if the latency is not intended, price breaches at rollover too (the remedy machinery already exists); otherwise document explicitly that the first 10 months are marker-only.

### L10. `line_frozen` marker is never read

**Evidence:** `lender.ts` 1284 writes `line_frozen:<year>`; no reader exists in `src/`. The actual freeze is `finance.operatingLineCents = frozen` (1286), which does work.

**Fix:** read the marker in `get_lender_status`/`borrow_operating_line` to explain the frozen limit, or drop it.

---

## Verified non-findings (suspicions that did not reproduce)

- **`sell_product` does not check the product id instead of the lot id.** Finished goods check `lot.id` (`markets.ts` 208); livestock products check every sale lot id before settlement (`markets.ts` 1001-1017). The product-id check exists only in `sell_spot` *in addition to* the resolved lot id (`markets-tool-sell-spot.ts` 232-234).
- **`checkLenderCovenants` is not dead.** It is called nightly by `covenantsNight` (`lending-night.ts` 165) inside the registered Night composer (`finance-system.ts` 192).
- **`covenantRemedy` is not notice-only.** Its waiver fee is posted to the ledger and projected into `finance.cashCents` (`lender.ts` 1157-1180), and its step-up is read by interest accrual (`lending-night.ts` 71-85).
- **`postLedgerEntry` is a real balanced posting.** It validates debits = credits and refuses a closed ledger (`ledger.ts` 150-191).
- **`get_lender_status` is not advisory-only.** It reports real pledge ids, release/payoff state and live covenant results (`finance.ts` 1500-1770).
