# Stage 4 — Best and worst use

Goal: good vs bad use differ observably (efficacy vs burn/resistance/carryover).

## Evidence matrix

| Behaviour | Symbol (file:line) | Evidence |
|---|---|---|
| Over-rate phytotoxicity | `crop-operations.ts:922-926`, `:1113-1124` | source-verified |
| Sub-label dosing trains resistance | `crop-operations.ts:939-949`, `:1027-1031` | source-verified |
| Streaky setup loses efficacy | `crop-operations.ts:950-958` | source-verified |
| Scouting improves efficacy | `crop-operations.ts:959-964` | source-verified |
| Drift deposit loss | `crop-operations.ts:965-1003` | source-verified |
| Carryover/plant-back | `crop-operations.ts:928-938`, `:1103-1112` | source-verified |
| Pollinator exposure pricing (standard) | `crop-operations.ts:1011-1026`; label table `application-constraints.ts:696-769` | source-verified |
| PHI dockage at harvest | `crop-completion-harvest.ts:642-666` | source-verified |
| Strict label mode is opt-in | `registry/field-work.ts:357` description; `registry-work-orders.ts:1920-1949` | source-verified |

## Trace

Bad use (over-rate, under-rate, streaky setup, spraying without scouting, wrong weather) lowers efficacy and raises damage/resistance/carryover; good use (label rate, scouted, correct setup, right weather) retains efficacy. Harvest inside PHI is downgraded to sample grade and recorded for inspection.

## Assessment

Tradeoffs are real and observable. PHI is a priced downgrade, not a block, and standard mode prices rather than blocks pollinator/high-wind exposure (**CP-01, Medium**). Stage verdict: **partially functional**.
