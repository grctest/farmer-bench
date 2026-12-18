# Stage 7: Repair and parts

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` with closed `inputSchema`; single registration |
| Reachable | PASS | machine/vendor/worker/parts gates read state |
| Executed | PASS | quote → once-keyed ledger → condition/outOfService write → invariant check |
| Effective | PASS | NAV uplift and downtime persist; paused orders resume at ready tick |
| Observable and recoverable | PASS | `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `REPAIR_ALREADY_PENDING` codes |
| Settled and durable | PASS | `repairLedgerOnceKey`, parts inventory credit, cash recomputed |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`repairToolEntries` (`src/farmbench/tools/registry/machinery-repair.ts:53`), `repair_machine` at `:57`, uses one quote authority `machineRepairQuote` (`src/farmbench/engine/machinery.ts:1129`): `repairDowntimeDays` (`:1011`) = base 2 (gain ≤20) else 4 + `repairPartsDelayDays` (0 stocked / 5 peak / 2 otherwise, `:997`) − 1 express − 1 yard, floored at 1; `REPAIR_EXPRESS_MULTIPLIER = 1.5` (`:994`); yard labour = half the cash quote plus the stocked part (`:1158-1171`). `repairQuoteCents` (`:1042`), `repairNetNavCents` (`:1094`) and `repairValueGainCents` (`:1078`) share the resale/haircut basis. The handler refuses a pending second claim, validates vendor/worker (yard needs a spare-parts lot, an employed hand of skill ≥ 0.5 and 4 crew hours; owner-only farms still pay fatigue/workload), captures `pausedWorkOrderIdsForMachine` (`:1178`), checks `repairLedgerOnceKey`, posts `partsCents + labourCents` to `repairs` with cash/inventory contra legs, calls `assertStateInvariants(nextState)` (`:463`), and sets `outOfService`/`readyTick` (`:369-388`). `completeReadyRepairs` (`machinery-system.ts:1049`) clears downtime and resumes the persisted order list once.

## Entity-specific checks

- Peak-season days 110-150 and 270-310 lengthen a parts-ordered repair to 5 days; express saves a day at +50%; yard halves cash with a stocked spare-parts lot.
- Express costs and yard costs are engine-derived; a caller cannot set price, downtime or parts state.
- NAV debits the true cost once; a replay returns `ALREADY_SETTLED`.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
