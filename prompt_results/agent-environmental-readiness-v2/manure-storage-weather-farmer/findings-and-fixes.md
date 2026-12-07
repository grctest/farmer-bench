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

## F-59-02 - Turn labour is accrued but not paid until the windrow cures

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:927-973` (`turnCompost`), `:652-667` (cure charge).
- **Why:** each turn adds 1.5 owner hours to `labourHours` but returns `costCents: 0`; the cash is posted only at cure (turn hours + 2 cure hours). A windrow never cured, or a season that ends first, never pays the turn labour. The docs say turn labour is booked.
- **Exact fix:** post the turn labour cost in `turnCompost` (or in the same Night pass) and keep only `COMPOST_CURE_LABOUR_HOURS` at cure.
- **Positive regression:** turning posts a labour ledger line immediately and the cure posts only the cure hours.
- **Negative regression:** a cured windrow's total labour cost is unchanged.

## F-59-03 - Status publishes alerts as ids only and hides condition/mass ledger

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/manure-storage.ts:137-170`.
- **Why:** the agent gets `alerts: string[]` without severity/message/enabling tool, and cannot see facility `conditionPct`, overflow marks or the mass ledger.
- **Exact fix:** return full alert objects and add `conditionPct`, `overflowMarked`, `massLedger`.
- **Positive regression:** a near-capacity facility shows a high-severity alert with its enabling tool.
- **Negative regression:** existing scalar fields are unchanged.

## F-59-04 - Compost frozen/snow gate uses regional weather, not the field profile

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:1037,1046`; `src/farmbench/engine/weather.ts:901-913`.
- **Why:** `dailyWeather` ignores the field's microclimate, while `fieldWeather`/`fieldWeatherProfileForField` exist and are used elsewhere; a frost-pocket field can be judged warmer/drier than it is.
- **Exact fix:** resolve the field profile and use `weatherForField` for the snow/frozen inputs.
- **Positive regression:** two fields with different profiles can get different winter verdicts on the same day.
- **Negative regression:** a neutral-profile field matches the regional series.

## F-59-05 - `daysToFull` assumes equal headroom across facilities

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:702-717`.
- **Why:** the Night fill is proportional to each facility's headroom (`:579-588`), but the projection divides total fill by facility count, so a nearly empty facility and a full one get the same projection.
- **Exact fix:** project per facility using `fillKg * headroom / totalHeadroom`.
- **Positive regression:** a full facility reports 0 days while an empty one reports more.
- **Negative regression:** single-facility farms are unchanged.

## F-59-06 - Unrecognized herd species fall back to the beef-cow manure baseline

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:299-314`.
- **Why:** only layer/broiler/sheep/swine/dog are mapped; goats, horses and others silently use beef, so status generation differs from the herd tick's catalog figure.
- **Exact fix:** map each catalog species to its calibrated baseline and flag any remaining fallback as provisional.
- **Positive regression:** a goat herd's status generation matches its catalog per-head rate.
- **Negative regression:** beef herds are unchanged.

## F-59-07 - Overflow fines post unconditionally and only once per episode

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:589-622`; `pay` (`:251-297`).
- **Why:** the fine posts even when cash is short (cash can go negative), unlike most other engine charges; and the mark suppresses further fines until the level drops below 90% capacity, so a long overflow is fined once.
- **Exact fix:** decide the policy: if fines are unavoidable, document the overdraft and add a notice; if not, defer to accounts payable. Decide whether a per-day fine is intended and encode it.
- **Positive regression:** the policy is visible in the result/notice and matches the ledger.
- **Negative regression:** a single overflow event still charges its published fine.

## F-59-08 - Export needs both the herd pool and storage, and the price basis is undisclosed

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/manure-storage.ts:762-767,780`; `src/farmbench/tools/registry/manure-storage.ts:179-195`.
- **Why:** `kg` must be covered by both the facility level and `herdManureKg`; if the two views diverge a full facility can refuse. The next haul's price (catalog vs provisional 1.2) is not in status.
- **Exact fix:** use storage level as the single mass authority (or assert equality), and publish the resolved price/source.
- **Positive regression:** a haul is accepted whenever the facility holds the mass, and status shows the price.
- **Negative regression:** the settled-lot single-credit behaviour is unchanged.
