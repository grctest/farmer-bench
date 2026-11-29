# Stage 08 — Winter lay-up and cold start — Second grain truck

**Stage verdict: Fully functional (source-verified).** Per-unit lay-up and exposure.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 8,500¢ lay-up per unit at Night | `machinery-system.ts:1496`, `applyMachineLayUp` | source-verified |
| Summer diesel in freeze → 0.25 | `machinery.ts#coldStartFailureRisk:1307` | source-verified |
| Exposure ≤8%/night, ≤6 nights/yr per unit | `machinery.ts#machineColdExposureLossPct:1331` | source-verified |
| Feb–Apr axle frost applies to both | `crop-haul.ts:104+` | source-verified |

## Complete trace
- **Public tool/action:** `lay_up_machine`, `return_machine_to_service` with second-truck ID.
- **Registration/availability:** single entries; 8,500¢ posted per unit.
- **Handler:** stamps lay-up on the named unit; Night applies fee once.
- **Engine mutation:** cold soak writes per-unit condition; axle frost gate applies Feb–Apr.
- **Scheduler/Night:** night pass `machinery-system.ts`.
- **Persisted state/invariants:** per-unit `laidUpForYear`/exposure count survive year.
- **Observation/alert:** `infrastructure.machines.laidUp`/`freezing` per unit.
- **Ledger/NAV:** 8,500¢ balanced once per unit.
- **Evidence class:** source-verified.
