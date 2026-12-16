# Layer hen (`layer`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-01-layer-hen.md`
- Source: current tree (`src/farmbench`), read source-first
- Evidence basis: all non-test `lat.md/*.md` plus root `README.md` and `CHANGELOG.md` read once; no `bun test`, no full check chain, no live provider, no authorised dispatcher probe. Nothing in this pack is **runtime-probed**.
- Horizon/persona recorded for arithmetic only: 365 days, `realism_v1`, canonical opening; no fixed-seed run was executed.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** strong at source. Catalog identity, herd capacity, housing gates, ration table, sale gate, hatchery seam, HPAI draw and invariants all resolve to live symbols. Residual defects are Medium/Low and listed in `findings-and-fixes.md`.
- **Economic viability:** not established. A source-only audit cannot claim flock profitability; the scripted reference is unprofitable on all three published seeds (`docs/reference/scripted-year-baseline.json`, committed-artifact) and no layer-specific fixed-seed run was performed.

## Stage index

| # | Document | Stage | Verdict |
|---|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | Identity, catalog, acquisition | pass |
| 2 | `stage-02-housing-siting.md` | Housing and siting | partial |
| 3 | `stage-03-ration-nutrition.md` | Ration and nutrition | partial |
| 4 | `stage-04-weather-thermal.md` | Weather and thermal | partial |
| 5 | `stage-05-health-biosecurity.md` | Health and biosecurity | partial |
| 6 | `stage-06-breeding-lifecycle.md` | Breeding and lifecycle timing | partial |
| 7 | `stage-07-daily-chores.md` | Daily chores | partial |
| 8 | `stage-08-products-grading.md` | Products and grading | partial |
| 9 | `stage-09-sell-cull.md` | Sell/cull and price by quality | partial |
| 10 | `stage-10-manure.md` | Byproducts and manure | partial |
| 11 | `stage-11-death-disposal.md` | Death, disposal, disease failure | partial |
| 12 | `stage-12-profit-invariants.md` | Profit, invariants, repeatability | not verifiable |

## Evidence classes used

**source-verified** (read in current code), **committed-artifact** (JSON/doc shipped in the repo), **runtime-probed** (none), **historical** (prompt note or changelog claim not re-derived).
