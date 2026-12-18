# Stage 1 — Identity and profile (`waterhemp`)

**Verdict: fully functional.** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** pass, **S** pass, **P** n/a.
All evidence below is **source-verified** (current working tree, read-only). No runtime probe was run.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 1.1 | Profile `waterhemp` loads with `kind:'weed'`, crops `corn/corn_early/soybean`, 10/35 °C, 250 DD, 1,800¢/acre, 0.85 efficacy, 0.30 max loss, no `leafWetnessThresholdHours` | source-verified | `src/farmbench/engine/pests.ts#PEST_PROFILES` (lines 476–489) |
| 1.2 | First-match path is deterministic: `potato_late_blight` is inserted before the provisional `potato_pvy`/`potato_blackleg` entries; provisional profiles are skipped in settlement selection | source-verified | `pests.ts#PEST_PROFILES` (427–475), `#profileForCropState` (540–562) |
| 1.3 | One profile-selection authority used by scouting, weather stress and harvest; stage gate honours `susceptibleStages` (`emergence`, `vegetative`, `flowering` for waterhemp) | source-verified | `pests.ts#profileForCropState` (517–564); `field-work-advisory.ts#pestProfileForCrop` (import at 9, returns `profileForCropState` at 109) |
| 1.4 | `scout_field` exposes the selected profile's guild-specific weed pressure, cost ladder, resistance and state-derived numbers | source-verified | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` → `scout_field` (699–1026); data keys `weeds`, `pestQuality`, `resistance`, `weedLadder` (965–1009) |
| 1.5 | Tool is exposed once, provider-visible, non-placeholder, phase `'*'` | source-verified | `field-work.ts:699` single `name: 'scout_field'`; `tools/registry.ts#providerVisibleTools` (968–970), `#isAgentAdmitted` (962–964), `#availableToolsForState` (1054–1088) |

## Complete trace

- **Public tool/action and schema**: `scout_field` (`field_work`, `action:'scout'`, phase `'*'`). Schema built by `schemaWithExtraArgs`/fallback keys; declared handler keys include `fieldId/field_id`, `zoneId/zone_id`. [source-verified]
- **Registration and availability predicate**: one entry at `field-work.ts` order 17.5; `availableToolsForState` admits it in every phase; no `available`/`prerequisite` predicate and not in `LIVESTOCK_ONLY_TOOLS`. `TOOL_BY_NAME` freezes the name index so a duplicate cannot shadow. [source-verified]
- **Handler**: `field-work.ts#scout_field.invoke` resolves field/stand, computes `daysPlanted`, calls `pestPressureComponents(seed, day, fieldId, cropId, daysPlanted)` and `pestProfileForCrop(cropId, components, {stage})`. [source-verified]
- **Engine mutation**: `scoutingHistory` is prepended with a bounded 12-visit record (`field.scoutingHistory` slice at 948–951) whose `focus` is `'weed'` when the selected profile is a weed (921), and whose `pressure` is the max of the three guild components (922–929). [source-verified]
- **Scheduler/Night caller**: none required for the read; the record is consumed by Night/Scheduler-adjacent observation and spray gates (`field-work-resistance.ts#sprayThresholdBlock`). [source-verified]
- **Persisted state and invariants**: `scoutingHistory` is field-local bounded state; `assertStateInvariants` does not add a pest-specific identity bound, but `PEST_PROFILES` is a frozen record keyed by id and profile choice is deterministic. [source-verified]
- **Observation/alert**: `data` publishes `weeds/insects/disease`, `pestQuality`, `expectedLossPct`, `resistance`, `weedLadder`, `weedLadderNote` and `epidemiology.treatment.economicThreshold` (965–1013). [source-verified]
- **Ledger/NAV settlement**: scouting charges no weed-tool cost (`weedLadderNote` at 1008–1009); no cash or lot mutation in this stage. [source-verified]

## Notes and non-findings

- The persona's "plan-derived magnitudes" caveat is documented on `PestProfile` (`pests.ts:308–311`) and is not an exposure defect. It is not re-reported as an open finding.
- `potato_pvy`/`potato_blackleg` are `provisional: true`; `profileForCropState` skips them unless `includeProvisional` or a persisted profile id selects them. This is the documented deterministic first-match rule and is **not** a waterhemp defect.
- No stage-1 finding. Regression scenarios are in `findings-and-fixes.md` for the findings that exist; this stage has none.
