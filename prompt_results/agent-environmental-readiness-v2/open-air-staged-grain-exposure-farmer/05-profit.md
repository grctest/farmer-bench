# Stage 5 — Profit

Question: does a fixed-seed rain night show a real bushel loss versus a covered and promptly binned
counterfactual?

Docs first: `lat.md/weather.md#Daily weather` (seeded rain/RH/temperature),
`lat.md/finance.md#Night settlement`, `lat.md/validity-evidence.md#Counterfactual lens harness`
(priced fixed-seed lens seams), `README.md#Scoring` (NAV is the single score).

Verdict: **PARTIAL** — the bushel/NAV loss is real and large enough to matter relative to bin
paths, but there is no measured paired lens, no "covered" arm, and rain is not special.

## What works (source-verified)

- Staged loss is a real quantity/value/grade/NAV cut: `src/farmbench/engine/drying.ts#grainNightShrinkLossBase`
  staged branch (lines 683–695) plus `src/farmbench/engine/market-system.ts` lines 683–716 and
  `src/farmbench/engine/scoring.ts` inventory sum (lines 771–779). A 100,000 bu uncovered staged
  dry lot loses **210 bu/night (0.21%)** before the optional 1.25 `storage_sensitive` multiplier —
  this corrects the prior report's "≈0.29%" arithmetic.
- The promptly binned counterfactual is genuinely cheaper:
  - unprepped dry bin: `grainQualityDecayBu(qty, 1, 0.001, 1.0)` = **0.10%/night**
    (`drying.ts` lines 696–707; `storage-logistics.ts#grainQualityDecayBu` lines 992–1015);
  - prepped bin (0.6): `binSpoilageLossBu(qty, 1, 0.001, 0.6)` = **0.06%/night**;
  - baited bin (0.45): `binSpoilageLossBu(qty, 1, 0.001, 0.45)` = **0.045%/night**
    (`drying.ts` lines 708–717; `storage-logistics.ts#binSpoilageLossBu` lines 1245–1262).
  So staging costs 2.1× an unprepped bin and 3.5–4.7× a prepped/baited bin — a real, navigable
  profit difference. `store_grain` and `manage_storage action=prep_bin/bait` make the binned arm
  reachable through the public tool surface.
- A damp staged lot is much worse (wet branch wins: ≈2.38%/night at 24 h), so prompt binning/drying
  has a strong payoff; `dry_batch` and aeration are real priced remedies (F2/F3 in prior stages).
- Sales price the reduced lot once through the shared outlet path (`effectiveGradeForLot`,
  `settledLotPriceCents`), so the loss reaches cash without a second charge.

## What is broken or missing for an AI agent

1. **No paired staged-vs-binned lens.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
   (lines 1613–1624) contains no `grain_staged` / `grain_binned` id. The nearest grain lots are
   proxies: `ambient-humidity-aeration-farmer` (lines 1114–1120, a `lotLens` with hand-picked
   values), `13-grain-grade-haircut-farmer`, `14-moisture-shrink-drying-farmer` (lines 1190–1203),
   and `17-stored-quality-aging-farmer`. None exercises `grainNightShrinkLoss` or a night tick. The
   counterfactual is asserted from source arithmetic, not measured. (F5)
2. **No "covered" arm can be expressed.** Because F1 leaves no cover state, the prompt's covered
   counterfactual is unrepresentable; a lens today can only compare staged vs binned.
3. **Rain night is not special.** The staged rate is the literal `0.001/day`; `dailyWeather`
   precipitation/RH/temperature never reach it. On the fixed seed, a rainy staged night and a dry
   staged night produce byte-identical shrink. (F3)
4. **No staged-hours dimension.** A one-phase staging and a full-night staging both pay one full
   day, so a "promptly binned" comparison at intra-day resolution is not measurable. (F3)

## Exact fixes

- Add `grain_staged` and `grain_binned` lenses to
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`, built from a
  harvested opening corn lot (moisture at/under safe ceiling so the staged branch is exercised),
  one Night tick on a fixed seed, and a `nav` metric via `computeNav`. Assert
  `nav(staged) < nav(binned)` with the delta equal to the posted `losses` amount.
- Once F1 adds cover state, add a third `grain_covered` arm with the cover tool call as the careful
  step; once F3 is fixed, add a rain-night vs dry-night arm keyed on `dailyWeather(seed, day)`
  precipitation.
- Regenerate the committed counterfactual reference artifact after adding lenses (the harness
  samples `COUNTERFACTUAL_LENSES` in `src/farmbench/validity/reference-sample.ts`), and keep the
  lens ids out of the 120-published-lens family if the reference artifact must stay comparable.

Evidence: source-verified + committed-artifact (registry). No runtime dispatcher probe was run, so
no measured fixed-seed rain-night NAV delta is claimed here.
