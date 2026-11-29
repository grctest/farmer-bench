# Stage 8 — Winter lay-up and cold start — Combine (class 9)

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 8,500¢ lay-up posted at Night | `machinery-system.ts:1496`, `applyMachineLayUp` | source-verified |
| Summer fuel in freeze → 0.25 cold-start risk | `machinery.ts#coldStartFailureRisk:1307` | source-verified |
| Cold-exposure ≤8%/night, ≤6 nights/yr | `machinery.ts#machineColdExposureLossPct:1331` | source-verified |

## Complete trace
- **Public tool/action:** `lay_up_machine`, `return_machine_to_service`.
- **Registration/availability:** single entries; posts 8,500¢.
- **Handler:** stamps lay-up state; Night applies fee once.
- **Engine mutation:** cold soak writes condition; cold-start roll gates work.
- **Scheduler/Night:** `machinery-system.ts` night pass.
- **Persisted state/invariants:** `laidUpForYear`, exposure count survive year.
- **Observation/alert:** `infrastructure.machines.laidUp`/`freezing`/`coldStartRiskPct`.
- **Ledger/NAV:** 8,500¢ balanced once.
- **Evidence class:** source-verified; odom-drift resolved.
