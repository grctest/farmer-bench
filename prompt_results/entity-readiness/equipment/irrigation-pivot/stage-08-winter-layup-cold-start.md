# Stage 08 — Winter lay-up and cold start — Irrigation pivot

**Stage verdict: Partially functional (source-verified).** Machine lay-up posts 8,500¢; field winterisation posts 6,000¢ without a pivot binding (active finding).

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `lay_up_machine` posts 8,500¢ at Night | `machinery-system.ts:1496`, `applyMachineLayUp` | source-verified |
| `winterise_irrigation` work order charges 6,000¢ and can complete with no machine binding | `registry-work-orders.ts#createWinteriseIrrigationWorkOrder:1859-2009`; `water-rights.ts#WINTERISATION_COST_CENTS:656` | source-verified |
| Missed deadline bursts pipes as a Night state consequence | `water-rights.ts:373-385`; `field-work.ts:296-301` | source-verified |
| Cold-start 0.25; exposure ≤8%/night, ≤6/yr | `machinery.ts:1307,1331` | source-verified |

## Complete trace
- **Public tool/action:** `lay_up_machine`, `winterise_irrigation`.
- **Registration/availability:** distinct tools; winterise gates on field `hasIrrigationSystem`, not a delivered pivot.
- **Handler:** winterise posts 6,000¢ utilities/cash (`:1944-1949`); with no machineId/operatorId it marks complete and stamps field, not pivot `laidUp`.
- **Engine mutation:** `applyWinteriseCompletion` stamps field `winterisedYearIndex`; Night burst fires when overdue + freeze.
- **Scheduler/Night:** burst check at `water-rights.ts`; machine lay-up at Night.
- **Persisted state/invariants:** field winterisation stamp; pivot `laidUp` seam untouched by the field tool.
- **Observation/alert:** winterisation deadline/deadline observable (`observe.ts:2062-2070`).
- **Ledger/NAV:** 6,000¢ vs 8,500¢ different postings (finding `winter-fee`, Medium).
- **Evidence class:** source-verified.
