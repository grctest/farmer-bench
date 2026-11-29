# Stage 07 — Repair and parts — Skid loader

**Stage verdict: Fully functional (source-verified).** Structure-repair gating (prior finding) now fixed.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 2/4 d + parts 0/5/2; −1 express, −1 yard, floor 1 | `machinery.ts:824,810` | source-verified |
| Express 1.5×; yard half-cash, skill ≥0.5 / 4 crew-h | `machinery.ts:855`; `machinery-repair.ts` | source-verified |
| `repair_structure` requires delivered, serviceable loader (was a finding, now fixed) | `machinery-repair.ts:458-472` | source-verified |
| Storm damage capped 40% in damage path | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT:104` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine`, `repair_structure`.
- **Registration/availability:** single entries; delivered serviceable machine required.
- **Handler:** `repairStructureToolEntry` checks delivered/grounded/out-of-service/laid-up + `construct` capability (`:458-472`); proportional storm damage (`:517-525`) never raises it above the cap.
- **Engine mutation:** condition restored via `applyStructureConditionWrite`; one ledger post.
- **Scheduler/Night:** downtime advances at Night.
- **Persisted state/invariants:** one charge per repair; structure resale recomputed from stable basis.
- **Observation/alert:** specific codes + enabling tools.
- **Ledger/NAV:** cash↔repairs; `repairNetNavCents`.
- **Evidence class:** source-verified; `struct-spread` resolved.
