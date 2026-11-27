# Audit pack: dry_bean_sclerotinia (pest-09-dry-bean-sclerotinia.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Partially functional.** Technical support: Partial — a real wetness-shaped sclerotinia loss path settles on `dry_bean` at harvest; the declared `sunflower` host has no settlement branch. Economic result: Not demonstrated (no runtime probe); source-only shows a one-off grade/value haircut gated by a completed fungicide, valued against a fixed 100,000¢/acre provisional crop value.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| dry_bean_sclerotinia | disease / dry_bean, sunflower: 10/28 C, 380 DD, 12 h wetness, 3,200¢/acre, 0.60 efficacy, 0.25 max loss, stages flowering+grain_fill |
| Live settlement | dry_bean only: crop-completion.ts:2065-2083 calls `sclerotiniaDiseasePressure`, applies `diseaseSeverityYieldFactor`, and removes efficacy share if `hasFungicide`; grade drops to US No. 2 below 0.92. |
| Sunflower | absent: No `sunflower` branch exists in the disease settlement chain; `sunflower` otherwise appears only as a nitrogen-fixation fraction (crop-completion.ts:233). |

## Stage index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | Partially functional |
| [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md) | Partially functional |
| [stage-03-the-advisory-only-trap.md](stage-03-the-advisory-only-trap.md) | Partially functional |
| [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) | Partially functional |
| [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) | Partially functional |
| [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) | Partially functional |
| [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) | Partially functional |
| [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) | Partially functional |
| [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) | Partially functional |
| [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) | Partially functional |
| [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md) | Partially functional |

| [findings-and-fixes.md](findings-and-fixes.md) | PF1, PF10, PF3, PF4, PF5, PF8, PF9 |
| [verification.md](verification.md) | symbol/claim existence, evidence classes, constraints |

## Top findings

1. **PF8 High** — `dry_bean_sclerotinia` declares `cropIds: ['dry_bean','sunflower']` but the only harvest settlement branch is `crop.id === 'dry_bean'`; sunflower has no sclerotinia loss path.
2. **PF1 High** — `settledPestProfileId` is never written by the engine, so `pestSettlementEconomics` books economics against a re-selected profile rather than a persisted one.
3. **PF9 Low** — `dry_bean_sclerotinia` is not registered in `PROVISIONAL_REGISTER`; its 3,200¢/0.60/0.25 bands carry only the inline comment, no owner/issue/source-register binding.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.
