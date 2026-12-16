# Stage 7: Repair and parts

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`repair_machine` quotes through `repairQuoteCents` and exposes `repairNetNavCents`; `repairDowntimeDays` is 2 days for <=20 condition gain and 4 otherwise, plus `repairPartsDelayDays` (0 in stock / 5 peak / 2 otherwise), -1 express, -1 yard, floored at 1 (`src/farmbench/engine/machinery.ts#repairDowntimeDays`). Express is `REPAIR_EXPRESS_MULTIPLIER` 1.5x; yard repair costs half and needs a stocked part plus a 0.5-skill hand for 4 crew-hours (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`).

## Entity-specific checks

- A burst pipe is persisted state: `pipeBurstIrrigationGate` refuses irrigation with `PIPE_BURST_IRRIGATION_CODE` until `repair_burst_pipe` clears the stamp and posts the 65,000c outcome-derived cost.
- `clearBurstFromField` removes the stamp and the cost marker so a second repair cannot charge twice.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
