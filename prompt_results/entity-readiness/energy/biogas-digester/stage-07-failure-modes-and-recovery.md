# Stage 7 — Failure modes and recovery

## Stage question

Are insufficient herd, insufficient cash, duplicate build/settlement, caller-forged payment and blocked digestate application specific, non-destructive and recoverable?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All codes registered in `tool-codes.ts`. |
| Reachable | Pass | source-verified | Guards on real paths. |
| Executed | Pass | source-verified | Each returns before mutation. |
| Effective | Pass | source-verified | Original state returned. |
| Observable | Pass | source-verified | Enabling tools and required/current values. |
| Settled & durable | Pass | source-verified | No partial posts. |
| Repeatable | Pass | source-verified | Rejections do not consume the year. |

## Evidence matrix

| Failure | Location | Code / recovery | Evidence class | Verdict |
|---|---|---|---|---|
| Insufficient herd | `buildDigester` 974-985 | `SCALE_NOT_MET`, required/current head, `buy_livestock` | source-verified | Specific. |
| Power unavailable | 986-996 | `PRECONDITION_FAILED`, `buy_automation`/`refuel_generator` | source-verified | Specific. |
| Duplicate build | 997-1000 | `ALREADY_BUILT` (unless power outage first) | source-verified | Specific (ordering caveat BG-06). |
| Insufficient cash | 1002-1012 | `INSUFFICIENT_FUNDS` with required/cash | source-verified | Recoverable via lenders. |
| Duplicate settlement | `settleBiogasRevenue` 1107-1109 | `ALREADY_SETTLED` | source-verified | Pays nothing. |
| No digester at settlement | 1099-1106 | `PRECONDITION_FAILED`, `build_digester` | source-verified | Specific. |
| Caller-forged payment | handler takes no amount | ignored | source-verified | Cannot influence. |
| Blocked digestate | `applyDigestate` 1224-1262 | `PRECONDITION_FAILED`, `UNKNOWN_FIELD`, `FIELD_IS_ENERGY_SITE`, `ALREADY_APPLIED`, `NO_DIGESTATE_INPUT`→`INVENTORY_SHORT` | source-verified | Specific, non-destructive. |

## Trace

Dispatcher → `findTool` → phase → available filter → arg validation → handler → engine guard returns original state and code → `toolStatusForCode` → failure counter (third identical failure locks the call for the phase).

## Source-verified specifics and gaps

- All named rejections are specific and non-destructive (source-verified).
- BG-06: the power precondition is checked before the already-built condition, so the duplicate-build code is not always returned.
