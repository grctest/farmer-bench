# Stage 08 — Winter lay-up and cold start — Milking parlor

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 8,500¢ lay-up persisted off-season | `machinery-system.ts:1496`, `applyMachineLayUp` | source-verified |
| Summer diesel in freeze → 0.25; exposure ≤8%/night, ≤6/yr | `machinery.ts:1307,1331` | source-verified |
| Frozen water lines/icy approaches enforced before winter milking | `registry-livestock.ts` freezing gate; `machine-capability.ts` | source-verified |

## Complete trace
- **Public tool/action:** `lay_up_machine`, `return_machine_to_service`.
- **Registration/availability:** single entries; 8,500¢ posted.
- **Handler:** stamps lay-up; Night applies fee once; freezing blocks work.
- **Engine mutation:** cold soak writes condition; cold-start roll gates milking.
- **Scheduler/Night:** night pass.
- **Persisted state/invariants:** `laidUpForYear`/exposure survive year.
- **Observation/alert:** `infrastructure.machines.laidUp`/`freezing`.
- **Ledger/NAV:** 8,500¢ balanced once.
- **Evidence class:** source-verified.
