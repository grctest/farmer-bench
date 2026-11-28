# Stage 6: emergencies

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Reserve and resolver are public M/A/E actions | `set_labour_reserve`, `resolve_night_emergency` | registered in labor registry | `setLabourReserve`/`resolveNightEmergency` mutate state | no Night caller (H-01) | reserve bond seam | public result only | reserve draw cost | labour-management.ts:273, labor.ts:1608 | source-verified |
| Emergency kinds/hours/wage are published | resolver schema | published in tool description | caller-invoked | n/a | n/a | n/a | caller-trusted wage/hours | labor registry | source-verified |
| Owner-unavailable alternatives exist | `assign_task`, `delegate_work_order`, `rest_until_fit`, urgent hire | registered with urgency premium | real labour cover | scheduler | task/worker seams | enabling tools | premiums | labor.ts#URGENCY_HIRE_PREMIUM_CENTS | source-verified |
| Bond isolation and durability | `setLabourReserve` | dedup/replace on set | reserve bond isolated | n/a | reserve seam | n/a | ledger once | labour-management.ts#reserveDrawCostCents | source-verified |

## Complete source trace

`set_labour_reserve` and `resolve_night_emergency` are live public actions with a published bond and urgency premium; the resolver's covered/uncovered loss and reserve-draw cost are persisted. Owner-unavailable cover is also reachable through task delegation, rest and urgent hiring with premiums. However, `resolveNightEmergency` has no Night caller (H-01): the farm will not auto-resolve overnight exposure unless the agent invokes the tool before the phase ends.

## Stage findings

- H-01: resolver has no Night trigger.
- H-04: reserve numbers are only visible in tool results (Low).

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
