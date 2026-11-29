# Regulator counterparty — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial (regulator standing now prices every buyer, but the one-hit-per-day suppression seam is unreachable and there is no regulator status slice). Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`reputation.ts`, `compliance.ts`, `buyer-standing.ts`).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; agent files/obeys obligations, triggers a compliance breach and checks price/term consequences and standing observability.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence: **source-verified** direct reads of current `src/`; runtime **not re-probed**; prior reports **historical**/**committed-artifact** leads only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-01-identity-and-catalog.md` | Fully functional |
| 2 Discovery and interaction | `stage-02-discovery-and-interaction.md` | Mostly functional |
| 3 Standing and effect | `stage-03-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-04-spatial-and-setback-interaction.md` | Mostly functional |
| 5 Reputation consequences | `stage-05-reputation-consequences.md` | Partially functional |
| 6 Observation and alerts | `stage-06-observation-and-alerts.md` | Partially functional |
| 7 Failure modes and recovery | `stage-07-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants and repeatability | `stage-08-profit-invariants-and-repeatability.md` | Not verifiable (source-only) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| R-01 | Medium | One-hit-per-day regulator suppression is unreachable (reason format never matches mark key) |
| R-02 | Low | No regulator-specific status slice names the score, band, obligations or next filing tool |

## Now-fixed items

- **Regulator standing now changes price and terms** [source-verified] — `buyer-standing.ts#regulatorComplianceFactor:60-72` (weight `REGULATOR_COMPLIANCE_WEIGHT=0.25`) applied at `:100`, `:112`, `:115` to every buyer's multipliers via `getBuyerStanding`. Neutral 50 yields exactly 1, so untouched saves/golden state do not drift.
- **Violation hit magnitude and marking** [source-verified] — `reputation.ts#recordViolationReputation:270-293` (−12 severe, −4 otherwise, keyed marks).
- **Filing penalty double-count avoidance** [source-verified] — `compliance.ts#sweepComplianceFilings` reports but does not re-apply the schedule `reputationDelta`.
- **Identity/catalog** [source-verified] — `COUNTERPARTY.regulator` pre-seeded by `createReputationState`.

See `findings-and-fixes.md` and `verification.md`.
