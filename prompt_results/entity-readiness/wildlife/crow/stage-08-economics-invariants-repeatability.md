# Stage 8 - Profit, invariants and repeatability

Question: reconcile control cost against damage avoided, repeat a season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | quality loss reaches harvested yield | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/phenology.ts:943-976` | source-verified | pass |
| Settled | bird loss reaches lot quantity/grade | `crop-completion-harvest.ts:1106-1121,1151-1157,1307` | source-verified | pass |
| Settled | control cost posts once | `src/farmbench/engine/wildlife.ts:723-754` | source-verified | pass |
| Invariants | caps and record validity | `src/farmbench/engine/state/invariants-extra.ts:549-578` | source-verified | pass |
| Repeatable | per-year phase, clock-derived control age | `wildlife.ts:210-215,280-285` | source-verified | pass |
| Economical | guard vs realized damage | arithmetic below | source-verified arithmetic | **fail** (WLD-crow-H2) |

## Source arithmetic (seed-independent bound)

- Quality path: crow daily damage <= 0.025; sunflower sensitivity 0.2 (corn 0.15, soybean 0.22). Maximum season yield loss = `1 - 0.975^0.2 = 0.51%` (sunflower), i.e. <= 505 c/acre at 100,000. `bird_netting` costs 3,400 c/acre: it cannot repay from the quality path.
- Harvest bird path (sunflower only): up to 30% quantity loss plus a `US No. 2` grade ceiling at >= 20%. Netting can pay here, but the amount depends on days past maturity, not on crow pressure.
- The install guard prices `min(0.18, 0.025 x 120) x 100,000 x 0.7 = 12,600` c/acre preventable - about 25x the quality-path maximum and unrelated to the harvest path it does not model.

A second season re-draws crow pressure (yearIndex in the phase) and ages netting by elapsed days; no second season was run.

## Verdict

Technical support: **supported with defects**. Economic result: **not established**; the quality path cannot repay netting, the harvest path can but is unpriced by the guard.
