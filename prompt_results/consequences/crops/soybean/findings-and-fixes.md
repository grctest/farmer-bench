# Findings and fixes — `soybean`

## Resolved since prior audit

No prior audit artifacts were available; nothing is claimed resolved. Runtime not re-probed.

---

## S-01 — Unharvested-soybean carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `unharvestedCarryoverFitnessFactor`
  (`:750-782`), `crop-completion.ts:821-833`.
- **Why it matters:** an unharvested soybean year leaves no marker and no fitness haircut, contradicting the "rotation partner failure is consequential" requirement.
- **Exact fix:** write a yield-less history row at planting and add soybean to the marker set (or make it generic).
- **Positive regression:** plant, skip harvest, cross boundary, plant corn → fitness < 1 with a named marker.
- **Negative regression:** harvested soybean → no unharvested haircut.
- **Re-verified:** `field-history.ts:694-698` (`UNHARVESTED_HISTORY_MARKERS` is still only pumpkin/dry_bean), `field-history.ts:669` (`withPlantingHistoryQuality` still has zero callers), `crop-completion.ts:821-825` (`unharvestedCarryoverFitnessFactor` is live in `applyPlantCompletion`) (source-verified).
- **Scope correction:** every field-level history writer records a **harvest** row with a yield (`crop-completion-harvest.ts:158-169`, `crop-completion.ts:1562-1571`, `crop-operations.ts:1438-1443`), and the only planting-row helper is uncalled, so no history row ever has `yieldPerAcre === undefined`; `hasUnharvestedHistoryMarker` (`field-history.ts:711-722`) therefore cannot fire even for pumpkin/dry_bean. The missing soybean marker is real but the whole marker mechanism is unreachable today, which makes this defect broader than the original text states (still High, unchanged fix).

## S-02 — Soybean has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370`.
- **Why it matters:** the Sep 25–Nov 15 window is advisory only; a mature stand can be combined in a later year.
- **Exact fix:** apply the dated-window gate to all `date_range` crops.
- **Positive regression:** harvest after Nov 15 → `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest Oct 1 → accepted.
- **Re-verified:** `registry-work-order-harvest.ts:326-333` still restricts the dated gate to `dry_bean`, `sugar_beet` or `year_offset >= 1`; soybean (`year_offset: 0`, `soybean.json:45-58`) is not included (source-verified).
- **Scope correction:** the advisory warning the finding calls "advisory only" is published only on the whole-field path (`registry-work-order-harvest.ts:629-635`). Zoned fields take `createZonedHarvestWorkOrder` first (`:260-265`) and that path checks neither the window nor `outsideCatalogWindowWarning`; since every opening field carries zones (`scenario.ts:724-745`, `run-config.ts:89-93`), the default path has no window signal at all.

## S-03 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** only late tiers are charged; the declared early slope (`timing-curves.ts:51-58`) is never applied for calibrated crops.
- **Exact fix:** add and apply an early tier.
- **Positive regression:** plant before May 20 on warm soil → factor < 1.
- **Negative regression:** plant May 20–Jun 5 → factor 1.
- **Re-verified:** `timing-curves.ts:433-450` iterates only `window.lateTiers`; `PLANTING_SLOPES.soybean.lossPerDayEarly = 0.003` (`timing-curves.ts:51-58`) is never read by `calibratedPlantingYieldFactor`, and `crop-completion.ts:826-831` uses the calibrated factor for soybean (source-verified).

## S-04 — Rotation-partner credit is not a ledger entry (Low)

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts:625-641`.
- **Why it matters:** gate wording refers to "N-credit entries" posting once; in fact the credit is a soil-pool mutation with no ledger line, so it is invisible in cash/NAV except through later yield.
- **Exact fix:** document it as a soil credit, or expose it in the harvest settlement summary.
- **Positive regression:** harvest soybean → soil nitrate+ammonium rises by 40 lb/ac × 1.12085 kg/ha.
- **Negative regression:** consecutive soybean → no second rise.
- **Re-verified:** `crop-completion-harvest.ts:616-641` mutates `soil.nitrateNitrogenKgHa`/`ammoniumNitrogenKgHa` (and total N through `applyNutrients`) with no ledger posting; the guard is `field.fieldHistory?.at(-1)?.cropId !== 'soybean'` (`:621-624`) (source-verified).
- **Scope note:** this whole-field path is not the default harvest path; see NEW-01.

## S-05 — Skipping harvest avoids rotation/continuous pressure (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `yield.ts:46-86`; `field-history.ts:23-35`.
- **Why it matters:** history rows come only from harvest, so abandoning a year resets consecutive-crop and legume-predecessor signals.
- **Exact fix:** record planting rows (S-01).
- **Positive regression:** soybean-corn with an abandoned soybean year still counts the soybean predecessor for quality.
- **Negative regression:** a clean rotation is unchanged.
- **Re-verified:** `yield.ts:46-86` and `field-history.ts:23-35` are unchanged in meaning; `terminate_crop` (`crop-completion.ts:1703-1713`) clears the stand without writing a history row or posting a penalty (source-verified).

## S-06 — Pollination seam breadth unproven (Low)

- **Evidence class:** source-verified (mapping), partial (effect).
- **Symbols:** `bees.ts:630`, `:655-705`.
- **Why it matters:** soybean `pollination_effect: light` maps to a 0.25 sensitivity, but the full effect of hive availability on realized yield was not traced end to end.
- **Exact fix:** none required if the mapping is intended; add a targeted test.
- **Positive regression:** hives present at flowering raise `pollinationFactor` above 1.
- **Negative regression:** no hives → factor 1 (never below).
- **Re-verified:** `bees.ts:630` (`soybean: [0.25, light]`), `bees.ts:655-657` (`pollinationSensitivity`) and `bees.ts:690-709` (`pollinationFactor`) (source-verified). The end-to-end yield effect remains **needs-runtime** (no probe authorized).

---

## New findings (enhancement pass)

### NEW-01 (Critical) — Default zoned harvest bypasses soybean settlement entirely

- **Evidence class:** source-verified.
- **Symbols / locations:** `registry-work-order-harvest.ts:260-265` (`createZonedHarvestWorkOrder` before every whole-field gate), `scheduler/index.ts:1055-1091` (zone commit), `crop-zone-commit.ts:488-500` (`harvestZone` call passes only field/zone ids, day, year and reference price), `crop-zones.ts:1071-1092` (`harvestEfficiency ?? 0.97`, `daysDelayed ?? 0`, `combineLossPct ?? 0`, `moisturePct ?? null`, synthetic `testWeight`), `scenario.ts:724-745` + `run-config.ts:89-93` (every opening field has two zones and zones are enabled by default).
- **Why it matters:** the default standard-scenario harvest of a zoned field never runs `applyHarvestCompletion`. It therefore skips the soybean calibrated shatter (`crop-completion-harvest.ts:588-601`), moisture-coupled wet loss (`:576-587`), combine-setting loss/header mismatch, realized test weight and drydown moisture, DON/sprout grade, nutrient export, straw, and the 40 lb/ac legume N credit (`:616-641`). The zoned lot is priced as reference price × (1 − a small dock rate) with a synthetic test weight and no quality/value factor, so a wet, cracked or diseased soybean lot settles like a clean one and the rotation credit the README calls live never posts on the default path. It also publishes no harvest-window warning (S-02).
- **Fix:** give the zoned commit the same settlement inputs as the whole-field path (per-zone stand → `harvestQualityOverlay`, field moisture/drydown, calibrated shatter, combine settings, nutrient export, legume credit) or fan the order out to `applyHarvestCompletion` per zone with zone acreage and a zone-scoped history row. One shared helper must own the math; do not fork a second settlement.
- **Positive regression:** harvest a zoned soybean field with damp beans and compare against the same field harvested on the whole-field path → same moisture, same shatter/wet loss, same grade, same soil N credit, same nutrient export.
- **Negative regression:** a zoned flower harvest keeps the flower-only overlay (`crop-zone-commit.ts:461-482`) and gains no grain settlement; a clean dry soybean lot does not gain a spurious dock.
- **Canonical issue:** shared root cause with `SBA-01` (entity-readiness/crops/soybean), `WW-C02` (winter-wheat), `CAN-01` (canola) and `SUF-01` (sunflower) per the cross-report synthesis; one owner should fix the shared helper.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| S-01 | Confirmed (scope broadened: marker path unreachable for all crops) |
| S-02 | Confirmed (zoned path publishes no window signal) |
| S-03 | Confirmed |
| S-04 | Confirmed |
| S-05 | Confirmed |
| S-06 | Confirmed; effect **needs-runtime** |
| NEW-01 | New (Critical): zoned harvest bypasses soybean settlement |

Counts: 6 confirmed / 0 corrected / 0 invalidated / 1 new. No runtime probe: seed 42, standard ruleset, "standard diversified farm", 365-day horizon, not re-probed; all claims are source-verified or needs-runtime.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
