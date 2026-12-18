# Gate 3 — Progressive and bounded (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Partial.** `perennialBlockFactor` composes age, unpruned, overload, frost, disease and biennial terms inside an explicit 0.6–1.2 clamp, but one required term (overload after a skipped thin) is unreachable, one published cap (0.25) cannot be reached, and an advisory record can change the biennial term.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `harvest_perennial_block` (settlement consumer), `prune_perennial_block`, `thin_perennial_fruit`, `record_block_yield`; read `get_field_status` (`perennialQualityFactor`) | source-verified |
| Registration / availability predicate | Phase `M/A/E` (reads `*`); no state predicate | source-verified: `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `registry/perennial-blocks.ts` invoke closures | source-verified |
| Engine mutation | `harvestBlock` reads `perennialBlockFactor` and records the score; `perennialQualityFactorForField` is a read-only wrapper | source-verified |
| Scheduler / Night caller | Factor is consumed only at harvest and in the field-status read; the agronomy call at `agronomy.ts:1845` is multiplied into `physicalQuality`, which is discarded for a pure block because `advanceFieldCrop`/`withStandTelemetry` return the field unchanged without a `cropStand` | source-verified: `agronomy.ts:1845,1996,2081`; `crop-completion.ts:1848`; `crop-zones.ts:1803` |
| Persisted state | `yieldHistory` (score per year, ≤ 4), `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, prune stamps | source-verified |
| Observation / alert | `perennialBlockView` publishes `cropLoadPct`, `targetCropLoadPct`, `standHealthPct`, `diseasePressurePct`; `get_perennial_status` publishes the raw block | source-verified |
| Recovery action | Thin to target, prune (clears frost), remove (disease exit) | source-verified |
| Buyer / disposal gate | Grade thresholds 0.85 / 0.7 → `US No. 1` / `US No. 2` / `sample`; `sample` refused at sale | source-verified |
| Ledger / NAV settlement | Harvest mints the lot at `quantityLb × 80 × gradeFactor`; the factor itself posts nothing | source-verified |
| Exact source symbols | `perennialBlockFactor`, `perennialQualityFactorForField`, `perennialBlockHealthFactor`, `recordBlockYield`, `boundedYieldHistory`, `MAX_BLOCK_YIELD_HISTORY`, `TRAINING_SYSTEM_FACTORS` | source-verified |
| Evidence class | source-verified | — |

## Term-by-term arithmetic (grape)

`age = max(1, yearIndex − establishedYearIndex + 1)`; base `0.25 + age / (3 × 1.5) = 0.25 + age/4.5`.

| Term | Exact rule | Worked value |
|---|---|---|
| Age | `0.25 + age/4.5` | age 1 → 0.472; age 3 → 0.917; age 6 → 1.583 before other terms |
| Unpruned | `× 0.85` when `lastPruneSeasonStartYear ≠ careSeasonStartYear(day)` | age 3 pruned 0.917 vs unpruned 0.779 |
| Overload | `× (1 − min(0.25, (load − 70) × 0.005))` | load 100 → ×0.85 (max reachable, because `thinFruit` validates load ≤ 100); the 0.25 cap needs load 120, impossible |
| Frost injury | `× (1 − min(0.5, injuryPct/100))` | injury 25 → ×0.75; injury ≥ 50 → ×0.5 (cap) |
| Disease | `× perennialBlockHealthFactor(1 − disease/100)` in 0.85–1 | disease 100 → ×0.85 |
| Biennial | `× (1 − 0.07)` only when ≥ 2 non-advisory, non-skipped entries and last > mean | [0.1, 0.9, 0.9, 0.9] → mean 0.7, last 0.9 → ×0.93 |
| Noise | `× (0.97 + uniform(seed,'agronomy.yield_noise',day,phase,0) × 0.03)` | 0.97–1.0 (one-sided) |
| Clamp | `round(max(0.6, min(1.2, factor)) × 1000)/1000` | age 1 unpruned 0.401 → 0.6 |

Note on frost: `winterInjuryStampedField` receives `frostKillMinC` from `settleFieldWeatherAndSoil`, which is a clamped frost floor (`[-5.5, -0.5] °C` per `weather.md`). Grape hardiness is −2 °C, so the largest deficit is 3.5 °C → `round(3.5 × 25) = 88` injury, not 100. The persistence code accepts any 0..100 stamp from a restored state.

## Gate-specific findings

1. **Overload is only reachable by paying for it.** `establishBlock` sets `cropLoadPct` to the profile target (70). No other writer exists except `thinFruit` (`perennial-blocks.ts:454,605`). Skipping the annual thin leaves load at 70, so the overload term never bites an omission; only an agent that pays 26,000¢/acre to set load above 70 can trigger it. The `perennial:thin:<fieldId>` alert ("needs fruit thinning") therefore does not correspond to a pending penalty.
2. **Advisory records can change the biennial term.** `recordBlockYield` appends any entry and trims with `.slice(-MAX_BLOCK_YIELD_HISTORY)` (lines 677–685). A fourth-slot history plus one advisory record evicts the oldest real record; the mean over the remaining non-advisory entries changes, which can add or remove the ×0.93 term. Counterexample: real [0.6, 0.9, 0.9, 0.9] gives last 0.9 > mean 0.825 (penalty); after an advisory 0.5 the real entries are [0.9, 0.9, 0.9], last 0.9 is not > 0.9 (no penalty). The reverse also holds: [1.0, 0.7, 0.7, 0.8] has no penalty, but an advisory 0.5 leaves [0.7, 0.7, 0.8] with last 0.8 > mean 0.733 (penalty appears). The tool description says advisory "never changes biennial bearing", so this is a contract violation. `boundedYieldHistory` already implements the correct trim (drop skipped first) but is used only by `backfillSkippedYears`.
3. **The biennial proxy penalises monotone improvement.** Any strictly improving history has last > mean, so ×0.93 applies every year without any alternation. This is a modelling weakness, not a crash.
4. **Bounded and integer.** Every lot quantity is `Math.max(1, Math.round(...))` whole pounds and the final factor is a 3-decimal float in [0.6, 1.2]; no unbounded accumulation exists.

Positive regression (specified): seed a grape block with 4 real records [0.6,0.9,0.9,0.9]; call `record_block_yield {yieldScore:0.5}`; assert `perennialBlockFactor` is unchanged and 4 real records remain. Negative: current code drops the 0.6 record and removes the ×0.93 term.
