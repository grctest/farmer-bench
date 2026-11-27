# Audit pack: potato_pvy / potato_blackleg (provisional) (pest-07-potato-provisional-diseases.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Not functional.** Technical support: Not functional for settlement — both profiles exist but are unreachable by any live or advisory selection path. Economic result: Not demonstrated (no runtime probe); source-only arithmetic gives zero entity-specific booked loss or treatment charge.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| potato_pvy | disease / potato: 10/30 C, 420 DD, no wetness field, 3,800¢/acre, 0.55 efficacy, 0.30 max loss, stages emergence+vegetative, `provisional:true` |
| potato_blackleg | disease / potato: 7.2/27 C, 360 DD, 14 h wetness, 3,200¢/acre, 0.50 efficacy, 0.28 max loss, stages emergence+vegetative, `provisional:true` |
| Shadow | source comment: pests.ts:187-191 states the two are appended after `potato_late_blight` so first-match infection pressure keeps blight; grade effects are explicitly 'not claimed'. |

## Stage index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | Not functional |
| [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md) | Partially functional |
| [stage-03-the-advisory-only-trap.md](stage-03-the-advisory-only-trap.md) | Partially functional |
| [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) | Not functional |
| [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) | Partially functional |
| [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) | Not functional |
| [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) | Partially functional |
| [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) | Partially functional |
| [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) | Partially functional |
| [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) | Partially functional |
| [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md) | Partially functional |

| [findings-and-fixes.md](findings-and-fixes.md) | PF1, PF10, PF2, PF5, PF6, PF9 |
| [verification.md](verification.md) | symbol/claim existence, evidence classes, constraints |

## Top findings

1. **PF2 High** — `potato_pvy`/`potato_blackleg` are shadowed by `potato_late_blight`: all three share the same disease pressure component, so the insertion-order tie-break in `profileForCropState` always selects blight — even `pestProfileForCrop(includeProvisional:true)` and `scout_field` cannot surface PVY/blackleg.
2. **PF1 High** — `settledPestProfileId` is never written by engine code, so the only override that could select a provisional profile at settlement is permanently undefined.
3. **PF6 High** — `pestObservationAlerts` calls `profileForCropState` without `includeProvisional`, so no PVY/blackleg alert can ever be raised; `value-added`/pest alerts advertise `spray_field` for a profile that cannot be selected.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.
