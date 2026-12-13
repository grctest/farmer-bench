# Stage 11 - Failure modes and recovery

**Verdict: Fully functional** (source-verified code paths).

## Enumerated failure modes

| Mode | Code | Recovery | Evidence |
|---|---|---|---|
| Full tank | `TANK_FULL` | pickup / dump | `src/farmbench/tools/livestock/registry-livestock.ts` |
| Cooler failure | `COOLER_FAILURE` notice, +3 C/tick | `repair_machine` | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`; `nextTankTempC` |
| Milk above 4 C | `WARM_TANK` notice, graded dump | cool / repair | `tankDumpShare`, `tankDumpNotice` |
| 9 C dump | `dumpShare = 1`, collection `DUMPED` | discard, repair | `dairy-operations.ts` collection gate |
| Grounded/broken cooler | `COOLER_UNAVAILABLE` | `repair_machine` | registry-livestock |
| Missed pickup | milk stays, warms | reschedule | `nextTankTempC` |
| Cold start | `coldStartRiskPct` | winter-grade `refuel` / `lay_up_machine` | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Rejected repair | early code, no debit | fix and retry | `src/farmbench/tools/registry/machinery-repair.ts` |
| Failed auction | reserve not met | `relist_machine_auction` | `src/farmbench/tools/registry/machinery-auction.ts` |

## Notes

- Each rejection is specific and non-destructive: a refused collection returns before creating a milk lot; a dump never mints cash.
- No failure path was exercised at runtime.
