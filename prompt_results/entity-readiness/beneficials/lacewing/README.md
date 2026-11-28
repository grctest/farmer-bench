# `lacewing` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** The paid, bounded release, six-release cap, deterministic 35-day expiry, live suppression seam and observation view are source-wired. The advertised persisted-lot purchase path is unreachable from the public tool, `scout_field` and the release result omit release state, efficacy-band provenance is not surfaced, and the published price basis is per-acre (not the flat 2,200¢ in the prompt).
- **Economics: Not verifiable at runtime.** Source-derived charge is `40 acres × 2,200¢/acre = 88,000¢` on the opening field. Suppression factor `max(0.4, 1−0.30) = 0.700` is real in code, but no paired fixed-seed run was executed. Neither generic profitability nor one seed establishes entity profitability.

## Persona / evidence record

Fixed seed `seed-1` (auditor-chosen, recorded only; **no dispatcher probe was run**), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, real catalog bundle), horizon = 365 days (yearIndex 0, days 1–365). Source-first: current findings were formed from `src/` before consulting any prior audit.

Evidence classes: **source-verified** = direct read of current `src/`/`lat.md/`; **committed-artifact** = shipped catalog/register/design-doc rows read as dated evidence; **runtime-probed** = NOT claimed anywhere in this pack; **historical** = prior audit only, used for finding-ID continuity. No `bun test`, full check chain, or live provider was run.

## Entity under audit (source-verified / committed-artifact)

`lacewing` — Green lacewings, efficacy `0.30`, `costCentsPerAcre = 2200`, `persistenceDays = 35`, targets `soybean_aphid` + `corn_rootworm` (`beneficials.ts:33-40`). Targets: `soybean_aphid` (`pests.ts:113`, crop `soybean`) and `corn_rootworm` (`pests.ts:99`, crops `corn`,`corn_early`). Suppression factor `0.700`. Cap `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`; floor `MIN_SUPPRESSION = 0.4`.

## Stage index

| # | Stage | Document |
|---|---|---|
| 1 | Identity and profile | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) |
| 2 | Release action and cost | [stage-02-release-action-and-cost.md](stage-02-release-action-and-cost.md) |
| 3 | Suppression math and the live seam | [stage-03-suppression-math-and-live-seam.md](stage-03-suppression-math-and-live-seam.md) |
| 4 | Pest interaction | [stage-04-pest-interaction.md](stage-04-pest-interaction.md) |
| 5 | Expiry and repeatability | [stage-05-expiry-and-repeatability.md](stage-05-expiry-and-repeatability.md) |
| 6 | Observation and alerts | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) |

## Other deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact-symbol fixes, positive/negative regressions, now-resolved items.
- [verification.md](verification.md) — evidence labels, what was/was not verified, limitations.

## Design-map documents consulted

`lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/entity-readiness-implementation.md`, `lat.md/navigation.md`, root `README.md`, `CHANGELOG.md`. Status was re-derived from `src/` by direct read; design docs were treated as maps, not authorities.
