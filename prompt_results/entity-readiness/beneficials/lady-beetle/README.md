# Entity readiness audit: Lady beetle (`lady_beetle`)

Source-only individual-entity readiness audit of prompt `beneficial-01-lady-beetle.md`. Evidence classes: **source-verified** (read from current source in this audit), **committed-artifact** (dated file, not re-run), **runtime-probed** (none executed here), **historical** (prior reports). No `bun test`, full check chain or live provider was run.

## Verdict

**Overall: Partially functional.** Technical support: partial — the release writes real state and its suppression reaches harvest settlement, but the exported tool schema hides the release arguments and the published economics/doc chain drift from source. Economic result: **not verifiable** by source-only audit; no fixed-seed 365-day dispatcher probe was executed.

## Persona recorded (not probed)

Seed 1 (fixed, recorded only), standard ruleset, opening scenario: a soybean field with `soybean_aphid` pressure, opening day 1, horizon 365 days. This is a reproducibility record, not a runtime claim.

## Entity parameters (source-verified)

| Field | Value | Source |
|---|---|---|
| id / name | `lady_beetle` / Lady beetles | `beneficials.ts#BENEFICIAL_PROFILES` |
| target | `soybean_aphid` | same |
| efficacy | 0.35 | same |
| price | 1,800 cents **per acre** | `costCentsPerAcre` in same row |
| persistence | 30 days | same |
| cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `beneficials.ts` |
| suppression floor | `MIN_SUPPRESSION = 0.4` (module-private const) | `beneficials.ts` line 66 |

## Stage documents

- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) — Identity and profile
- [stage-02-release-action-and-cost.md](stage-02-release-action-and-cost.md) — Release action and cost
- [stage-03-suppression-math-and-live-seam.md](stage-03-suppression-math-and-live-seam.md) — Suppression math and live seam
- [stage-04-pest-interaction.md](stage-04-pest-interaction.md) — Pest interaction
- [stage-05-expiry-and-repeatability.md](stage-05-expiry-and-repeatability.md) — Expiry and repeatability
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) — Observation and alerts
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) — Failure modes and recovery
- [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) — Profit, invariants, repeatability

## Cross-cutting trace

Public tool `release_beneficials` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (order 24.6, domain `field_work`, phase `M/A/E`) → handler `releaseBeneficials` in `src/farmbench/engine/beneficials.ts` → ledger `crop_protection`/`cash` and persisted `field.beneficials` → settlement `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` at `agronomy.ts:1166` → graded harvest value. Observations use `activeBeneficialReleaseView` via `observe-alerts.ts:2073`. Invariants: `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) and field-state validation. No runtime probe was run.

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
