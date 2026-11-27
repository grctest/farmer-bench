# `lacewing` — FarmBench individual-entity readiness audit

**Overall verdict: Partially functional**

- Technical support: Partially functional: the paid release, cap, seeded expiry, live suppression seam, observation view and invariant checks are source-wired. The advertised fixed price is per-acre, the persisted-lot path is unreachable from the public tool, provenance is not exposed, and `scout_field` omits release state.
- Economics: Not verifiable at runtime. Source-derived charge on the 40-acre opening field is 2,200¢ PER ACRE -> 88,000¢ on the 40-acre opening field, not the advertised fixed figure; the quality effect is real in code (factor 0.700) but no paired fixed-seed run was executed to establish entity profitability.

## Persona / evidence record

Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

**source-verified** = direct read of current `src/` or `lat.md/`; **committed-artifact** = shipped catalog/design doc read as dated evidence; **runtime-probed** = NOT claimed anywhere in this pack (no dispatcher, `bun test`, provider, or full check chain was run); **historical** = prior audit/report only, used at most for finding-ID continuity.

## Entity under audit

`lacewing` — Green lacewings, efficacy 0.30, costCentsPerAcre 2200, persistenceDays 35, targets `soybean_aphid` + `corn_rootworm` (beneficials.ts:33-40)

Targets and crops: `soybean_aphid` (pests.ts:113-117, cropIds `soybean`) and `corn_rootworm` (pests.ts:99-102, cropIds `corn`,`corn_early`). Published price basis: 2,200¢ PER ACRE -> 88,000¢ on the 40-acre opening field. Computed suppression factor for this entity: 0.700.

## Stage index

| # | Stage | Document |
|---|---|---|
| 1 | Identity and profile | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) |
| 2 | Release action and cost / Enrolment and eligibility | [stage-02-release-action-and-cost.md](stage-02-release-action-and-cost.md) |
| 3 | Suppression math and the live seam / Record and practice duties | [stage-03-suppression-math-and-live-seam.md](stage-03-suppression-math-and-live-seam.md) |
| 4 | Pest interaction / Sale or payment resolution | [stage-04-pest-interaction.md](stage-04-pest-interaction.md) |
| 5 | Expiry and repeatability / Live path versus advisory | [stage-05-expiry-and-repeatability.md](stage-05-expiry-and-repeatability.md) |
| 6 | Observation and alerts | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) |

## Other deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact-symbol fixes, positive/negative regressions.
- [verification.md](verification.md) — what was and was not verified, evidence labels, and limitations.

## Design-map documents consulted

`lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/entity-readiness-implementation.md`, `lat.md/navigation.md`, root `README.md`, `CHANGELOG.md`. These were read as implementation maps; status was re-derived from `src/` by direct read.
