# Stage 9 — Observation and alerts

## Scope

Verify scouting observations, `scout_field`, `buildObservation` and threshold alerts disclose current pressure, economic threshold, stage window and next enabling tool.

## Trace

| Surface | Source | Exposes |
|---|---|---|
| `scout_field` result | `field-work.ts:936-1070` | observed weeds/insects/disease, `pestQuality`, `expectedLossPct`, `recentlyTreated`, `resistance`, `resistanceLimit`, `epidemiology` (profile, accumulatedDegreeDays, degreeDayShare, leafWetnessHours, actionThreshold, economicThreshold, pressureSource, treatment `treat`), `advice` string |
| Persisted scouting record | `field-work.ts:938-960` | `focus`, `pressure` (max of noised components), `uncertainty`, `treatment {treat, economicThreshold, currentPressure, profileId}` |
| Paid visit | `info-economy.ts:709-870` | noisy pest observation; derives a treatment block from `profileForCropState` + `pestTreatmentDecision` |
| Field decision projection | `observe-alerts.ts:4595-4660` | `pestPressure {profileId, profileName, kind, pressure, actionThreshold, economicThreshold, preventableLossCentsPerAcre, netBenefitCentsPerAcre, treatmentCostCentsPerAcre, cropValueCentsPerAcre, degreeDayShare, scoutingAgeDays, provisional}`, `enablingTool: 'scout_field'` |
| Threshold alert | `pests.ts:749-833` (`pestObservationAlerts`) → `observe-views.ts:7640` | `pest:threshold:<field>:<profile>` message with pressure %, severity and `enablingTool: 'spray_field'`; `valueBasis: 'provisional_flat_proxy'` + `settlementInput: false` when no catalog crop value |
| Forecast alert | `observe-alerts.ts:2445-2520` | `pest:forecast:<field>:<profile>`, `enablingTool: 'scout_field'` |
| Field status | `observability.ts:724-748` | `leafWetnessHours`, `infectionPressure`, `rotationPathogenPressure`, `sclerotiniaPressure` |
| Harvest-forecast limiter | `observe-views.ts:4520-4540` | `diseaseBlock {pressurePct, yieldFactor, maxYieldLossPct}`, advisory-band list |
| `buildObservation` | `observe.ts:5509-5520` → `buildObservationTail` → `observe-views.ts:7640-7641` | alerts are part of the per-round observation |
| Enabling-tool validity | `enabling-tool-integrity.ts` | `spray_field`, `scout_field` are registered names |

## Gaps

- **GLS-04 (Medium)** — `pestObservationAlerts` computes a single scalar `pestScoutingAccumulatedPressure(history)` and passes it as weeds, insects *and* disease simultaneously. `profileForCropState` then tie-breaks by insertion order: on corn during emergence/vegetative the alert names `corn_rootworm`; only at flowering/grain_fill does it name `gray_leaf_spot`. The alert also never reads the persisted live `infectionPressure`.
- **GLS-05 (Medium)** — `pestForecastAlerts` passes a **single day's** degree-days to `pestDegreeDayPressure` (dividing by the 480 dd threshold). Max possible pressure for gray leaf spot ≈ 20/480 = 0.042, far below the 0.22 action threshold, so the next-day gray leaf spot forecast alert can never fire.
- **GLS-09 (Low)** — no payload exposes `susceptibleStages` or `stageSusceptible`; the agent cannot see why a stage-gated pressure read dropped.
- **GLS-10 (Low)** — the advisory degree-day band loop in `observe-views.ts:4588-4620` lists only `corn_rootworm` and `fusarium_head_blight`; gray leaf spot is omitted from the advisory band display on corn.

## Evidence matrix

| Gate | Verdict |
|---|---|
| Threshold alert exists and names an enabling tool | pass |
| Alert names gray leaf spot on corn | **partial** — only at flowering/grain_fill (GLS-04) |
| Alert pressure reflects live infection pressure | **fail** — scouting scalar (GLS-04) |
| Economic threshold & cost disclosed | pass |
| Stage window disclosed | **fail** (GLS-09) |
| Next-day forecast usable | **fail** (GLS-05) |
| Hidden outbreak is avoidable | partial — `get_field_status` publishes `infectionPressure`, so the agent can read it if it knows to look |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — the threshold/field-status surfaces disclose pressure, threshold and cost; the threshold alert's profile choice and both forecast/stage-window surfaces are defective.
