# Stage 08 — Winter lay-up and cold start — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 8,500¢ lay-up at Night | `machinery-system.ts:1496`, `applyMachineLayUp` | source-verified |
| Summer diesel in freeze → 0.25 | `machinery.ts#coldStartFailureRisk:1307` | source-verified |
| Exposure ≤8%/night, ≤6 nights/yr | `machinery.ts#machineColdExposureLossPct:1331` | source-verified |
| Feb–Apr 15,000 lb spring axle frost limit enforced | `crop-haul.ts:104+`; `machinery.ts` cold-season state | source-verified |

## Complete trace
- **Public tool/action:** `lay_up_machine`, `return_machine_to_service`.
- **Registration/availability:** single entries; 8,500¢ posted.
- **Handler:** stamps lay-up; Night applies fee once.
- **Engine mutation:** cold soak writes condition; axle frost gate applies Feb–Apr.
- **Scheduler/Night:** night pass `machinery-system.ts`.
- **Persisted state/invariants:** `laidUpForYear`, exposure count survive year.
- **Observation/alert:** `infrastructure.machines.laidUp`/`freezing`; axle limit notices.
- **Ledger/NAV:** 8,500¢ balanced once.
- **Evidence class:** source-verified.
