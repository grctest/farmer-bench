# Stage 4 — Housing guide

The housing guide is a published matrix whose egg premium is visible to the agent but never consumed by a price calculation. This is the clearest advisory-only seam in the lens.

## What works

- `HOUSING_GUIDE_MATRIX` (`housing.ts:168-264`) is a real, typed table with `eggPremiumMultiplier` (declared `:124`) set to **1.12 for free-range** (`:176`) and 1 for every other housing kind (`:192,208,224,240,256`). [[lat.md/community-welfare#Housing and pasture]]
- Production readers of the matrix exist: `housingFacilityDefaults` (`housing.ts:154`) and `getHousingGuide` (`:268`), which feed `invokeHerdGuide` (`tools/registry/housing.ts:109-118`) and the herd-status row lookup (`tools/registry/foundation.ts:226`). So the value is observable.
- Other fields of the same row are live: `welfareHousingPoints` is consumed by `livestock-welfare.ts:108` → `welfarePremiumMultiplier` → egg sale welfare multiplier (`registry-livestock-sales.ts:704-709`). Housing choice therefore has an indirect price effect, just not the advertised egg premium.

## What is broken or missing for an AI agent

- **No sale path reads `.eggPremiumMultiplier`**: it appears only in the interface and row literals (`housing.ts:124,176,192,208,224,240,256`) and as data copied by `getHousingGuide`. `registry-livestock-sales.ts:701-709` computes base revenue from certification, welfare, honey gate, lot grade and shell quality — never the housing kind or guide row (F-01).
- The tool note itself admits the values are "Provisional estimates flagged for M13-10 external review" (`housing.ts:113`), but the 1.12 egg premium is presented to the agent as if it were economic truth.
- A free-range layer pays higher feed (`feedMultiplier: 1.08`, `:175`) and predation risk with no egg-premium offset in cash.

## How to fix

Read the active herd's housing kind in `sellLivestockProduct` and multiply egg base revenue by `HOUSING_GUIDE_MATRIX[kind].eggPremiumMultiplier` (or remove the field from the published guide if it is intentionally informational).

## Evidence

- `src/farmbench/engine/housing.ts:124,154,168-264,268`; `tools/registry/housing.ts:109-118`; `tools/registry/foundation.ts:226`; `engine/livestock-welfare.ts:108`; `tools/livestock/registry-livestock-sales.ts:701-709`.
- Caller check: all `.eggPremiumMultiplier` occurrences are in `housing.ts` definitions/row literals plus `tests/unit/engine/housing.test.ts:48-49` — zero production readers.
- Probe unavailable (F-07); finding is source-verified with a complete caller enumeration. [[lat.md/community-welfare#Housing and pasture]]
