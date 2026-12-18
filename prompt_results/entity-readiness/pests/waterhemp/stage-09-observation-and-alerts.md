# Stage 9 — Observation and alerts (`waterhemp`)

**Verdict: partially functional.** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** **partial** (**WH-04**), **S** pass, **P** n/a.
Evidence class: **source-verified**; no runtime probe.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 9.1 | `scout_field` discloses current weed pressure, quality/expected loss, resistance, ladder and an advisory treatment decision with numeric economic threshold | source-verified | `field-work.ts:965–1013`; `field-work-advisory.ts#pestEpidemiologyAdvice` (176–181) |
| 9.2 | `pests.ts#pestObservationAlerts` raises a `spray_field` alert from an above-threshold scouting read, with profile and severity | source-verified | `pests.ts#pestObservationAlerts` (735–800), id `pest:threshold:<field>:<profile>` |
| 9.3 | That alert message names the pressure and "economic threshold" but omits the numeric threshold and the stage window | source-verified | `pests.ts:792–797` → **WH-04** |
| 9.4 | `get_field_status` publishes seedbank stage, resistance, carryover, next-season projection and coded alerts with enabling tools | source-verified | `observability.ts` helper at 444–492; `weedManagementAlerts` at `observe-alerts.ts:2510–2584` |
| 9.5 | `observe.ts#buildObservation` publishes `pestIncidentAdvisory` observation-only and `fieldDecisionProjection` with labelled profile/resistance | source-verified | `observe.ts:4412`; `observe-alerts.ts:3988–4047` |
| 9.6 | Pest profile disclosure marks provisional profiles and basis (`advisory-projection` vs `persisted-state`) | source-verified | `observe-alerts.ts#pestProfileDisclosure` (2040), `#PROVISIONAL_PEST_LABEL`; `lat.md/tools.md:41` |
| 9.7 | Spray refusal codes carry specific `enablingTool` (`scout_field`, `spray_field`, `get_crop_guide`) | source-verified | `field-work-resistance.ts:165–218`; `field-work.ts:436,455` |

## Complete trace

- **Public tool/action and schema**: `scout_field`, `get_field_status`, `get_observation`, `get_drift_risk`, `get_crop_guide` (read-only, phase `'*'` where relevant). [source-verified]
- **Registration and availability predicate**: reads are phase `'*'` or M/A/E as documented; `observe` domain is excluded from dry-run wrapping (`lat.md/tool-domains.md:21`). [source-verified]
- **Handler**: `field-work.ts#scout_field.invoke` builds the observation; `pests.ts#pestObservationAlerts(state)` is spread into observation at `observe-views.ts:5077`. [source-verified]
- **Engine mutation**: `scoutingHistory` is the only write (12-visit cap); alerts are derived views, not persisted state. [source-verified]
- **Scheduler/Night caller**: none for the read; the alerts feed the provider prompt each round via `buildObservation`. [source-verified]
- **Persisted state and invariants**: `scoutingHistory` entries carry `focus:'weed'` for waterhemp, `pressure`, `treatment.economicThreshold` and `treatment.profileId`. [source-verified]
- **Observation/alert**: threshold alert `pest:threshold` uses `severity high` at pressure ≥0.55; weed stage/resistance/carryover alerts name `scout_field`/`get_crop_guide`. [source-verified]
- **Ledger/NAV settlement**: none; all reads are `settlementInput:false` or explicitly `persisted-state` for resistance. [source-verified]

## Finding detail — WH-04 (Low)

`pests.ts:794` publishes `message: '${profile.name} on ${field.id} at X% exceeds the economic threshold; scout_field then spray_field'` without the number the agent must compare against, and without `susceptibleStages`. The numeric threshold is available in the same function from `decision.economicThreshold` (785–789), and the stage window from `profile.susceptibleStages`. Fix and regression scenarios: `findings-and-fixes.md#WH-04`.

No other stage-9 finding. An alert still exists and is actionable; the gap is disclosure detail only.
