# Stage 9 — Failure modes and recovery

## Stage question

Are the named failure modes specific, non-destructive and recoverable without minting cash: standing crop, 20-site cap, insufficient cash, duplicate settlement, caller-supplied kWh, storm damage, missing enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Codes registered. |
| Reachable | Pass | source-verified | Guards on real paths. |
| Executed | Pass | source-verified | Return before mutation. |
| Effective | Pass | source-verified | State unchanged on rejection. |
| Observable | Pass | source-verified | Specific codes and recovery hints. |
| Settled & durable | Pass | source-verified | No partial post. |
| Repeatable | Pass | source-verified | Rejections do not consume the year. |

## Evidence matrix

| Failure | Location | Code / recovery | Evidence class | Verdict |
|---|---|---|---|---|
| Standing crop | `convertFieldToEnergy` 583-589 | `FIELD_HAS_CROP`, `terminate_crop` | source-verified | Good. |
| Cap | 593-596 | `RECORD_CAP_EXCEEDED` | source-verified | Terminal by design. |
| Cash | 600-614 | `INSUFFICIENT_FUNDS`, `borrow_operating_line` | source-verified | Recoverable. |
| Duplicate settlement | `settleEnergyContracts` 773-785 | `ALREADY_SETTLED` / `NO_ENERGY_SITES` | source-verified | Pays nothing. |
| Caller kWh | export handler 107-109; settlement ignores extras | echoed / ignored | source-verified | Cannot influence. |
| Storm damage | `events.ts` 1046-1054; wear 26-31 | condition write-down | source-verified | No cash mint. |
| Grid down | `settlePowerExport` 624 | `GRID_DOWN` → `PRECONDITION_FAILED` | source-verified | **Partial:** generator bypass (EN-WIN-01). |
| Missing enabling tool | registry lookup | all advertised tools resolve | source-verified | No dead reference on these paths. |

## Trace

Dispatcher → `findTool` → phase → available-tools filter → arg validation → handler → engine guard returns original state → rejected status → failure counter/lock.

## Source-verified specifics and gaps

- Rejections are specific and non-destructive (source-verified).
- The only incorrect acceptance is the grid-down export with a usable generator (EN-WIN-01).
