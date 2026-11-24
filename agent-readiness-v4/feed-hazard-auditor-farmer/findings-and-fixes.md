# Findings and fixes — feed-hazard auditor farmer (v4)

Statuses re-derived against current source on 2026-11-24. v1/v2/v3 findings were consulted; every symbol was re-opened. Seed-1 probes are under `/tmp/opencode/v4-probe*.ts` and `v4-probe2.ts`. The 730-day notice count and 365-day screen-vs-hazard NAV comparison were not re-executed; those conclusions are source-verified plus the current published baseline, and are labelled as such.

## Ranked findings

### FH-1 — High — still-open (partial) — pre-feed visibility improved but incomplete

**Current evidence.** The observation context now carries per-lot `moisturePct`, `mycotoxinRiskIndex`, `wetHoldingHours` and `storageQuality`-derived fields (`src/farmbench/engine/observe-views.ts:290-370`, types at `src/farmbench/engine/observe.ts:305,539-543,671`). However `get_inventory` still returns a raw page of `state.inventory` via `optionalPage` (`src/farmbench/tools/registry/observe.ts:342-365`) with no computed hazard flag, and `HerdObservation` still carries only id/species/head/feedReserve/health/water/productUnits. No hazard alert appears in `observe-alerts.ts`.
**Exact fix.** Add `moisturePct`, `storageQuality`, `wetHoldingHours`, `mycotoxinRisk` and `feedHazardSuspect` to the `get_inventory` projection and `HerdObservation`, and publish a distinct hazard alert naming the screening action.

### FH-2 — High — FIXED (residual) — catalog-feed hazard trigger largely closed

**Current evidence.** The night lot loop (`src/farmbench/engine/livestock-tick.ts:895-923`) no longer relies solely on `feedHazard`'s four legacy strings: it computes `wetHolding` (hours > limit), `damp` (moisture > 18%), `spoilage` (storage loss > 0.1) and `copperMismatch` (sheep + `mineral-mix`), applies `feedHazardHealthFactor`, and posts a `FEED_HAZARD_LOT` notice guarded by `alreadyPosted`. The pure `feedHazard`/`feedHazardTrigger` (`src/farmbench/engine/livestock-depth.ts:82-127`) still knows only `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea` — seed-1 probe `feedHazard('cattle-grain',600)` → `Unknown ingredient` while `feedHazard('moldy grain',600)` → hazardous. A 730-day notice count was **not re-probed**.
**Fix applied.** Key the live downgrade off persisted lot state.
**Residual fix.** Add catalog-product hazard keys and a spoilage branch to the pure helper, and surface the notice through observation.

### FH-3 — High — still-open — health cut depends on a hidden caller flag

**Evidence.** `assessFeedHazard` applies the cut only when `input['moldRisk']` is `moldy`/`suspect` (`src/farmbench/tools/livestock/registry-livestock.ts:397-402`), applied via `feedLivestock` (`:420-445`). `moldRisk` is now present in exported schemas but absent from the narrower fallback schema; more importantly, the lot's own persisted spoilage is still not read at feed time.
**Exact fix.** Derive `moldRisk` from persisted lot spoilage/moisture rather than trusting a caller flag; gate feed acceptance on a per-lot hazard field.

### FH-4 — High — still-open (partial) — hazard economics still unpaid

**Evidence.** `hazardHealthPenalty`/`hazardMortality` are now applied (`livestock-tick.ts:910-911,1013,1035`) and feed value is discounted in the feed path (`registry-livestock.ts:451-461`), but scoring has no feed-safety/hazard bucket and no `get_profit_levers` hazard signal. The 365-day screen-vs-hazard NAV comparison was **not re-executed** in v4; the v3 perverse result is not re-confirmed numerically.
**Exact fix.** Make the value discount carry the avoided-loss debit, add a health/survival settlement effect, and add a feed-safety lever to `get_profit_levers`; re-run the A/B under the current baseline.

### FH-5 — High — still-open (partial) — condition/mortality still decoupled from health

**Evidence.** Hazard mortality is now included in the tick rate (`src/farmbench/engine/livestock-tick.ts:1035`) and deficiency/hazard health penalties are applied (`:1013`), but the mortality rate expression (`:1026-1042`) still has **no `healthPct` term**, and `conditionScore` is recomputed from weight each phase (`:933-939`), overwriting any persistent hazard/condition offset. Sub-1 expected deaths still floor to zero per tick (`src/farmbench/engine/livestock-reserves.ts:228-235`).
**Exact fix.** Add a health term to tick mortality, accumulate fractional expected deaths before integer loss, and keep a persistent hazard/health condition offset.

### FH-6 — High — still-open — no feed-lot quarantine

**Evidence.** No `manage_feed_safety`/hold/dispose/replace tool exists in the current tool list. `sample_lot` remains the IP-contract sampling tool (`src/farmbench/tools/registry/markets-specialty.ts:414-459`) that returns `UNKNOWN_PROGRAMME` without a specialty programme; the v3 probe left the lot unchanged. Refusal is not an auditable persisted action.
**Exact fix.** Add `manage_feed_safety` with `sample`/`hold`/`dispose`/`replace` on a persisted `lot.hazardAssay`/`lot.quarantined` seam; refuse held lots in feed and sale paths and publish held ids in observation.

### FH-7 — Medium — still-open (partial) — mycotoxin path still sale-side; citation drift

**Evidence.** `mycotoxinRiskIndex` now reaches the agent through `settle_elevator` output (`src/farmbench/tools/registry/logistics.ts:663-669,918-919`) and through the observation context (`observe-views.ts:337-370`), but never as a pre-feed warning; grain temperature remains hardcoded. `failedStorageSpoilageFactor` now has a live caller at `src/farmbench/engine/market-system.ts:283` (sale side), and still lives in `src/farmbench/engine/infrastructure-assets.ts:304`, not `storage-logistics.ts` as the prompt/doc claims.
**Exact fixes.** Persist and surface lot assays pre-feed, drive grain temperature from weather, and correct the lat.md symbol link.

### FH-8 — High — still-open (improved) — no profitability floor for screening

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -478835, profitable: false`; seeds 2/3 positive. The published floor is 1 cent (`scripts/check-reference-year.ts:13`). The v3 ~−$59k seasons are no longer current; a screen-vs-hazard re-run was not performed.
**Exact fix.** Calibrate fixed-cost/yield bands from external data so at least one fixed-seed strategy is profitable, then re-run the screening comparison.

### FH-9 — Medium — still-open — no storage inspection action

**Evidence.** `manage_storage` (`src/farmbench/tools/registry/storage.ts:230-239`) exposes `estimate`, `prep_bin`, `enter_bin`, `dry`, `dry_batch`, `move` but no `inspect`/`status` action; the agent cannot query a stored lot's hazard state directly.
**Exact fix.** Add `action:'inspect'` returning per-lot mycotoxin/heating/shrink risk using the existing observation assay helpers.

### FH-10 — Medium — still-open — reserve quality is a price proxy

**Evidence.** `reserveQualityReport` derives `feedQuality` from `feedQualityFromValue(valueCents/kg)` against `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` (`src/farmbench/engine/livestock-reserves.ts:58,61,311-312`); there is no moisture/toxin input or enforceable quality gate.
**Exact fix.** Add assay inputs that override the price proxy and an explicit `hazardSuspect` alert.

## v3 findings now closed by applied fixes

FH-2 (night hazard downgrade now reachable from persisted lot state) is verified fixed with a residual in the pure helper. FH-1, FH-4, FH-5 and FH-7 are materially improved (observation assays, hazard health/mortality effects, sale-side spoilage caller) but remain open. FH-3, FH-6, FH-8, FH-9 and FH-10 remain open; none regressed.
