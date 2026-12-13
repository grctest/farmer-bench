# Stage 8 - Profit, invariants and repeatability

Question: reconcile a fixed-seed year of goose pressure through control cost against damage avoided on the host crop, repeat a season, and separate technical support from economics.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | damage reaches harvested yield, not a report only | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/phenology.ts:943-976` | source-verified | pass |
| Settled | control purchase posts once to ledger and cash | `src/farmbench/engine/wildlife.ts:723-754` | source-verified | pass |
| Invariants | wildlife records bounded and well-formed | `src/farmbench/engine/state/invariants-extra.ts:549-578` | source-verified | pass |
| Durable | controls/observations live on persisted field state | `src/farmbench/engine/state/field-state.ts:345-364` | source-verified | pass |
| Repeatable | year is part of the pressure phase and control age | `src/farmbench/engine/wildlife.ts:210-215,280-285` | source-verified | pass (second season re-draws and ages controls) |
| Economical | control cost vs damage avoided | arithmetic below | source-verified arithmetic | **fail** - no goose control can repay from goose damage |

## Source arithmetic (no run, seed-independent bound)

- Goose daily damage is at most `1 x 0.03 x 1 = 0.03` (pressure <= 1, no control). The 0.18 cap cannot bind for goose alone.
- `seasonQualityIndex` averages the daily pest quality and applies the crop sensitivity (`phenology.ts:943-976`; weights at `:792-814`: corn 0.15, soybean 0.22, wheat 0.21).
- Upper bound on harvested-yield loss from goose in one season: `1 - 0.97^0.22 = 0.67%` (soybean; 0.46% corn, 0.64% wheat).
- At the published `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` of 100,000 that is at most 668 c/acre of yield value.
- Cheapest goose control is `repellent` at 900 c/acre; `bird_netting` is 3,400 c/acre. Neither can repay from goose damage alone.
- The payback guard instead prices `min(0.18, 0.03 x 120) x 100,000 x efficacy`: 6,840 c/acre for repellent and 12,600 c/acre for netting - roughly 10x and 19x the damage path's season upper bound. This is the gap in WLD-goose-H2.

A fixed-seed run could only make the loss smaller, because the seasonal band averages 0.5 and the per-day floor zeroes below-threshold days. The bound is therefore a statement about the model, not one seed's luck. The sunflower bird-exposure harvest path is crow-specific and does not apply to goose.

## Verdict

Technical support: **supported with defects** (the loop is wired and persists). Economic result: **not viable from source arithmetic** - the entity's control economics cannot recover their cost. Repeatability is structurally sound (per-year phase, clock-derived control age), but no second season was run.
