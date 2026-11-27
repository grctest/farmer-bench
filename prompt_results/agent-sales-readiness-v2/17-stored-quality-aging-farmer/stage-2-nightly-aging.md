# Stage 2 — Nightly aging

Check: Trace `advanceStoredCropQuality` and the `agronomy.ts` nightly call; does storage quality actually change each day?

## What works

`advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:1005-...`) mutates lots carrying a `storageQuality` record, writing `grade` and `storageLossPct` (`:1191-1228`). It is wired into the Night phase at `src/farmbench/engine/agronomy.ts:1597-1604`, so it is not a dead helper. [[lat.md/season-workflows#Planning]]

## What is broken or missing for an AI agent

A second Night grade writer runs in `src/farmbench/engine/market-system.ts:362-475` (`grainGradeAfterAging` at `:452-460`, `settlementGradeAfterStorage` at `:461-464`, then `ageStoredGrainGradesNight` at `:474`, defined `:101-139`). The two use complementary skip rules (`storability` defined vs undefined), but no single receipt records which writer changed a grade.

## How to fix

Add a `gradeWriter` stamp in `storageQuality` and publish nightly grade-change notices with the writer id.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
