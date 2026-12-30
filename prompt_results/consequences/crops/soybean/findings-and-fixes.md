# Findings and fixes — soybean

Re-derived on 2026-12-29 from the current tree. Evidence class `source-verified` only — runtime behaviour was not re-probed. Run identity: seed 1, ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 (730 for rollover), `realism_v1` for pollination/late-moisture seams.

Severity scale (shared consequence contract): **Critical** = loss of a headline consequence with no observable state; **High** = a required causal chain is unreachable or mispriced; **Medium** = a consequence is missing on a secondary path; **Low** = disclosure/consistency gap.

## Resolved since prior audit

The prior report in this folder recorded F1, F2 and F3. None has been fixed in current source:

| Prior finding | Status now | Note |
|---|---|---|
| F1 soybean missing from `FROST_CROP_HARDINESS_C` | **Still open** | `weather.ts:56` table still omits `soybean`; `FROST_TENDER_CROPS` derives from it |
| F2 `UNHARVESTED_HISTORY_MARKERS` lacks soybean | **Still open** | `field-history.ts:713` still `{pumpkin, dry_bean}` only |
| F3 no harvest-window deadline for soybean | **Still open** | `harvest-gates.ts:48` blocks only dry_bean/sugar_beet/year-offset |

The following **historical** entity-readiness findings for soybean (SB-01..SB-07, committed test `tests/unit/entity-readiness/crops-soybean.test.ts`) remain resolved in the current source:

| Old finding | Status | Implementing symbol |
|---|---|---|
| SB-01 legume N credit required a live harvest path | **Resolved** | `crop-completion-harvest.ts#applyHarvestCompletion` (`legumeCreditLbAc` → `legumeCreditKgHa`, half nitrate/half ammonium); `crop-zones.ts#legumeNCreditForCrop` |
| SB-02 settlement honours the catalog planting window | **Resolved** | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.soybean` (140–156), `#calibratedPlantingYieldFactor`, `#finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR` |
| SB-03 crop guide publishes soybean economics | **Resolved** | `get_crop_guide` (`observability.ts`) + catalog |
| SB-04 light pollination is observable and advisory | **Resolved** | `bees.ts#pollinationSensitivity`, `#pollinationFactor`, `buildObservation` (`manage_bees`) |
| SB-05 IP-backed soybean fallback and identity gates | **Resolved** | `timing-curves.ts#ipBackedContractFactor`, `specialty-contracts.ts#specialtyIdentityGates`, `#identityPreservedSettlementCents` |
| SB-06 harvest moisture bands agree | **Resolved** | `calibrated-weather.ts#CALIBRATED_DRYDOWN.soybean` mirrors `grain-handling.json` |
| SB-07 dry-run domains + pod-fill alias | **Resolved** | `get_crop_guide` bulletin (`stageAliases`), `toolAcceptsDryRun` |

## Open findings (severity-ranked)

### F1 — High — Soybean is missing from the frost-hardiness table, disabling the planting and harvest frost gates

- **Evidence:** `source-verified`. `src/farmbench/engine/weather.ts:56` `FROST_CROP_HARDINESS_C` lists corn, corn_early, sorghum, sugar_beet, sunflower, winter_wheat, canola, oats, barley, alfalfa, cover_mix, cut_flowers, sunflower_flowers, pumpkin, dry_bean, potato, apple, grape, peach, cherry, strawberry — **no `soybean`**.
- **Caller chain:** `isFrostTenderCrop('soybean')` (`weather.ts:106`) false →
  - `FROST_TENDER_CROPS = Object.keys(FROST_CROP_HARDINESS_C)` (`water-rights.ts:1297`) excludes soybean → `frostPlantingGate` (`water-rights.ts:1322`) returns `{gated:false, failedStandRisk:0}` → `plantingFrostAssessment` (`registry-work-order-planting.ts:174`) never returns `FROST_RISK` and `plantingFrostStandFails` (`work-order-planning.ts:363`) is never called for soybean.
  - `frostHarvestGate` (`weather.ts:1546`) returns `{gated:false, qualityRisk:0}` → harvest frost gate never fires.
  - `evaluateCropKillGates` still uses `hardinessThresholdC('soybean')` → `DEFAULT_FROST_HARDINESS_C = 0` (`weather.ts:94`), so an in-season sub-zero frost is still graded/killed at 0 °C.
- **Persisted before/after:** with a forecast frost, planting sets no `frostStandFailed`; in-season sub-zero frost sets `stand.frostDamagePct` / `stage:'failed'` / `deathCause:'frost'` (works). No ledger/NAV effect on the gate itself; the lost N1 frost-stand-failure/replant cost is the economic consequence.
- **Exact fix:** add `soybean: 0` to `FROST_CROP_HARDINESS_C` in `src/farmbench/engine/weather.ts:56` (the `FROST_TENDER_CROPS` list derived from it then restores both gates with no second list). Value 0 matches the default hardiness the kill gate applies today.
- **Paired regressions:**
  - *Positive*: `plant_field` soybean with a returned forecast ≤0 °C → `FROST_RISK` unless `frostOverride:true`; with override, `plantingFrostStandFails` can set `frostStandFailed` and thin the stand. `harvest_field` under a forecast ≤0 °C requires `frostOverride` and applies `qualityRisk`.
  - *Negative*: `isFrostTenderCrop('soybean') === false` today (after fix, true); a warm forecast does not gate; no seed is consumed on a rejected proposal.
- **Evidence class:** source-verified.

### F2 — Medium — An unharvested soybean stand leaves no persisted rollover legacy

- **Evidence:** `source-verified`. `src/farmbench/engine/field-history.ts:713` `UNHARVESTED_HISTORY_MARKERS = { pumpkin: 'unharvested_pumpkin', dry_bean: 'unharvested_dry_bean' }` only.
- **Caller chain:** `writeCarryOverFieldMarker` (`scheduler/carry-over.ts:33`) → `withUnharvestedCarryoverMarker` (`field-history.ts:749`) returns the field unchanged when `unharvestedHistoryMarkerForCrop(cropId) === undefined`. Called from `applyPlantCompletion` (`crop-completion.ts:1239`) and the day-365 Night backfill (`crop-completion.ts:1937`). For soybean both are no-ops. Also harvest is the only writer of a yielded soybean history row; an unharvested soybean is never in `field.fieldHistory`.
- **Persisted before/after:** before, an unharvested stand; after rollover, `field.cropStand` remains (then `stage:'failed'` on frost) but `field.fieldHistory` has no record and `unharvestedCarryoverFitnessFactor` returns 1. `rotationPathogenPressure`/`rotationWeedPressure` do not see the skipped soybean. No phantom inventory or N credit is created (correct).
- **Spread/observation gap:** `environmentalReadinessAlerts` (`observe-alerts.ts:1410`) maps only `unharvested_pumpkin` / `unharvested_dry_bean` to `field:unharvested:<field>:<crop>`, so no carry-over notice is raised for soybean.
- **Exact fix:** add `soybean: 'unharvested_soybean'` to `UNHARVESTED_HISTORY_MARKERS` in `src/farmbench/engine/field-history.ts:713`, and extend the `environmentalReadinessAlerts` marker→crop mapping (`observe-alerts.ts:1410`) and `carryOverFieldMarkers` (`scheduler/carry-over.ts:46`) to resolve the soybean marker. Because `unharvestedCarryoverFitnessFactor` is host-group aware, this yields the bounded 0.06 next-year planting-fitness haircut for a same-group successor and records the skipped season.
- **Paired regressions:**
  - *Positive*: plant soybean, never harvest, advance to day-365 Night/next year → a no-yield history row exists for the soybean year; next soybean/corn planting fitness is reduced (≤ 0.94); a `field:unharvested` alert fires with `enablingTool: get_field_status`.
  - *Negative*: a harvested soybean year writes a yielded history row and does not trigger the unharvested alert; a field with no soybean history keeps fitness 1.
- **Evidence class:** source-verified.

### F3 — Low — No harvest-window deadline row for soybean outside Sep 25–Nov 15

- **Evidence:** `source-verified`. `harvestWindowBlock` (`src/farmbench/tools/harvest-gates.ts:48`) blocks only `dry_bean`/`sugar_beet` (or a `year_offset >= 1` window); for soybean the market window produces only the generic `outside_catalog_window` warning at booking. `namedDeadlines` (`observe-alerts.ts`) has no harvest-window kind, and `plantingWindowDeadlines` (`work-order-planning.ts:313`) covers planting only.
- **Effect:** a soybean stand can be carried past Nov 15 with no explicit deadline; the earliest date-based warning is the generic `crop:standing_shatter` alert once standing shatter reaches 5% (≈13 days after maturity). The consequence itself (shatter, sprout/mould risk, horizon marker) still exists.
- **Exact fix:** add a harvest-window deadline row to `namedDeadlines` for crops with a `date_range` harvest window, using `cropCalendarWindow(harvest.window)` and `enablingTool: 'harvest_field'` (and include it in the severity/daysUntil projection), so a soybean stand approaching Nov 15 is disclosed before the shatter alert.
- **Paired regressions:**
  - *Positive*: a mature soybean stand before Nov 15 yields a deadline row `harvest_window:<field>:soybean` with `dueDay` run day 260 and `enablingTool: harvest_field`; overdue severity is high.
  - *Negative*: the deadline does not block harvest and does not appear when the crop is harvested or terminated.
- **Evidence class:** source-verified.

### F4 — Low — Field sprout damage at harvest is modelled only for winter wheat

- **Evidence:** `source-verified`. `crop-completion-harvest.ts:1417-1424` computes `sproutDamagePctForHarvest` only when `crop.id === 'winter_wheat'`; for soybean `sproutDamagePct = 0`.
- **Effect:** soybean wet-exposure "sprout loss" is priced through standing shatter, field rewet/moisture, wet-holding and storage mycotoxin, not an in-field sprout-damage grade. The consequence chain is not absent, but the specific in-field sprout signal the prompt names is absent.
- **Exact fix (optional):** extend the branch to oilseed/grain crops whose catalog `grain-handling` marks a short-term holding/temperature band (e.g. `soybean`), feeding the existing `sproutDamagePct`/`sproutGrade`/`sproutFactor` path.
- **Paired regressions:**
  - *Positive*: a mature soybean stand rewet above safe moisture and left unharvested past the holding window produces `sproutDamagePct > 0` and a `sprout_damaged` grade.
  - *Negative*: a timely dry harvest has `sproutDamagePct = 0` and no grade change.
- **Evidence class:** source-verified.

## Notes (not findings)

- `waterStressFactor` (`yield.ts:96`) and `lodgingLossFactor` (`timing-curves.ts:747`) are advisory-only and are **not** live settlement multipliers (documented in `ADVISORY_LOSS_FACTOR_LABELS`); the live paths are `etDeficitYieldFactor`/`WATER_STRESS_KY` and `lodgingStressFactor`.
- `moistureDiscountCents` (`harvest.ts:306`) is preview-only; actual cash dockage comes from the elevator buyer terms and `buildSettlementTicket`.
- `compactionUplift` (`soil-grading.ts:97`) is advisory; planting persists its bounded value into `field.compaction`, which settles via `soilGradingQualityFactor`.
- `settledLotPriceCents`'s crop-explicit refusal matrix (`cropQualityRefusal`, `crop-quality.ts:2493`) has no soybean branch; the 18% soybean severe-moisture refusal is applied consistently by `assertLotSaleable` (`elevator.ts:408`) at every outlet, verified.
- `soybean` is not in `SPECIALTY_CROP_IDS`; it uses grain rules plus the `ip_soybean`/`high_oleic_soybean` programme terms through `specialtyIdentityGates`.
