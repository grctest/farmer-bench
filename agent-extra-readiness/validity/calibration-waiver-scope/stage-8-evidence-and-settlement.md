# Stage 8 — Evidence and settlement

**Contract (`lat.md/validity-evidence.md`):** evidence is "collected and pinned, not asserted in prose: a publish decision cites concrete artifacts"; `lat.md/design-decisions.md#Evidence over claims` and `#Hash order` require executable checks and fixed ordering. `lat.md/tools.md#Dispatcher sessions` requires real state mutation and settlement, not notices.

**`--seed 1` season probe (`evidence/season-scripted-seed1.json`, `bun run farmbench run --driver scripted_farm_year --seed 1`):**

- `seed: "1"`, `completedYears: 1`, `ticks: 1460` (365 days × 4 phases), `finalHash: d10cbf01e0…48e48`.
- Real settlement occurred: `harvestedCropLots: 1`, `harvestedCropQuantity: 1267`, `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439926`, `livestockSalesRevenueCents: 496332`, `feedOrdersPlaced: 3`, `feedCostsCents: 93786`, `rentCostsCents: 900000`, `collectedEggLots: 364`, `navCents: 18909506`.
- `bun run farmbench smoke --seed 1` completes 4 phase transitions (`evidence/smoke-seed1.json`).

**What works:** the 365-day season is a real, deterministic, settled run through public tools; the calibration report produces a real V8 evidence artifact via `runCalibrationReport --evidence-out` (`scripts/calibration-report.ts:1172–1186`), which `validity-gates.ts` can consume.

**What is broken / missing:**

- **No settlement of waiver scope.** No calibration band, review or acceptance result is written into farm state by the season. `buildObservation` has no calibration keys, no tool attaches a review, and the four reviews are module constants in `calibration.ts:1372–1428`. The waiver is a report-time governance overlay only — exactly the "advisory" seam the lens suspects.
- **Doc-named evidence helper has no caller.** `lat.md/validity.md#Calibration and performance` names `src/farmbench/validity/calibration.ts#calibrateCatalogRevenue` as supplying evidence. Its live-caller chain is empty: the only reference outside its own definition is `scripts/unused-exports-baseline.json:228`, the accepted-unused-exports ratchet (`scripts/check-unused-exports.ts:73–78`). `bandSource` (`calibration.ts:1529`, baseline line 227) and `summarizeCalibration` (baseline line 229) are likewise published but uncalled.
- **V8 evidence is optional.** `scripts/validity-gates.ts:237–246` only parses calibration evidence when `--calibration-evidence` is supplied; `package.json` `check` and `scripts/release-check.ts#REQUIRED_SCRIPTS` (18–29) do not run `calibration:report`. A publication decision can therefore be made with no calibration waiver check at all.

**Fix:** have `scripts/calibration-report.ts#buildCalibrationRelease` call `calibrateCatalogRevenue` and include `bandSource` provenance in the artifact; emit the V8 evidence artifact as a mandatory step of `check`/`release-check`; add a tool that lets an agent submit a scoped review and observe the resulting band disposition, with the decision recorded in the run archive rather than living only in a static source constant.
