# Stage 4: Growth and recovery — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — field regrowth and paddock rest/recovery are distinct live paths.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Field regrowth/graze debit | `pastureIntake` `livestock-tick-helpers.ts:126-166` debits `forageKgHa` on grazed field; `pastureGrowthKgHa` `housing-grazing.ts:56` used `livestock.ts:421` | source-verified | pass |
| Paddock rest growth | `restPaddockGrowth` `grazing.ts:298-349` adds growth, residual +0.3/day, raises ceiling after extra rest | source-verified | pass |
| Parasite decay | `PARASITE_DECAY_PER_REST_DAY=0.95` `grazing.ts:92`, applied `:342-345` | source-verified | pass |
| Degraded ceiling recovery | `CEILING_RECOVERY_PER_REST_DAY` at `grazing.ts:328-334` | source-verified | pass |
| No invented tool | rest only via rotate/establish; no `rest_paddock` tool | source-verified | pass |

## Complete trace
- **Engine**: two independent seams (field pasture in tick, paddock rest in grazing helpers) — no double counting verified (distinct state fields).
- **Observation**: `check_rotation` + paddock status expose rest days/residual.
