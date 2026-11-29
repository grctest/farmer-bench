# Stage 8 — Winter lay-up and cold start — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Lay-up posts 8,500¢ at Night; cold exposure consumes persisted state.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `MACHINE_LAY_UP_COST_CENTS = 8,500`, night apply | `machinery-system.ts:1496`, `applyMachineLayUp` (`:1619-1665`) | source-verified |
| Summer diesel in freeze: `coldStartFailureRisk = 0.25` | `machinery.ts#coldStartFailureRisk:1307` | source-verified |
| `machineColdExposureLossPct` ≤8%/night, ≤6 exposures/yr | `machinery.ts#machineColdExposureLossPct:1331` | source-verified |

## Complete trace
- **Public tool/action:** `lay_up_machine`, `return_machine_to_service` in `machinery-logistics.ts`.
- **Registration/availability:** machinery domain; single entry per action; posts 8,500¢.
- **Handler:** stamps `layUpRequested`/`laidUpForYear`; Night `applyMachineLayUp` posts fee once.
- **Engine mutation:** cold-soak loss writes condition via `withRecomputedResale`; cold-start roll gates work.
- **Scheduler/Night:** `machinery-system.ts` unconditional night pass applies exposure.
- **Persisted state/invariants:** `laidUpForYear`, `winterDiesel`, exposure count survive year boundary.
- **Observation/alert:** `infrastructure.machines.laidUp`, `freezing`, `coldStartRiskPct`.
- **Ledger/NAV:** 8,500¢ balanced once per lay-up.
- **Evidence class:** source-verified; odom-drift finding remains resolved.
