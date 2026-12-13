# Postharvest DON mycotoxin sample-grade farmer - verification

## Evidence basis

Static source audit of current `src/farmbench` plus the non-test `lat.md` design docs and the root `README.md`. No app run, no dispatcher probe, no live model provider, no full test suite. Runtime statements are marked "runtime not re-probed".

Fixed setup that would apply to a runtime probe: `--seed 1`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Read

- Prompt: `prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`.
- Docs: all non-test `lat.md` doc files (plans, deferred, tests and cache excluded) plus `README.md`; the sections that document this lens are `lat.md/precision-agronomy.md:57` (DON composition authority), `lat.md/crop-operations.md:31` (aeration and warm wet storage), and the marketing/weather sections named by the prompt.
- Source: `src/farmbench/engine/drying.ts`, `crop-quality.ts`, `elevator.ts`, `market-sale-paths.ts`, `markets.ts`, `market-system.ts`, `scoring.ts`, `harvest.ts`, `crop-haul.ts`, `food-safety.ts`, `storage-logistics.ts`, `bin-entry.ts`, `grade-discounts.ts`, `timing-curves.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `observe.ts`, `observe-views.ts`, `observe-views-slices.ts`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `community.ts`, `observability.ts`; `src/farmbench/catalog/data/grain-handling.json`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`.
- Prior run in the target folder was read and every finding re-checked against current source; the equilibrium item was dropped as resolved, the rest were re-confirmed with updated lines.

## Queries used (grep patterns, scoped to src/farmbench or lat.md)

- `mycotoxinRiskIndex|SAMPLE_GRADE_MYCOTOXIN_THRESHOLD|MALTING_DON_REJECT_RISK_PCT|donAdjustedMycotoxinRisk`
- `effectiveGradeForLot|settlementGradeCapForLot|ownMycotoxinRiskIndexForCoStorage|coStoredMycotoxinRisk`
- `donRiskPct|fusarium|fusariumRejected`
- `grainTemperatureC|binTemperatureC|lotBinTemperatureC|PROVISIONAL_WARM_GRAIN_TEMP_C`
- `wetHoldingHours|advanceWetHoldingClocks|aerationEquilibriumTargetPct`
- `mycotoxinDockageCents|buildSettlementTicket|computeNav|collectRawSums`
- `mycotoxin|counterfactual` (lat.md and runner)

## Verified

- `mycotoxinRiskIndex` is the bounded moisture x warmth x hours curve composed with `donAdjustedMycotoxinRisk` as a floor (`src/farmbench/engine/drying.ts:1331-1374`; `src/farmbench/engine/crop-quality.ts:1877-1892`).
- `effectiveGradeForLot` caps to `sample` at index >= 50 and is used by direct sale, elevator settlement, Night limit fills and coop delivery (`src/farmbench/engine/drying.ts:1383-1474`; `src/farmbench/tools/registry/market-channels.ts:170-195`, `logistics.ts:1738-1760`; `src/farmbench/engine/market-system.ts:1741`; `src/farmbench/tools/registry/community.ts:663`).
- `sell_spot` uses a parallel `settlementGradeCapForLot` with the same threshold but without co-storage contagion (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:620-626`; `src/farmbench/engine/crop-quality.ts:2641-2678`).
- The sales slice and `elevatorDockagePreview` call the curve at a literal 20 C with no profile (`src/farmbench/engine/observe-views.ts:888-896`; `src/farmbench/engine/observe-views-slices.ts:316-321`).
- `grainTemperatureC` is written only by aeration and bin entry; `lotBinTemperatureC` falls back to 20 C while the storage readout and Night pass use 25 C (`src/farmbench/engine/storage-logistics.ts:93-113`; `src/farmbench/engine/bin-entry.ts:208-240`; `src/farmbench/engine/food-safety.ts:278-281`; `src/farmbench/tools/registry/observability.ts:234`, `286`; `src/farmbench/engine/market-system.ts:573`, `670`).
- `wetHoldingHours` advances each Night phase window (`src/farmbench/engine/storage-logistics.ts:807-864`; `src/farmbench/engine/market-system.ts:531`).
- `donRiskPct` is stamped for barley on the whole-field path and for wheat/barley on the zoned path, then persisted on the lot (`src/farmbench/engine/crop-completion-harvest.ts:974-980`, `1326`; `src/farmbench/engine/crop-zone-commit.ts:472-533`, `1092-1094`; `src/farmbench/engine/harvest.ts:936`).
- Aeration equilibrium now reaches the index context (`src/farmbench/engine/drying.ts:1274-1298`, `1348-1356`) - the prior audit's finding is resolved.
- The grade discount posts once in `settledLotPriceCents`, the ticket `mycotoxin_dockage` line has no caller, and NAV sums book value (`src/farmbench/engine/market-sale-paths.ts:398-406`, `561-577`; `src/farmbench/engine/elevator.ts:895`, `958`; `src/farmbench/engine/scoring.ts:800-810`).

## Not verified

- No 365-day run, no cool-vs-warm bin counterfactual, no measured dockage or profit.
- Real-world calibration of `MYCOTOXIN_RISK_COEFFICIENT`, the 50 threshold or the co-storage contagion share (the source marks several of these provisional/estimate).
- Whether any downstream consumer relies on the 20 C vs 25 C split intentionally.

## Evidence summary

The composition and the sample-grade gate are real and shared at the grain outlets, so the advisory-only concern is resolved. The remaining defects are the profile-free 20 C readout beside the profile-aware grade, the absent harvest temperature and inconsistent provisional values, the fail-open moisture case, whole-field/zoned DON asymmetry, divergent sample authorities, plus low-severity ticket/NAV/readout gaps. Verdict: Partial.
