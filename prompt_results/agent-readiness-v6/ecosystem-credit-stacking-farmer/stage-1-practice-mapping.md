# Stage 1 - Practice mapping

Goal: all three credit programs load and `ecosystemPracticeEligible` maps each to a distinct practice, so one action cannot claim three credits.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | programs from `context.catalog.ecosystemMarkets.programs`; enrollment through `enroll_ecosystem_market` and `enroll_ecosystem_market_season` | source-verified (registration) |
| Reachable | pass | bundle assembly resolves ecosystem-market crops against `CROP_IDS` | committed-artifact |
| Executed | pass | `ecosystemFieldPracticeEligible` checks field, acres, practice and logged actions | committed-artifact |
| Effective | pass | `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` now maps the three catalog practices to distinct action sets (resolved F101-01) | committed-artifact |
| Observable / recoverable | pass | ineligible reasons returned | committed-artifact |
| Settled / durable | n/a | enrollment only | - |

## Trace

- Owner symbols: `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`.
- Ledger: registry fee at enrollment.

## Findings

None.
