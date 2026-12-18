# Stage 1 — Orientation (source-verified)

**Verdict: Partial.** The soil/trafficability reads are live and well-instrumented; the stand-level half of orientation is blind on the shipped opening because zoned stands live in `field.zones[].cropStand` while the reads inspect `field.cropStand`.

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tool / action / schema | `get_field_status` (`tools/registry/observability.ts#getFieldStatus`, order 1.5, domain `observe`, action `get_field_status`, phase `'*'`, `field_ids[]`/`cursor`/`limit`/`include_zones`); `get_soil_status` (order 1.8, phase `'*'`, alias action `get_soil_report`); `get_soil_report` (`registry/observe.ts`, order 20, phase `'*'`, `fieldId`/`field_id`); `get_replant_advice` (order 1.95, phase `'*'`, read-only, `fieldId`/`field_id`, optional `crop`, caller `plantingDay`/`rainMmLast48h` echoed as ignored) | source-verified |
| Registration / availability | all four registered once; `observe` domain has no livestock prerequisite and no dry-run (`lat.md/tool-domains.md#Dry run`); `providerVisibleTools` admits them; `availableToolsForState` applies phase `'*'` in all five windows | source-verified |
| Handler | `getFieldStatus.invoke` pages fields (25 max) and builds per-zone rows; `soilReportTool.invoke` returns texture prior/soil-test history; `getReplantAdvice.invoke` computes `replantTriggered`, `crustingEmergenceLossFraction` and `replantFeasibleForDay` | source-verified |
| Engine mutation | none — all four are read-only; `get_replant_advice` returns the original state | source-verified |
| Scheduler / Night caller | none; `buildObservation` rebuilds the field/alert slices each round | source-verified |
| Persisted state / invariants | reads `field.soil`, `field.trafficable`, `field.zones`, `field.cropStand`; zoned stands are written by `crop-zone-commit.ts#writeZones` (211–234) and validated by `state/invariants.ts#assertCropStands` (1066) | source-verified |
| Observation / alert | `get_field_status` publishes `texture`, `waterFilledPoreSpace`, `trafficable`, `trafficabilityReason`, `seedbedPrepared`, `seedbedCurrentYear`, `crustLossPct`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`, `establishment` block; `get_replant_advice` publishes `targetSource` and `enablingTool: 'plant_field'`; `fieldDecisionProjection` emits `get_replant_advice` hints | source-verified |
| Ledger / NAV | none in these reads | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Texture / WFPS / trafficability / seedbed state are published | `observability.ts#getFieldStatus` 588–599, 637–653 | source-verified | Pass |
| Blocked fields name the enabling operation | `soilTrafficabilityReason`, `PLOW_REQUIRED` → `start_work_order`, `FROST_RISK`, `noticeEnablingTool` normalization | source-verified | Pass |
| Target/emerged population is published | `observability.ts` 678–684; `w3-read-tools.ts#establishmentBlockFor` 85–105 | source-verified | Partial — only `field.cropStand` |
| Replant advice uses actual soil texture and persisted stand data | `observability.ts` 2747–2772 (`field.soil.texture`, `stand.crustRain48hMm`) | source-verified | Pass for whole-field |
| Zoned stands are visible to orientation | `crop-zone-commit.ts#writeZones` writes zones only; `getFieldStatus` reads `field.cropStand`; `getReplantAdvice` reads `readField(...).cropStand` | source-verified | **Fail — F-SP-05** |
| Thin-stand alert fires from a default target | `observe-alerts.ts#1314-1326` requires `stand.targetPlantsPerAcre !== undefined`; fallback exists only in the read tools | source-verified | **Fail — F-SP-02** |

**Findings:** F-SP-05 (High), F-SP-02 (Medium). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md). Runtime was not re-probed.
