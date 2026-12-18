# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence: **source-verified arithmetic only**; no runtime run.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all acquisition/operation/settlement tools provider-visible |
| Reachable | PASS | phase/state predicates admit a correct agent |
| Executed | PASS | handlers route to engines and Night systems statically |
| Effective | PARTIAL | variables change in source; no execution confirmed |
| Observable and recoverable | PASS | codes/notices/enabling tools present |
| Settled and durable | PASS | post-call invariants + once-key postings in source |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day run; no second season; no profitability claim |

## Complete trace

- **Public tools:** purchase/lease → `buy_machine`/`lease_machine`; capacity → `configure_machine`/`activate_work_order`; operation → work orders; upkeep → `refuel`/`schedule_maintenance`/`repair_machine`/`calibrate_equipment`/`lay_up_machine`; exit → `sell_machine`/auction tools. Schema/registration as stages 1–12.
- **Registration/availability/execution:** full chain traced statically through `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeToolCore`, handler → engine → Night → observation → ledger/scoring → invariants.
- **Scheduler/Night caller:** `createMachinerySystem` night pass (odometer, maintenance, lay-up, cold exposure, combine calibration consequences), `runScheduler` dispatch, `applyCropWorkOrderCompletion` settlement.
- **Persisted state/invariants:** machine condition/hours/odometer/service clock/`coldExposureCount`, lot quality, `postLedgerEntry` once-keys, `assertStateInvariants` post-invoke.
- **Observation/alert:** `buildObservation`/`get_machinery_status`/`cureForecast` disclose prerequisites and next tools.
- **Ledger/NAV:** purchase, diesel, attach/travel, service, parts, lay-up, sale post through `postLedgerEntry`; `scoreFarmRun` NAV fold; nothing double-posts by source inspection.
- **Symbols:** `engine/scoring.ts#scoreFarmRun`, `engine/ledger.ts#postLedgerEntry`, `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts#invokeToolCore`.

## Entity-specific checks / arithmetic

- Reconciliation *would* run through purchase/lease, diesel (120c/L + 15c delivery, 2%/5% bulk), attach 0.5 h at 8 kph, 100 h/500 km service, parts, 8,500c lay-up, and resale/auction (3% + 15,000c, 4%/yr floor 0.4, ±10% noise, 7,500c relist) against cure grade and custom-hire avoided cost — **not executed**.
- Small acreage can *in principle* favour hiring: `hire_contractor` `combine_harvest` can fall back to the scoped lifter and book a real potato lot (stage 10), so the comparison is not impossible, but no quote was settled.
- Condition, hours, service and stone/bruise memory are persisted fields that survive the year boundary by source inspection; a second season was not run.
- **Technical support** is source-proven for wiring and arithmetic. **Economic viability** is not established: PH-USED-NAV shows a ~2.09M c immediate NAV write-down on a used purchase, the 35-day lead is long, and no seed was played.

## Resolved since prior audit

Post-call invariants and unconditional odometer are resolved; the prior "profitability not established" conclusion is unchanged because no probe was authorized.

## Findings

No stage-specific finding. The cross-cutting economic caveats are [PH-USED-NAV](findings-and-fixes.md) and [PH-LIFT-WINDOW-GUARD](findings-and-fixes.md).

Back to the [index](README.md).
