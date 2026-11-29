# Audit: Corn → soybean rotation seam (`corn → soybean seam`) — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — field history, bounded sequence and two-way nutrient hand-off are wired, but the documented continuous-corn penalty has no production caller at harvest, rotation acceptance gives only penalty relief, and the once-per-crop-year history helper is unused. Economic result: **Not verifiable** — no fixed-seed probe; no profitability claim is made.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-corn-soybean-seam`, ruleset `standard`, opening scenario `standard`, horizon 365 days (repeated crop years). `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation; prior folder text is `committed-artifact` evidence (2026-11-28) only.

## Entity facts (source-verified)

- `withFieldHistory` keeps the most recent four seasons; `cropHistorySequence` and `yearsSinceHistoryCrop` read them across year boundaries (field-history.ts:17-29,65-89).
- `continuousCornYieldFactor` publishes 5/10/15% penalties (yield.ts:326-340) but is applied only through `harvestedYield`'s optional `rotation` argument (:75-86), which the single production caller omits (crop-completion-harvest.ts:539-543).
- `rotationAcceptance`/`plantingRotationQuality` return `penaltyFactor ≤ 1` (field-history.ts:107-157,567-583); `refinedRotationQualityFactor` gives +2% after a legume predecessor (crop-quality.ts:606-611).
- Harvest debits corn N/P/K through `settleCropNutrientsAtHarvest` (crop-completion-harvest.ts:544); soybean banks its catalog N credit into field soil (:551-565), damped by `cropNitrogenFixationFraction` (nutrient-demand.ts:522+).

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | History write | Fully functional | stage-01-history-write.md |
| 2 | Continuous-corn penalty | Not functional | stage-02-continuous-corn-penalty.md |
| 3 | Rotation acceptance | Partially functional | stage-03-rotation-acceptance.md |
| 4 | Nutrient hand-off | Fully functional | stage-04-nutrient-hand-off.md |
| 5 | Repeatability | Partially functional | stage-05-repeatability.md |

## Current findings (3)

- **CS-01 (High)** — continuous-corn 5/10/15% penalty never reaches harvested yield in the live path.
- **CS-02 (Medium)** — rotation acceptance provides only penalty relief, not an absolute legume establishment bonus.
- **CS-03 (Medium)** — `withFieldHistoryOncePerCropYear` has no external caller.

## Now-fixed items (not counted)

- History write, bounded sequence and years-since functions are live and read persisted field state (source-verified).
- Nutrient hand-off is live in both directions without a minted credit (source-verified).
- Final-planting deadlines share one canonical authority (source-verified).

See `findings-and-fixes.md` and `verification.md`.
