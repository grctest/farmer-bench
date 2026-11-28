# Audit 19 — The egg-shell-quality farmer

Persona: a 365-day egg-quality agent that manages housing/ranging, checks shell quality before marketing eggs, and verifies shells and guide compliance raise cash. Scope: shell-to-price transmission only.

**Re-run verdict (current source): shell quality and guide-compliant housing are LIVE in the paid price.** The prior "two range-premium authorities" finding is **FIXED** (`RANGE_EGG_PREMIUM_PCT` is now derived from the housing authority). New this run: a **runtime-probed** Node-ESM module-initialisation TDZ error when `housing.ts` is imported first. Residual gaps are observation, naming and result transparency.

Design baseline: `lat.md/livestock.md`, `lat.md/community-welfare.md#Housing and pasture`, `lat.md/enterprise-economics.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Shell quality](stage-2-shell-quality.md) · [Stage 3 — Grade multiplier](stage-3-grade-multiplier.md) · [Stage 4 — Housing guide](stage-4-housing-guide.md)
- [Stage 5 — Range premium](stage-5-range-premium.md) · [Stage 6 — Public sale](stage-6-public-sale.md) · [Stage 7 — Quality payoff](stage-7-quality-payoff.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F19-05 | Medium | Node-ESM TDZ error at module init when `housing.ts` loads first (`RANGE_EGG_PREMIUM_PCT` derived from a later-declared matrix). | runtime-probed |
| F19-02 | Medium | Shell quality absent from `buildObservation` sales slices. | source-verified |
| F19-03 | Low | `eggPremiumMultiplier` does not exist; real symbol is `eggPremiumMultiplierFor`. | source-verified |
| F19-04 | Low | Effective unit price hidden in `sell_product` result. | source-verified |

## Now-fixed since the prior audit
- **F19-01 (was Medium, two range-premium authorities): FIXED.** `grazing.ts:100` now derives `RANGE_EGG_PREMIUM_PCT = eggPremiumMultiplierFor('freerange') - 1`, so one authority (`housing.ts#HOUSING_GUIDE_MATRIX`) feeds both the guide and the fixture. Runtime probe: `RANGE_EGG_PREMIUM_PCT = 0.1200000000000001`, `eggPremiumMultiplierFor('freerange') = 1.12`. [source-verified + runtime-probed]

## Evidence boundary
S = source-verified, R = runtime-probed (Node native TS; Bun is not installed here), A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe; the published reference year uses seed 3.
