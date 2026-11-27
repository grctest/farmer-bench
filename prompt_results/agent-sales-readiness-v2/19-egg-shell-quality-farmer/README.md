# Audit 19 — The egg-shell-quality farmer

Persona: fixed-seed (`--seed 1`) 365-day egg-quality agent. It manages housing/ranging, checks shell quality before marketing eggs, and verifies shells and guide compliance raise cash. Scope: shell-to-price transmission only.

**Verdict: shell quality and guide-compliant housing are LIVE in the paid price.** The suspected dead premium seam is only partly true: `RANGE_EGG_PREMIUM_PCT` is a fixture-only constant, but the same 1.12 value reaches the sale through `eggPremiumMultiplierFor`. Residual findings are duplicate authorities and missing observation.

Design baseline: `lat.md/livestock.md#Poultry lifecycle and hatchery`, `lat.md/community-welfare.md#Housing and pasture`, `lat.md/enterprise-economics.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Shell quality](stage-2-shell-quality.md) · [Stage 3 — Grade multiplier](stage-3-grade-multiplier.md) · [Stage 4 — Housing guide](stage-4-housing-guide.md)
- [Stage 5 — Range premium](stage-5-range-premium.md) · [Stage 6 — Public sale](stage-6-public-sale.md) · [Stage 7 — Quality payoff](stage-7-quality-payoff.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F19-01 | Medium | Two range-premium authorities: fixture-only `RANGE_EGG_PREMIUM_PCT` and live `eggPremiumMultiplierFor`. |
| F19-02 | Medium | Shell quality is absent from `buildObservation` sales slices. |
| F19-03 | Low | `eggPremiumMultiplier` does not exist; real symbol is `eggPremiumMultiplierFor`. |
| F19-04 | Low | `HOUSING_GUIDE_MATRIX` is live but reported only through `getHousingGuide`-style reads. |

