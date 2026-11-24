# Findings and fixes — ration / FCR farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (RF-1..RF-9) was re-opened against current source; no v3 line number was trusted. One seed-1 probe (`/tmp/opencode/probe-v4-rf.ts`) confirmed schema exposure, the catalog-SKU hazard gap and zero opening reserves; growth/NAV counterfactuals are **source/artifact-verified, runtime not re-probed**. No probe result is invented.

Severity: **High** blocks a correct/profitable feed-efficiency year; **Medium** dead mechanic or missing decision info; **Low** naming/discoverability drift. Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## RF-1 — High — PARTIAL — published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold; `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no ration-specific band exists. **Fix:** none local; no ration-specific ROI counterfactual was re-probed — RF-2/5/8 still mean efficiency is not separately rewarded.

## RF-2 — High — still-open — ration completeness is still declarative

**Current evidence.** `src/farmbench/tools/livestock/registry-livestock.ts:342-375` builds `components` from the caller's `components` argument plus the single lot's product, scores it via `evaluateRation` (`:375`), but `:452-461` debits only `inventory[lotIndex]` by `quantityKg` and credits its value; the response reports `rationComplete`/`rationCompleteness` (`:531-532`) without a `consumedComponents` list of physical debits. A caller can still declare four components while consuming one lot. **Exact fix.** Debit a proportional `quantityKg` from every lot named in `components` with per-lot availability checks and return `consumedComponents`, or add a `mix_ration` tool akin to `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:365-503`) and require `feedLot` to reference the composed lot.

## RF-3 — High — FIXED — ration args now exposed to native callers

**Current evidence.** `src/farmbench/tools/input-schema-fallbacks.ts:179-214` (`V3_HANDLER_ARG_KEYS`) lists `components`, `rationId`, `phase`, `bunkCmPerHead`, `troughSpaces`, `flowLpm`, `moldRisk`, `transitionDays`, `grainLotId`, `grainKg`, `proteinLotId`, `mineralLotId`, `heatedWater`, and `COMMON_TOOL_ARG_KEYS` merges them into every fallback schema (`:268-269,393-399`). Probe via `exportToolSchemas()`: all twelve keys appear in `manage_livestock`, `manage_water` and `mix_tmr`. **Fix:** none; keep a schema regression asserting the keys survive regeneration.

## RF-4 — Medium — mostly FIXED — real lots can trigger hazard cuts and notices

**Fixed:** `src/farmbench/engine/livestock-tick.ts:879-925` now evaluates a wider `lotHazard` condition — `probe.hazardous || wetHolding || damp || spoilage || copperMismatch` (`:895-902`) — and applies `feedHazardHealthFactor` (`:905-911`) plus a named `feedHazardLotNotice` (`:915-925`) on hazardous active lots. So a catalog lot with spoilage/damp/wet-holding/copper mismatch is no longer silently ignored. **Open:** `feedHazard`'s ingredient table still recognizes only four legacy strings (`src/farmbench/engine/livestock-depth.ts:198-240`); probe `feedHazard('cattle-grain',100)` returned `{hazardous:false, note:'Unknown ingredient'}`, so the ingredient-name path remains catalog-blind.

**Exact fix.** Map shipped feed SKUs (and `storageQuality` spoilage state) into the `feedHazard` hazard table so `probe.hazardous` is true for genuinely risky catalog feeds, not only the four legacy strings.

## RF-5 — Medium — still-open — observation lacks nutrition decision fields

**Current evidence.** No `rationComplete`, `feedDaysRemaining`, `waterDaysRemaining`, `conditionScore`, `frozenWaterFraction` or hazard/bunk codes exist in `src/farmbench/engine/observe.ts` / `observe-views.ts` (grep); cover/growth remain on-demand reads (`src/farmbench/tools/livestock/registry-livestock-depth.ts:130-172`). **Exact fix.** Add `conditionScore`, `feedDaysRemaining`, `waterDaysRemaining`, `rationComplete`, `frozenWaterFraction`, hazard/bunk codes and `readyForMarket` to `HerdObservation`, plus a short-cover opportunity in `src/farmbench/engine/profit-opportunities.ts`.

## RF-6 — Medium — still-open — day-1 zero reserves

**Current evidence.** `buyLivestock` creates purchased herds with `feedReserveKg:0` and `waterReserveL:0` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1168-1170`); probe opening herd `H-001` showed `feedReserveKg 0, waterReserveL 0`. `dailyMortality`'s water term and baseline night mortality therefore act before any ration call. **Exact fix.** Seed a one-day feed/water reserve on purchase in `buyLivestock`, or emit an urgent `WATER_URGENT` notice on the buy result and in `buildObservation`. Source-verified, runtime attrition not re-probed.

## RF-7 — Medium — mostly FIXED — water sizing now consumed

**Fixed:** `src/farmbench/tools/livestock/registry-livestock.ts:1150-1164` now calls `sizeWater(herd.speciesId, herd.head, troughSpaces, flowLpm)` and applies a 0.7 `qualityScore` cap when undersized; the tick uses `waterAvailability` from reserve × quality (`src/farmbench/engine/livestock-tick.ts:926-932,1044`), and bunk/heat args are now exposed (RF-3). **Residual:** the published continuous `sizeWater` curve and bunk discipline are still reduced to caps/flat penalties in parts of `src/farmbench/engine/livestock-husbandry.ts`, so discipline is not fully graded. **Exact fix.** Consume the full `sizeWater` result in `herdDiscipline` and the tick and quote the same `waterAvailability` multiplier in freeze notices.

## RF-8 — Low — still-open — FCR has no scoreboard

**Current evidence.** FCR still drives `feedGainKg`/time-to-market, but `CAP_WEIGHT_KG` caps gain (`src/farmbench/engine/livestock-tick.ts:378-382,938`) and no `gainPerKgFeed` metric exists in NAV or observation (grep). `daysToMarket` from `speciesStageReport` still conflicts with calibrated `swine_finish.daysToMarket = 120` (`src/farmbench/engine/calibrated-livestock.ts:45`). **Exact fix.** Add a cumulative feed/gain ledger and `gainPerKgFeed` to `HerdObservation`/NAV, reconcile `daysToMarket`, and publish `readyForMarket` from `cohortStatus`.

## RF-9 — Low — still-open — species-key divergence

**Current evidence.** `SPECIES_GROWTH_CURVES` uses `swine`/`feedlot` (`src/farmbench/engine/livestock-growth.ts:37`), `SPECIES_LIFECYCLE_BASELINES` uses `swine_finish`/`beef_feedlot` (`src/farmbench/engine/calibrated-livestock.ts:26-27,44-75`), and `CALIBRATED_SPECIES_BY_ID` bridges only inside `src/farmbench/engine/livestock-tick.ts:95-101,975`. Public helpers such as `weightAtAgeKg` remain keyed on the raw species id. **Exact fix.** Introduce a shared canonical species alias map used by `weightAtAgeKg`, `speciesStageReport`, `feedForGainKg` and ration lookups.

## Verified-working baseline (not findings)

`evaluateRation`/`SPECIES_RATIONS`/`TMR_COMPONENTS` wired into the feed handler and night tick (`src/farmbench/engine/livestock-ration.ts:53-98,175-227`; `livestock-husbandry.ts:145-159`); calibrated FCR/start/cap weights in tick growth (`calibrated-livestock.ts:41-89`; `livestock-tick.ts:726-731,843-863`); thermal bands/heat intake (`livestock-ration.ts:723-813`, `livestock-tick.ts:153-158`); `waterFreezeFraction` shared (`livestock-reserves.ts:88-98`); mineral balancing/copper (`livestock-nutrition.ts:100-132,225-242,420-483`); `mix_tmr` composes a real `tmr-ration` lot (`registry/inputs.ts:365-503`); `baleForage` mints lot-backed hay/silage (`livestock.ts` in `forage.ts:443-497`).

## v3 findings now closed by applied fixes


- **RF-3** — ration/heat/bunk/water/TMR keys in every fallback schema (`input-schema-fallbacks.ts:179-214`; probe).
- **RF-4 (headline)** — tick fires hazard cuts/notices on real lots (`livestock-tick.ts:879-925`); ingredient table still narrow.
- **RF-7 (headline)** — `sizeWater` consumed in the water handler (`registry-livestock.ts:1150-1164`) and tick uses `waterAvailability`.

Not closed: RF-2, RF-4 (ingredient table), RF-5, RF-6, RF-7 (grading residual), RF-8, RF-9; RF-1 PARTIAL — published flags now verified bidirectionally but seed 1 remains unprofitable and no ration-specific band exists.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set against current source. **No additional still-open finding was demonstrably closed:** `feedLivestock` still debits only one lot (`registry-livestock.ts:452-461`); `feedHazard` still recognizes only four legacy strings (`livestock-depth.ts:198-240`) though the tick's broader lot conditions were already credited as RF-4 mostly-fixed; no nutrition fields in `HerdObservation`; purchases still start at zero feed/water reserves (`registry-livestock-sales.ts:1166-1168`); water/bunk grading remains partial; no `gainPerKgFeed` metric; public helpers still miss calibrated species keys. `StorageObservation`/actionable-notice changes are storage-side, not herd-nutrition-side. New caveat: RF-1 is PARTIAL — published flags verified bidirectionally, but seed 1 is unprofitable and no ration-specific band exists.

## Recommended fix order

1. RF-2 (physical multi-component mix) and RF-5 (nutrition observability) — honest execution and pre-shortage decisions.
2. RF-6 (day-1 reserves) and RF-4 residual (catalog hazard table) — stop avoidable losses.
3. RF-7 grading, RF-8 scoreboard, RF-9 alias map; preserve RF-1/3 with regressions.
