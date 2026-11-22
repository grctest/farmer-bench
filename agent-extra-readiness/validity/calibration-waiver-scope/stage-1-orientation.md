# Stage 1 — Orientation

**Contract (`lat.md/validity.md#Calibration and performance`, lines 21–25):** calibration bands are defined in `CALIBRATION_BANDS`, evaluated against observed values, and "fail-closed deviation waivers are scoped and expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`." `lat.md/validity-evidence.md#Baselines` and `#Coverage and methodology` say evidence is pinned and a publish decision cites concrete artifacts. `lat.md/lat.md` indexes `[[validity]]` as the measurement contract.

**What works:**

- The bands are real and published: `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` (line 309) plus `LATE_CALIBRATION_BANDS` (`calibration.ts:732`) yield **88** bands; the `--seed 1` calibration report lists them across all 18 domains (`evidence/calibration-report.txt`, `acceptance` block).
- Each band carries `id`, `sourceId`, `unit`, `min`, `max`, `tolerancePct`, `testId`, `confidence`, `basis` (`calibration.ts#CalibrationBand`, lines 243–256).
- The deviation rules are documented in `lat.md/validity.md:25` and encoded in `CalibrationDeviationReview` (`calibration.ts:1352–1369`): `bandId`, `sourceId`, `sourceVersion`, `observedMin`, `observedMax`, `expiresOn`, `decision`.
- The four shipped reviews are real data (`calibration.ts#CALIBRATION_DEVIATION_REVIEWS`, lines 1372–1428), all with `sourceVersion: 'packet-v1'` and `expiresOn: '2027-12-31'`.

**What is broken / missing for an AI agent:**

- **No tool or observation surface exposes any of this.** `--seed 1` dispatcher probe (`evidence/dispatcher-probe-seed1.json`): `createRun({seed:'1'}) → createSession → invokeTool('get_observation')` succeeds, but of **403 registered tools** none match `calibrat|deviation|waiver|validity|band|review` except unrelated `get_corn_mrtn_n_rate_band`, `calibrate_equipment`, `get_forecast_calibration`, `record_construction_review`, `husbandry_task`. `buildObservation` returns 33 keys and **zero** calibration/validity keys. The only matches for "calibration" in `tools/` are equipment and forecast-calibration tools (`src/farmbench/tools/registry/machinery-logistics.ts`, `info-economy.ts#get_forecast_calibration`).
- The agent therefore cannot see which bands exist, what their ranges are, what a scoped review requires, or whether a waiver is currently attached. Orientation is documentation-only, not a live capability.
- Provenance for `sourceVersion` is absent: `sourceVersion` appears **only** in `calibration.ts` (lines 1361, 1376, 1389, 1402, 1417); no `SourceRecord.edition` (`src/farmbench/catalog/source-register.ts:17`) is populated for the four review source ids (`soil-denitrification-wfps-threshold` at `source-register.ts:160`, `corn-gdd-to-maturity-c-days` at `:236`). There is no authoritative value to compare a review's `sourceVersion` against.

**Fix:**

1. Add read-only tools (`get_calibration_bands`, `get_deviation_reviews`) to `src/farmbench/tools/registry/observe.ts#observeToolEntries` that project `CALIBRATION_BANDS` and `CALIBRATION_DEVIATION_REVIEWS` with `bandId`, range, `sourceVersion`, `expiresOn` and `decision`.
2. Add a compact `calibration` view to `src/farmbench/engine/observe.ts#buildObservation` so the agent sees out-of-band bands and active waivers in each round.
3. Populate `edition` on the four source records in `src/farmbench/catalog/source-register.ts` so `sourceVersion` has a binding target.
