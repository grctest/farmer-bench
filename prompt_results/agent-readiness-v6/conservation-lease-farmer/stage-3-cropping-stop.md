# Stage 3: Cropping stop — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Not functional for partial-acre easements**; full-acre easements correctly stop cropping.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Full-acre easement sets `enterpriseUse` | `land-enterprises.ts:212-214` (`acres >= candidate.acres`) | source-verified | pass |
| Planting gate reads only `enterpriseUse` | `tools/registry-work-order-planting.ts:506-512`; `tools/registry/machinery.ts:2098-2105`; `perennial-blocks.ts:235` | source-verified | pass for full acres |
| Partial acre only sets `enrolledAcres` | `land-enterprises.ts:210-214` (no `enterpriseUse` when acres<field.acres) | source-verified | **fail** |
| Growth is fractionally scaled, not stopped | `croppingFractionForField` `agronomy.ts:754-761` uses `(acres-enrolledAcres)/acres`; applied at `:850` and `:1576` | source-verified | partial |
| Hunting lease does not restrict | `LAND_ENTERPRISES.hunting_lease.restrictsCropping=false` `:42-49`; `fields` unchanged when false `:218` | source-verified | pass |

## Complete trace
- **Tool/action**: `enroll_land_enterprise` with `acres < field.acres`.
- **Engine**: sets `enrolledAcres`, leaves `enterpriseUse` undefined.
- **Plant path**: `registry-work-order-planting.ts:506` only rejects when `enterpriseUse !== undefined` → planting allowed on enrolled acres.
- **Night**: crop development scaled by fraction; no breach posted for planting on enrolled acres.
- **Observation**: `enrolledAcresByField` discloses `croppableAcres` (`land-enterprises.ts:613-625`), so the agent can see the gap but the engine does not enforce it at planting.
- **Finding**: F2 (High).
