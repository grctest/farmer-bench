# Stage 6 — Observation and alerts

**Question.** Do scouting and `buildObservation` disclose current `herbicide carryover` state, the decision thresholds and the next enabling tool so the agent can act before the season is lost?

**Gate verdict: Partial** (source-verified). `buildObservation` and `get_field_status` publish the residue and band; scouting does not, and the carryover alert points to a crop guide that does not cover carryover or plant-back.

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Field observation publishes residue | `fieldDecisionProjection` adds `herbicideCarryover`, `herbicideCarryoverBand` (`clear` <0.1, `low` <0.4, `caution` <0.7, `restricted`), `herbicidePlantBackDays` (`carryoverPlantBackDays`), `herbicideDaysToSafe` (decay loop to <0.1), and last-spray day/year/days-since | `src/farmbench/engine/observe-alerts.ts:4675–4720`; merged at `src/farmbench/engine/observe.ts:6153`; types at `src/farmbench/engine/observe.ts:1381–1391` | source-verified |
| Status read publishes residue | `get_field_status` rows include `herbicideCarryover`, and `weedRisk` includes `carryover` plus a `HERBICIDE_CARRYOVER_HIGH` alert at ≥ 0.4 with `enablingTool: 'get_crop_guide'` | `src/farmbench/tools/registry/observability.ts:1022`, `:441–503`, `:676` | source-verified |
| Observation alert | `weedManagementAlerts` raises a medium alert at `carryover >= 0.4`, id `weed:<field>:carryover`, `basis: persisted-state`, `settlementInput: true`, message naming `decayHerbicideCarryover`, `enablingTool: 'get_crop_guide'` | `src/farmbench/engine/observe-alerts.ts:2916–2930` | source-verified |
| Alert is wired into observation | `weedManagementAlerts` is called by the observation alert builder | `src/farmbench/engine/observe-views.ts:7639` | source-verified |
| Scouting discloses residue | **No.** `scout_field` returns weeds/insects/disease, resistance, `weedLadder`, epidemiology and advice, but no `herbicideCarryover`, band, plant-back days or days-to-safe | `src/farmbench/tools/registry/field-work.ts:708–1065` (no carryover key) | source-verified (defect, HC-04) |
| Decision thresholds exposed | Band boundaries are published in `fieldDecisionProjection`; the plant-back days derive from `carryoverPlantBackDays`; the hard alert threshold is 0.4. The `weedToolDecision` stage gates are in `scout_field` via resistance and pressure, but the plant-back threshold is only in observation, not scouting. | `src/farmbench/engine/observe-alerts.ts:4683–4719`; `src/farmbench/engine/application-constraints.ts:444–455` | source-verified |
| Next enabling tool | For carryover: `get_crop_guide` — but that tool returns stages, GDD, planting windows and economics, with no carryover or plant-back section (dead end). For seedbank/resistance: `scout_field` (live). For plant-back rejection: `advance_one_day` (live). | `src/farmbench/tools/registry/observability.ts:1829–2050`; `src/farmbench/tools/registry/field-work.ts:338` | source-verified (defect, HC-04) |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `get_observation`, `get_field_status`, `scout_field` | `src/farmbench/tools/registry/observe.ts`; `src/farmbench/tools/registry/observability.ts:511`; `src/farmbench/tools/registry/field-work.ts:708` | source-verified |
| Registration / availability | `observe`/`field_work`, phase `*`; no state gate; provider-visible | `src/farmbench/tools/registry.ts:1006`, `:1092` | source-verified |
| Handler | `buildObservation` merges `fieldDecisionProjection`; `getCoverage` reads `weedRiskView`; `scout_field` returns its own payload | `src/farmbench/engine/observe.ts:6153`; `src/farmbench/tools/registry/observability.ts:441`; `src/farmbench/tools/registry/field-work.ts:708` | source-verified |
| Engine mutation | None (all reads) | — | source-verified |
| Scheduler / Night caller | Observation system runs at the end of every tick; alerts evaluated on build | `src/farmbench/engine/tick.ts:21`; `src/farmbench/engine/observe-views.ts:7639` | source-verified |
| Persisted state / invariants | Reads persisted `field.herbicideCarryover` and `field.soil.organicMatterPct` | `src/farmbench/engine/observe-alerts.ts:4675–4697` | source-verified |
| Observation / alert | Band/plant-back/days-to-safe; alert at ≥ 0.4 | `src/farmbench/engine/observe-alerts.ts:2916–2930, 4675–4720` | source-verified |
| Ledger / NAV settlement | None; alert marked `settlementInput: true` only as an advisory read of persisted state | `src/farmbench/engine/observe-alerts.ts:2923–2929` | source-verified |

## Notes

- The agent can still see carryover in `get_observation` and `get_field_status`, so the state is not hidden; the gap is the scouting surface and the dead-end enabling hint.
- On the canonical zoned opening the published value is 0 because the increment writer is skipped (HC-01); once injected, the read surface works.
- No runtime behavior was probed.

