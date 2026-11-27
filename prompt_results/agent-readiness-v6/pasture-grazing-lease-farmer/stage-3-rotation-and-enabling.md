# Stage 3: Rotation and enabling — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — paddocks can be established publicly, gates are enforced with exact aliases, and rotation rests the vacated paddock.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Public paddock creation EXISTS | `establish_paddock` `tools/registry/housing.ts:809-848` → `engine/housing.ts#establishPaddock:394` | source-verified | pass (prompt warned not to assume; it exists) |
| Leased field becomes grazable | `lease_pasture` sets `pastureAcres`/`forageKgHa` `registry/leases.ts:1085-1086`; `assign_pasture` `housing.ts:876-883` for owned fields | source-verified | pass |
| Rotation gates | `checkRotation` `grazing.ts:361-398`: fence down, water frozen (>=0.5), 21-day rest; `grazePaddock` `:221` residual `:264` | source-verified | pass |
| Exact tool names | `graze_paddock:852`, `check_rotation:799`, `rotate_pasture:787`, `fence_check:775`, `heat_paddock_water:864`, `assign_pasture:876` (all `housing.ts`) | source-verified | pass |
| Failed asset recovery | `failedInfrastructureKinds` `infrastructure-assets.ts:722` → `housing.ts:431`; `fence_check repair:true` `housing.ts:780` | source-verified | pass |
| No public `rest_paddock` | only engine alias `restPaddock` `grazing.ts:352`; rest performed by rotation via `restGrazingPaddock` `housing.ts:14,512` | source-verified | pass (by design) |

## Complete trace
- **Tools/schemas**: `assign_pasture` keys `fieldId/field_id`, `acres` per fallback; paddock tools resolve `paddockId`.
- **Engine**: `rotate_pasture` grazes destination and rests vacated paddock (`housing.ts:512`).
- **Observation**: `check_rotation` reports missing rest days; `security`-style alerts name enabling tools in `observe.ts`.
