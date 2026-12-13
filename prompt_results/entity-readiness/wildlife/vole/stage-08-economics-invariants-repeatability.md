# Stage 8 - Profit, invariants and repeatability

Question: reconcile control cost against damage avoided, repeat a season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | quality loss reaches yield | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/phenology.ts:943-976` | source-verified | pass |
| Settled | control cost posts once | `src/farmbench/engine/wildlife.ts:723-754` | source-verified | pass |
| Invariants | caps, ids, days | `src/farmbench/engine/state/invariants-extra.ts:549-578` | source-verified | pass |
| Repeatable | per-year phase, clock-derived age | `wildlife.ts:210-215,280-285` | source-verified | pass |
| Economical | guard vs realized damage | arithmetic below | source-verified arithmetic | **fail** (WLD-vole-H2) |

## Source arithmetic (seed-independent bound)

- Vole daily damage <= 0.05 (the largest wildlife band). Pest sensitivities: alfalfa 0.15, corn 0.15, soybean 0.22.
- Maximum season yield loss = `1 - 0.95^0.22 = 1.12%` on soybean (0.77% on alfalfa/corn) -> <= 1,120 c/acre at 100,000.
- `rodent_control` costs 1,400 c/acre: even a full-pressure season cannot repay on the quality path.
- The guard prices `min(0.18, 0.05 x 120) x 100,000 x 0.62 = 11,160` c/acre preventable, ~10x the damage-path maximum.

The band averages 0.5 and the floor zeroes many days, so a real season is smaller than the bound. A second season re-draws pressure (yearIndex in the phase) and ages controls; it was not run.

## Verdict

Technical support: **supported with defects**. Economic result: **not established**; source arithmetic says the single control cannot repay from vole damage at the published crop value.
