# Consolidated findings and fixes — elevator-matrix farmer (v4)

Actionable index re-derived against current source. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**; the published baseline was read directly. Status: `FIXED` = v3 finding closed by an applied post-v3 fix, `still-open` = confirmed present now; "partial" noted where some wiring landed.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| F-01 | Critical | FIXED | Completed haul no longer kills the run at the next tick. |
| F-03 | High | still-open (partial) | Destination ranking partly reaches cash; not a full settlement input. |
| F-06 | Medium | still-open (partial) | Reputation/standing partly folded into price; terms wiring incomplete. |
| F-07 | Medium | still-open | No pre-truck rank/queue/dockage preview. |
| F-08 | Medium | FIXED (partial) | `elevatorSettlementCents` now live at `logistics.ts:1110`; `selectElevatorBuyer` barrel-only, fee duplicated. |
| F-09 | Medium | still-open | Queue idle cost still from leftover overbooking. |
| F-02 | High | FIXED (residual) | Activation hint now returned; manual activation still required. |
| F-04 | High | FIXED | Delivery enforcement on by default for standard runs. |
| F-05 | High | FIXED | Missed windows now change price. |
| F-10 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no elevator band. |
| F-11/12/13 | — | FIXED | Settlement math, schemas/slot cap, inspection defects verified working. |

---

## F-01 (Critical) — FIXED: haul no longer crashes the run

**v3 claim:** `applyHaulWorkOrder` minted `L-<order>-ELEV` with `storageStructureId:'elevator'`, absent from opening structures; the next tick threw `inventory lot ... references missing storage elevator`.

**Current evidence:** `src/farmbench/engine/state/invariants.ts:368` exports `ELEVATOR_RECEIVING_STRUCTURE_ID = 'elevator'`; `assertStorageAssignments` now `continue`s for that id at `:408` before the missing-structure check at `:409-412`. `src/farmbench/engine/crop-haul.ts:8,70` imports and uses the shared constant for the lot's `storageStructureId`. **Fix landed.**

## F-04 (High) — FIXED: delivery enforcement default on

**Current evidence:** `src/farmbench/engine/market-system.ts:66-95` `deliveryEnforcementEnabled` now returns `true` for `state.configId === 'standard'` (`:81`) unless an explicit `override === false` / `deliveryEnforcement:false` opt-out is supplied. The v3 "off on canonical seed-1 run" defect is closed.

## F-05 (High) — FIXED: missed windows change price

**Current evidence:** `src/farmbench/tools/registry/logistics.ts:752-768` folds `counterpartyStanding[dest]` into `buyerScore` alongside reputation and computes `deliveryMissPenaltyCents(...)` from `programsState.funds`. The v3 "standing drops but price unchanged" defect is closed.

## F-02 (High) — FIXED (residual): activation hint now advertised

**Current evidence:** `src/farmbench/tools/registry/logistics.ts:561` now returns `enablingTool: 'activate_work_order'` alongside `workOrderId`. Residual: `createOperationWorkOrder` still yields a `proposed` order needing a separate activation call; no auto-bind (source-verified).

## F-03 (High) — still-open (partial): destination choice partly reaches cash

**Current evidence:** `src/farmbench/tools/registry/logistics.ts:428-442` now ranks buyers when `dest` is absent/`best` and picks `ranked[0].buyerId`; `:735-751` adds the buyer's premium+basis to the settlement market price and reports `rankedBuyerId` (`:555`). Residual: `settle_elevator` has no first-class `dest` argument and `sell_spot` destination pricing was not re-probed, so "ranked destination sets realized price" is only partially established. **Fix:** accept `dest` in `settle_elevator`, resolve that buyer's premium/basis, and post the ranked `netRevenueCents`.

## F-06 (Medium) — still-open (partial): reputation wiring

**Current evidence:** standing/reputation now feed `buyerScore` in `logistics.ts:755-764`. Residual: `reputationTermsMultiplier` is still not wired into the grain price path (source-verified). **Fix:** apply the terms multiplier after the settled-price floor and route `settle_elevator` through the same score.

## F-07 (Medium) — still-open: no preview tool

No `get_elevator_matrix`/`rank_haul_destinations` tool is registered (grep-verified); `get_market_offers` returns spot/forward prices and buyers/slots only. **Fix:** add a `readOnly` preview wrapping `rankHaulDestinations` + `buildSettlementTicket` and surface queue/dockage lines in `buildObservation`.

## F-08 (Medium) — FIXED (partial): settlement helper is now authoritative

**Current evidence:** `elevatorSettlementCents` is now called on the live ticket path at `src/farmbench/tools/registry/logistics.ts:1110` (imported at `:33`), closing the v3 "published-but-dead settlement helper" gap via one-source pricing. Residual: `selectElevatorBuyer` is still barrel-only (`public/engine-markets.ts:40`, `engine.ts:814`) and `ELEVATOR_HANDLING_CENTS_PER_BU` is still duplicated (`crop-haul.ts:13`, `logistics.ts`). **Fix:** wire `selectElevatorBuyer` into ranking and import one shared fee constant.

## F-09 (Medium) — still-open: queue idle cost

`logistics.ts:472` still computes `queuedBu = Math.max(0, booked - bushels)` after the exact booking is consumed; NPC arena slots are not part of the calculation. **Fix:** unify farm bookings + NPC queue and price idle cost from the shared view.

## F-10 (High) — still-open (partial): profitability

`docs/reference/scripted-year-baseline.json:18-43` seed 1 −478,835c with `profitable: false`, seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:40-55` fails closed when a published flag disagrees with recomputed profit. Residual: seed 1 is unprofitable and no `elevator_matrix_year` driver/band exists (source-verified).

## Verified working after prior remediation (do not break)

- **F-11:** `gradeDiscountFromPriceCents`, `settledLotPriceCents`, shrink/drying/dockage and `buildSettlementTicket` reach cash with caller marks ignored (`src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/tools/registry/logistics.ts:932,1109`).
- **F-12:** fallback `dest`/`quantityBu`/`deliveryDay`/`bushels` keys remain in `src/farmbench/tools/input-schema-fallbacks.ts`; slot cap enforced with `SLOT_FULL` (`logistics.ts:591`).
- **F-13:** inspection defect reveal remains seeded/opt-in/downgrade-only (`src/farmbench/engine/elevator.ts`).

## v3 findings closed by applied fixes

F-01, F-02 (hint), F-04, F-05, F-08 (one-source settlement helper now live at `logistics.ts:1110`, partial), and the F-11/12/13 working checks. F-10 remains still-open (partial: seed 1 unprofitable, no band); F-03/F-06 retained as still-open.
