# `predatory_mite` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** The paid, capped, 28-day release and a live suppression seam against `gray_leaf_spot` are source-wired. The persisted-lot path is unreachable from the public tool, `scout_field`/release result omit release state, provenance is not surfaced, and the price basis is per-acre.
- **Economics: Not verifiable at runtime.** `40 acres × 2,000¢/acre = 80,000¢`; factor `max(0.4, 1−0.25) = 0.750`. No paired fixed-seed run executed.

## Persona / evidence record

Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); horizon 365 days (yearIndex 0, days 1–365). Source-first; no dispatcher probe, `bun test`, full check chain, or provider. **source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/design rows as dated evidence; **runtime-probed** = none; **historical** = prior audit only for finding-ID continuity.

## Entity under audit

`predatory_mite` — Predatory mites, efficacy `0.25`, `costCentsPerAcre 2000`, `persistenceDays 28`, target `gray_leaf_spot` (`beneficials.ts:49-56`). Target: `gray_leaf_spot` is a `disease` guild on `corn`,`corn_early` (`pests.ts:127-135`). Factor `0.750`; cap 6; floor 0.4. The floor does not bind for this entity (informational, not a defect).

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

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions, now-resolved items.
- [verification.md](verification.md) — evidence labels and limitations.

## Design-map documents consulted

`lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/navigation.md`, root `README.md`, `CHANGELOG.md`. Status re-derived from `src/`.
