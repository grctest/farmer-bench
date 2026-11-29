# `predatory_mite` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional.**

- **Technical support: Partially functional.** The paid, capped, 28-day release, the floor-bounded suppression seam against `gray_leaf_spot`, expiry and the observation projection are source-wired. The persisted-lot path is unreachable from the public tool, `scout_field` omits releases, provenance is not surfaced, and the result omits the advertised release id.
- **Economics: Not verifiable at runtime.** 40 acres × 2,000¢/acre = 80,000¢ on the opening 40-acre field; suppression factor `max(0.4, 1−0.25) = 0.750`. No paired fixed-seed run or dispatcher probe was executed.

## Persona / evidence record

Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Entity under audit

`predatory_mite` — Predatory mites, efficacy `0.25`, `costCentsPerAcre 2000`, `persistenceDays 28`, target `gray_leaf_spot` (`beneficials.ts:49-56`). Target crops: corn, corn_early (disease guild) (`pests.ts:127-139`). Factor `max(0.4, 1−0.25) = 0.750`; cap 6 (`beneficials.ts:63`); private floor 0.4 (`beneficials.ts:66`).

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
- [verification.md](verification.md) — evidence labels, verification scope and limitations.

## Design-map documents consulted

`lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/navigation.md`, root `README.md`, `CHANGELOG.md`. Status re-derived from `src/`.
