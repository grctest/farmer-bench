# Findings and fixes - manure storage weather

Ranked. Source-verified unless labelled otherwise. Nothing reproduced at runtime.

## F-59-01 - Compost winter/setback gates are soft and run after the amendment is charged

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:976-1111` (`applyFinishedCompost`), especially `:991-992` (applySoilAmendment first) and `:1028-1055` (efficacy cut + violation).
- **Why:** a winter-prohibited or setback-breaching compost application still succeeds, consumes the windrow, applies and charges the amendment, and only halves efficacy while recording a violation. The variance is correctly state-derived, but there is no blocking gate.
- **Exact fix:** compute the setback and winter assessments before `applySoilAmendment`; if prohibited/breaching and no state variance exists, return `{ ok:false, code:'PRECONDITION_FAILED' }` with reasons. If the "free will with fines" policy is intended, require an explicit caller opt-in and document it.
- **Positive regression:** a winter application without a variance leaves the windrow and soil unchanged and returns a coded refusal; with a recorded variance it applies at full efficacy.
- **Negative regression:** a summer application with no breach still applies and settles the same nutrients.
- **Re-verified:** `applySoilAmendment` is still called first (`src/farmbench/engine/manure-storage.ts:991`), then setback (`:998-1034`) and winter (`:1036-1055`) only halve efficacy and record violations. Confirmed (Medium).

## F-59-02 - Turn labour is accrued but not paid until the windrow cures

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:927-973` (`turnCompost`), `:652-667` (cure charge).
- **Why:** each turn adds 1.5 owner hours to `labourHours` but returns `costCents: 0`; the cash is posted only at cure (turn hours + 2 cure hours). A windrow never cured, or a season that ends first, never pays the turn labour. The docs say turn labour is booked.
- **Exact fix:** post the turn labour cost in `turnCompost` (or in the same Night pass) and keep only `COMPOST_CURE_LABOUR_HOURS` at cure.
- **Positive regression:** turning posts a labour ledger line immediately and the cure posts only the cure hours.
- **Negative regression:** a cured windrow's total labour cost is unchanged.
- **Re-verified:** `turnCompost` still returns `costCents: 0` while accumulating `labourHours` (`src/farmbench/engine/manure-storage.ts:927-972`); the cure path charges accumulated turn hours plus cure hours once, guarded by `curedOnYearIndex` (`:652-667`). Confirmed (Medium).

## F-59-03 - Status publishes alerts as ids only and hides condition/mass ledger

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/manure-storage.ts:137-170`.
- **Why:** the agent gets `alerts: string[]` without severity/message/enabling tool, and cannot see facility `conditionPct`, overflow marks or the mass ledger.
- **Exact fix:** return full alert objects and add `conditionPct`, `overflowMarked`, `massLedger`.
- **Positive regression:** a near-capacity facility shows a high-severity alert with its enabling tool.
- **Negative regression:** existing scalar fields are unchanged.
- **Re-verified:** `src/farmbench/tools/registry/manure-storage.ts:124-172` still returns `alerts` as ids only (`:170`) and omits facility `conditionPct`, overflow marks and the mass ledger, although it now publishes capacity/level/fill/freeboard/`daysToFull` and the MMP cadence. Confirmed (Low).

## F-59-04 - Compost frozen/snow gate uses regional weather, not the field profile

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:1037,1046`; `src/farmbench/engine/weather.ts:901-913`.
- **Why:** `dailyWeather` ignores the field's microclimate, while `fieldWeather`/`fieldWeatherProfileForField` exist and are used elsewhere; a frost-pocket field can be judged warmer/drier than it is.
- **Exact fix:** resolve the field profile and use `weatherForField` for the snow/frozen inputs.
- **Positive regression:** two fields with different profiles can get different winter verdicts on the same day.
- **Negative regression:** a neutral-profile field matches the regional series.
- **Re-verified:** the compost gate still calls `dailyWeather(seed, clock.day)` (`src/farmbench/engine/manure-storage.ts:1037`), while `fieldWeatherProfileForField` (`src/farmbench/engine/weather.ts:902-913`) and `weatherForField` (`:939`) exist and are unused there. Confirmed (Low).

## F-59-05 - `daysToFull` assumes equal headroom across facilities

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:702-717`.
- **Why:** the Night fill is proportional to each facility's headroom (`:579-588`), but the projection divides total fill by facility count, so a nearly empty facility and a full one get the same projection.
- **Exact fix:** project per facility using `fillKg * headroom / totalHeadroom`.
- **Positive regression:** a full facility reports 0 days while an empty one reports more.
- **Negative regression:** single-facility farms are unchanged.
- **Re-verified / corrected:** `daysToFull` still divides the pooled daily fill by facility count instead of using each facility's headroom share (`src/farmbench/engine/manure-storage.ts:703-717`), while the Night fill is headroom-proportional (`:579-588`). The original example is imprecise: two facilities do not get the same projection because each divides its own `capacityKg - levelKg` by the same daily figure. The real error is that a nearly full facility's fill rate is overstated (equal-split daily instead of its small headroom share) and an empty facility's is understated. Confirmed (Low), wording corrected.

## F-59-06 - Unrecognized herd species fall back to the beef-cow manure baseline

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:299-314`.
- **Why:** only layer/broiler/sheep/swine/dog are mapped; goats, horses and others silently use beef, so status generation differs from the herd tick's catalog figure.
- **Exact fix:** map each catalog species to its calibrated baseline and flag any remaining fallback as provisional.
- **Positive regression:** a goat herd's status generation matches its catalog per-head rate.
- **Negative regression:** beef herds are unchanged.
- **Re-verified:** `calibratedSpecies` (`src/farmbench/engine/manure-storage.ts:306-314`) still maps only layer, broiler, sheep, swine and guardian dog; everything else becomes `beef_cow_calf`. A `goat` species is recognized elsewhere (`src/farmbench/engine/species-husbandry.ts:267`), so the fallback is reachable. Confirmed (Low).

## F-59-07 - Overflow fines post unconditionally and only once per episode

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:589-622`; `pay` (`:251-297`).
- **Why:** the fine posts even when cash is short (cash can go negative), unlike most other engine charges; and the mark suppresses further fines until the level drops below 90% capacity, so a long overflow is fined once.
- **Exact fix:** decide the policy: if fines are unavoidable, document the overdraft and add a notice; if not, defer to accounts payable. Decide whether a per-day fine is intended and encode it.
- **Positive regression:** the policy is visible in the result/notice and matches the ledger.
- **Negative regression:** a single overflow event still charges its published fine.
- **Re-verified:** the overflow fine is posted through the local `pay` with no cash check (`src/farmbench/engine/manure-storage.ts:589-598`; `pay` at `:251-297`), and the mark is cleared only at `<= 90%` capacity (`:617-622` with `MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1` at `:1119`). Confirmed (Low).

## F-59-08 - Export needs both the herd pool and storage, and the price basis is undisclosed

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:762-767,780`; `src/farmbench/tools/registry/manure-storage.ts:179-195`.
- **Why:** `kg` must be covered by both the facility level and `herdManureKg`; if the two views diverge a full facility can refuse. The next haul's price (catalog vs provisional 1.2) is not in status.
- **Exact fix:** use storage level as the single mass authority (or assert equality), and publish the resolved price/source.
- **Positive regression:** a haul is accepted whenever the facility holds the mass, and status shows the price.
- **Negative regression:** the settled-lot single-credit behaviour is unchanged.
- **Re-verified:** the export bound is still `kg > facility.levelKg || kg > herdManureKg` (`src/farmbench/engine/manure-storage.ts:762-767`); the catalog/provisional price is resolved in the registry (`src/farmbench/tools/registry/manure-storage.ts:179-195`) and returned only in the haul result, not in status. Confirmed (Low).

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| F-59-01 soft compost gates after charge | Confirmed | `manure-storage.ts:991,998-1055` |
| F-59-02 turn labour accrued, not paid | Confirmed | `manure-storage.ts:927-972,652-667` |
| F-59-03 status alerts ids only / hidden ledger | Confirmed | `registry/manure-storage.ts:124-172` |
| F-59-04 regional weather in compost gate | Confirmed | `manure-storage.ts:1037`; `weather.ts:902-913,939` |
| F-59-05 `daysToFull` equal-split projection | Corrected (wording; Low kept) | `manure-storage.ts:579-588,703-717` |
| F-59-06 species fallback to beef | Confirmed | `manure-storage.ts:306-314`; `species-husbandry.ts:267` |
| F-59-07 unconditional / once-per-episode overflow fine | Confirmed | `manure-storage.ts:251-297,589-622,1119` |
| F-59-08 export needs pool and storage; price undisclosed | Confirmed | `manure-storage.ts:762-767`; `registry/manure-storage.ts:179-195` |

Counts: confirmed 7, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 0. All source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-59-01 soft compost gates after charge | Medium | BY-DESIGN lat.md/environmental-systems.md:21 | "Free will with fines": a setback breach stays committable, cuts efficacy and records a violation; the winter ban likewise cuts efficacy (`lat.md/tests/unit-engine.md:2551`). |
| F-59-02 turn labour accrued, not paid | Medium | DUPLICATE prompt_results/entity-readiness/manure/compost-windrow/findings-and-fixes.md#CW-05 | Same accumulate-turn-hours, post-once-at-cure root (`manure-storage.ts:652-667,927-972`). |
| F-59-03 status alerts ids only / hidden ledger | Low | OPEN | `registry/manure-storage.ts:124-172`; no canonical finding found. |
| F-59-04 regional weather in compost gate | Low | OPEN | `manure-storage.ts:1037` still calls `dailyWeather`; `fieldWeatherProfileForField`/`weatherForField` exist at `weather.ts:902-913,939`. |
| F-59-05 daysToFull equal-split projection | Low | OPEN | `manure-storage.ts:703-717` divides pooled fill by facility count while Night fill is headroom-proportional (`:579-588`). |
| F-59-06 species fallback to beef | Low | OPEN | `manure-storage.ts:306-314` maps only layer/broiler/sheep/swine/dog; goat is a known species at `species-husbandry.ts:267`. |
| F-59-07 overflow fine unconditional / once per episode | Low | DUPLICATE prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/findings-and-fixes.md#F2 | Same once-per-episode mark at `manure-storage.ts:589-622`; F2 owns recurrence, the negative-cash branch is a policy residual. |
| F-59-08 export needs pool and storage; price undisclosed | Low | DUPLICATE prompt_results/entity-readiness/manure/pit/findings-and-fixes.md#NEW-01 | Same herd-pool bound on haul at `manure-storage.ts:762-767`; NEW-01 owns the single mass authority, price-source disclosure is a residual. |
<!-- closure-pass:end -->
