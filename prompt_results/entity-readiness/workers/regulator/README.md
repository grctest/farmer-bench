# Regulator counterparty — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Fully functional.** Core gap now: no source-level defect remains; economic viability is not runtime-probed (no authorized fixed-seed run).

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

## Renewal status (2026-11-30)

Overall verdict: **Fully functional**. Core gap: no source-level defect remains; economic viability is not runtime-probed (no authorized fixed-seed run).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- None at source level; verdict-level economic viability is not runtime-proven.

Resolved since the prior audit:

- `R-01` — **Resolved:** `adjustReputation` (`reputation.ts:205-232`) now strips the `violation: ` prefix into `bareReason` (`:219-221`) and matches the bare `kind` before the same-day suppression (`:223-230`)
- `R-02` — **Resolved:** `regulatorStandingView` (`reputation.ts:434`) is published as `regulatorStanding` at `observe-views.ts:3504`; `REPUTATION_TRUSTED_MIN_SCORE` is the published threshold; `pollutionRiderPremiumCents`/`POLLUTION_RIDER_PREMIUM_RATE` (`waste-system.ts:662-669`) are the exported liability authorities

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
