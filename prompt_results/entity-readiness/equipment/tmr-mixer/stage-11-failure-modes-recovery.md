# Stage 11 - Failure modes and recovery

**Verdict: Partially functional** (source-verified; fuel recovery is dead).

## Enumerated failure modes

| Mode | Code | Recovery | Evidence |
|---|---|---|---|
| Missing component | `INSUFFICIENT_INVENTORY` (`missing`) | buy/feed the component | `src/farmbench/tools/registry/inputs.ts` (`mix_tmr`) |
| Empty diesel | `FUEL_RESERVE_LOW`, `enablingTool: refuel` | **`refuel` refuses the wagon** (TMR-F01) | `mix_tmr`; `machinery-logistics.ts#refuelToolEntry` (`POWER_UNIT_REQUIRED`) |
| Muddy/frozen pad | `PAD_UNTRAFFICABLE` | wait, or `trafficOverride` with recorded consequence | `mix_tmr` |
| Frozen silage / soaked hay | `FEED_FROZEN`, `FEED_SOAKED` | thaw/dry, or override | `mix_tmr` |
| Grounded/broken wagon | `NO_CAPABLE_EQUIPMENT` | `repair_machine` | `mix_tmr` |
| Service overdue | `NO_CAPABLE_EQUIPMENT` | `schedule_maintenance` | `mix_tmr` |
| Lease expired | `NO_CAPABLE_EQUIPMENT` | `buy_machine` | `mix_tmr` |
| Cold start | `coldStartRiskPct` | winter-grade `refuel` / `lay_up_machine` | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Rejected repair | early code, no cash/condition change | retry after fixing | `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) |
| Failed auction | reserve not met | `relist_machine_auction` (7,500 c) | `machinery-auction.ts` |

## Notes

- Every refusal except the fuel dead-end is specific, non-destructive and names an actionable tool. A rejected mix charges no fuel and consumes no feed (component and wagon checks run before the ledger post).
- The fuel dead-end is the one broken recovery: the named tool cannot act on this machine, so a drained wagon blocks mixing permanently.
- No failure path was exercised at runtime.
