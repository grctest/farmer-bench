# Stage 5 — Booking, lead time and capacity

**Stage verdict: Partially functional.** Withdrawal days and discard hours are integer and advance with `runTick`; the draw coordinate is lot-stable so repeat calls do not re-roll. There is no invented lab capacity because there is no bookable lab service. But repeat tests on the same lot do not stack results (stable coordinate) yet repeat *sales* stack fines, and the persisted result is written only on one path.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Residue requests idempotent by lot | source-verified | `rngPhaseCoordinate(0,'stable','residue', product+':'+lotId)` (`food-safety.ts:147-155`); `livestock-sale-gate.ts:104-108` comment | PASS (draw) |
| Withdrawal days / discard hours are integer | source-verified | `livestock-health.ts:47`, `registry-livestock-husbandry.ts:1034-1035`, `registry-livestock-bees-actions.ts:521`, `honeyLotHoldUntilTick` safe-integer guard (`food-safety.ts:367-375`) | PASS |
| Windows advance through `runTick` | source-verified | `tick.ts:95-101` (`advancePhase`), `clock.ts` phase windows | PASS |
| No invented lab capacity blocks a test | source-verified | no residue/lab tool or capacity resource; `scheduler/capacity.ts` resources are hands/fleet only | PASS |
| Repeat tests do not stack results or double-charge | source-verified | `withPersistedResidueResults` skips lots with existing result (`food-safety.ts:284-287`); but fine re-posts on repeated rejection (`registry-livestock-sales.ts:471-501`) | PARTIAL (**FSL-03**) |
| Booking/lead time for a lab service | source-verified | no booking tool, no lead-time field; test is instantaneous at sale | FAIL (**FSL-01**) |

## Full trace

- **Public tool/action + exact schema.** No booking tool. Read tools `get_residue_status`/`get_food_safety_status` (phase `*`, generated schemas); `sell_product` (phase `M/A/E`) is the de-facto trigger. `input-schema-fallbacks.json` entries confirm no `testKind`/`labId`/`bookingId` argument.
- **Registration / availability predicate.** As stages 1–2; `TOOL_REGISTRY` uniqueness guard `registry.ts:431-441`.
- **Handler.** `residueTestAcrossLots` (`food-safety.ts:220`) and `livestockResidueTest` (`livestock-sale-gate.ts:109`); no work-order handler. Scheduler work orders are for field operations (`engine/scheduler/work-orders.ts`), not residue tests.
- **Engine mutation.** `withPersistedResidueResults` (`food-safety.ts:272`) writes one result per untested lot; dispatcher idempotency `invokeToolCore` (`dispatcher.ts:775-792,1385-1389`) keys by name/args/phase/day/year/round.
- **Scheduler/Night caller.** None. `runTick` (`tick.ts:80-105`) advances clock only; no residue system in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`).
- **Persisted state + invariants.** `residueTestResult` written via cast (`food-safety.ts:102-104`), undeclared/unvalidated (FSL-09). Dispatcher `idempotency` map is session-scoped and cleared at phase boundaries (`dispatcher.ts:692,1282,1341`), so repeat calls in a later round re-execute.
- **Observation/alert.** `get_residue_status` returns `testedLotIds`/`failedLotIds` with `enablingTool: 'sell_product'` (`quotes.ts:680-688`).
- **Ledger/NAV settlement.** No fee. Fine posting is the only money leg (see stage 4); re-posts on repeat rejection (FSL-03).
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-01 (Critical)** — no bookable lab service (no tool, no lead time, no fee).
- **FSL-03 (High)** — repeated rejected sales double-charge the fine.
- **FSL-09 (Low)** — persisted residue result is an undeclared, unvalidated lot seam (shared with stages 2/13).
