# Stage 8 - Profit, invariants and repeatability

Question: reconcile control cost against damage avoided, repeat a season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | quality loss reaches yield | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/phenology.ts:943-976` | source-verified | pass |
| Settled | control cost posts once | `src/farmbench/engine/wildlife.ts:723-754` | source-verified | pass |
| Invariants | caps, ids, days | `src/farmbench/engine/state/invariants-extra.ts:549-578` | source-verified | pass |
| Repeatable | per-year phase, clock-derived age | `wildlife.ts:210-215,280-285` | source-verified | pass |
| Economical | guard vs realized damage | arithmetic below | source-verified arithmetic | **fail** (WLD-rabbit-H2) |

## Source arithmetic (seed-independent bound)

- Rabbit daily damage <= 0.035, and only days 0-90 can damage. Sensitivities: alfalfa 0.15, soybean 0.22, wheat 0.21.
- Maximum season yield loss = `1 - 0.965^0.22 = 0.78%` on soybean (0.53% alfalfa, 0.74% wheat) -> <= 780 c/acre at 100,000.
- One `repellent` is 900 c/acre and covers 30 of the 90 days; three cover the window at 2,700 c/acre. No configuration repays from rabbit damage alone.
- The guard prices `min(0.18, 0.035 x 90) x 100,000 x 0.38 = 6,840` c/acre preventable - ~9x the damage-path maximum and ~2.5x the three-purchase cost.

A second season re-draws pressure (yearIndex in the phase) and ages controls; it was not run.

## Verdict

Technical support: **supported with defects**. Economic result: **not established**; source arithmetic says rabbit control cannot repay from rabbit damage at the published crop value.
