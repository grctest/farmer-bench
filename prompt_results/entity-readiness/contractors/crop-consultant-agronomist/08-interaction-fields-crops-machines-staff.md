# Stage 8 - Interaction with fields, crops, machines and staff

**Stage verdict: Partially functional.** The advice-to-action vocabulary is
wired to real tools (`treat` -> `spray_field`, `change_plan` ->
`record_crop_plan`, `investigate` -> `scout_field`), and every downstream
gate (sprayer capacity, pollinator/label, no-till) remains enforced. But for
the agronomist `treat` and `change_plan` are never emitted, and the reply has
no connection to crop stage, pest pressure, nutrient advice or scouting - so
only the negative spray hold actually reaches a field.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| `treat` leads to a gated `spray_field` | `consultEnablingTool` 1190; spray gate 220-255; label gates `registry-work-orders.ts` 2204-2252 | SV | Pass as vocabulary, unreachable for agronomist (AGR-AUD-02) |
| `change_plan` leads to a real plan update | `consultEnablingTool` 1191 -> `record_crop_plan` (`field-work.ts` 1803-1805); plan persisted by `crop-plan.ts#recordCropPlan` per `crops.md` line 126 | SV | Pass as vocabulary, unreachable for agronomist |
| `investigate` leads to a scouting action | `consultEnablingTool` 1192 -> `scout_field` (`field-work.ts` 699) | SV | Pass (but the consult does not seed or require it) |
| Only those actions change field state | consult writes no field state (stage 2); `spray_field`/`record_crop_plan`/`scout_field` are the real mutators | SV | Pass |
| Hired/owned sprayer capacity enforced | `createSprayWorkOrder` binds or queues on machine/operator; activation re-derives capacity (`registry-work-order-activation.ts` per `tool-plumbing.md` line 49) | SV | Pass |
| Pollinator gates enforced | `applySprayLabelChecks` / strict policy (`tool-domains.md` line 45) | SV | Pass |
| No-till constraints enforced | `crop-operations.ts#applyFieldOperationCompletion` refuses a till on a no-till field (`crop-operations.md` line 102); spray is unaffected | SV | Pass |
| Agronomist distinct from vet/nutritionist | separate `SPECIALISTS` ids and `COUNTERPARTY` keys; topics `crop` vs `health` vs `nutrition` (160-169) | SV | Pass |
| Advice reaches real crop decisions positively | no consumer other than the hold; no nutrient/scouting link | SV | Fail (AGR-AUD-02) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=status` -> suggestion; then `spray_field` / `record_crop_plan` / `scout_field` | SV |
| Exact schema | consult 67-163; spray 377-381; plan and scout have their own schemas in `field-work.ts` | SV |
| Registration/availability | all M/A/E; spray requires `field_work` domain (always active in standard runs) | SV |
| Handler | consult reply 593-788; spray 382-464; plan `record_crop_plan` (1803+); scout 699+ | SV |
| Engine mutation | only the downstream tool mutates the field; the consult mutates the record | SV |
| Scheduler/Night caller | reply at `finance-system.ts` 184; spray completion in scheduler | SV |
| Persisted state | record; work order; crop plan; scouting history | SV |
| Observation/alert | consult alert names the enabling tool; pest alert (`pests.ts` 735-800) is independently driven by scouting | SV |
| Ledger/NAV | fee; downstream tool costs | SV |

## Detail

The agronomist's advice is disconnected from the field in both directions:
it is not *generated* from the field (no scouting, stage or pressure input),
and it is not *consumed* by the field except as a hold. The nutrient side is a
good illustration: `cornMRTNNitrogenBand` and `authoritativeCreditedNRecommendation`
already provide calibrated N guidance to the free `get_corn_mrtn_n_rate_band`
read and to fertilizer orders (`nutrient-herd-detail.md` lines 23-27), yet no
agronomist reply is ever routed into that path. The scouting side is similar:
`pestObservationAlerts` already turns a fresh above-threshold scout into a
`spray_field` alert without any paid consult.

## Findings touching this stage

- **AGR-AUD-02 (High)** - advice has no positive effect; `treat`/`change_plan`
  unreachable.
- **AGR-AUD-01 (High)** - advice is not derived from the field.
- **AGR-AUD-09 (Low)** - `treat` hint omits the scouting prerequisite.

## Not re-probed

No field work order was created.
