# Stage 2 — Nightly aging

The persona assumes nightly storage loss is a live mutation that regrades the sellable lot. That part is true and directly contradicts the suspected dead-helper seam: `advanceStoredCropQuality` is called on every Night phase from the agronomy tick and writes real state. The twist is that the helper only touches lots carrying a `storageQuality` record, which ordinary grain does not get at harvest — so grain aging happens through a second nightly system in the markets slot.

## What works

- `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:410-456`) is a real mutation, not an advisory: for each lot with `storageQuality.storability`, `storedYearIndex` and `storedDay`, it computes elapsed storage days, a monthly loss rate clamped to 0.01–0.12 (`:429-433`), a target cumulative loss (`:434`), and writes back `quantity` and `valueCents` scaled by `keep`, the regraded `grade`, and `storageQuality.storageLossPct` (`:437-452`). Lots reduced to zero quantity are filtered out (`:455`).
- The nightly call is wired: `agronomy.ts:1372-1375` selects `advanceStoredCropQuality(state.inventory, context.completedClock)` when `completedClock.phase === 'night'`; the result becomes `withInventory` at `agronomy.ts:1420-1421` and flows into the returned `FarmState`. `createAgronomySystem` is a registered tick system (`systems.ts`, `tick.ts:18-35`); [[lat.md/simulation#Tick ordering]].
- A second, independent nightly shrink path runs in the markets slot: `market-system.ts:205-295` applies `openAirExposureLossBu`/`binSpoilageLossBu`/`siloHeatingLossBu` to every `bu` lot that is stored or has a moisture reading, reprices `valueCents` at the per-unit rate (`:281-284`), regrades via `grainGradeAfterAging` (`:285-295`), and posts a balanced "Inventory storage shrink" ledger entry (`:307-314`). This is where grain actually ages.
- Both losses reach NAV: `scoring.ts:330-332` sums `lot.valueCents` into the inventory NAV bucket, so nightly shrink lowers terminal NAV ([[lat.md/scoring#NAV and outcomes]] is cross-cutting in the folder README).

## What is broken or missing for an AI agent

- **The documented helper skips ordinary grain.** `advanceStoredCropQuality` early-returns any lot lacking `storageQuality` (`crop-quality.ts:417-425`). Harvest attaches `storageQuality` only when `harvestQualityOverlay` returns a `quality` — potato, sugar-beet, alfalfa (`crop-quality.ts:321-399`) — written at `crop-completion.ts:1156-1159`. Corn/soybean/wheat/barley lots are built with `valueCentsPerUnit` and `grade` but no `storageQuality` (`crop-completion.ts:1077-1104`), so the storability mutation never touches them. The `lat.md/crops#Crop quality and rotation memory` line "advanceStoredCropQuality ages stored quality" therefore does not describe grain.
- **Two parallel aging systems disagree.** The documented path uses `grainGradeAfterStorageDays` with 60/120/240-day thresholds (`crop-quality.ts:817-826`); the live grain path uses `grainGradeAfterAging` with a `US No.1→2→3→feed` ladder and `floor(cumulative*10 + nightly*1000)` steps (`markets.ts:528-559`). The agent sees one `grade` field mutated by whichever system owns the lot, with no provenance about which curve applied.
- **No nightly grade-change notice from the storability path.** `advanceStoredCropQuality` emits no notice or telemetry; only the silo-heating branch of the market shrink posts a notice (`market-system.ts:247-263`). A downgrade is observable only by diffing `get_inventory` across days.

## How to fix

- Decide one canonical grain-aging curve. Either attach a `storageQuality` record to every `bu` harvest lot (storability from the grain-handling catalog, `storedDay`/`storedYearIndex` at harvest) so `advanceStoredCropQuality` governs grain, or document `grainGradeAfterAging` as the grain path and route specialty lots through it too. Delete or clearly deprecate the unused branch.
- Emit a `GRADE_DOWNGRADED` notice with `lotId`, `oldGrade`, `newGrade`, `storageDays`, `storageLossPct` from whichever nightly path changes the grade, and surface it in `buildObservation` alerts.
- Add a seed-1 regression test asserting that a corn lot stored 30 nights has a deterministic, non-crashing grade and reduced `valueCents`, and that the same lot is regraded by only one system.

## Evidence

Source-verified: `crop-quality.ts:410-456,417-425,429-452,321-399,817-826`; `agronomy.ts:1372-1375,1420-1421`; `market-system.ts:205-295,307-314`; `crop-completion.ts:1077-1104,1156-1159`; `markets.ts:528-559`; `drying.ts:163-198`; `scoring.ts:330-332`; `tick.ts:18-35`. Probe: pre-harvest inventory has no graded grain lot to age, so no runtime aging delta captured; see folder README.
