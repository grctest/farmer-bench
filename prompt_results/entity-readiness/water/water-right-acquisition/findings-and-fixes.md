# Findings and fixes — Water-right acquisition (`WR-<fieldId>` / `WELL-<fieldId>`)

Audit date 2026-11-27. All findings are `source-verified` against current `src/`, catalog data and root docs; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 3 | 3 | 1 |

## WF-01 — High: A caller can understate acres and buy a full-field right at a discounted price

- **Why / evidence:** `tools/registry/water.ts:229` reads `acres = numberArg(input,'acres',field.acres)` and `:251-255` prices `annual_limit_ml*2,500*years + max_flow_lpm*100*years + acres*1,000`. The same handler calls `acquireWaterRight(state.water, field, ...)` (`:325-333`), and `engine/water-rights.ts:232` sets `right.acres = field.acres` from the field, not the paid acres. A call with `acres:1` on a 40-acre field therefore pays 1,000¢ for the acres component but receives a 40-acre entitlement. `capacityLpm` is also the full catalog design flow (`:281-307`), and `wellCapacityMm` divides by the requested irrigation acres, so the understated purchase does not reduce pumping power. `source-verified`.
- **Exact fix:** In `tools/registry/water.ts#buy_water_right`, price with `field.acres` (or pass the paid `acres` into `acquireWaterRight` and persist `right.acres = purchasedAcres`); put any caller-supplied `acres` in `ignoredArgs` when it is not the entitlement basis. Add the same check to `engine/water-rights.ts#acquireWaterRight` so no direct engine caller can mint a wider right than it paid for.
- **Positive regression:** `buy_water_right {fieldId:'F1',sourceId:'river_surface_right',years:2}` on 40 acres prices 80 ML x 2,500 x 2 + 420 x 100 x 2 + 40 x 1,000 and persists a 40-acre right.
- **Negative regression:** The same call with `acres:1` is either rejected with a named `VALIDATION_ERROR` or priced identically to the 40-acre call; no discounted full-field right is persisted.

## WF-02 — Medium: The setback gate is live at order and settlement but its three distance inputs have no producer

- **Why / evidence:** `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` checks well<30 m & mm>15, water<10 m & mm>20, house<15 m & mm>25 and returns efficacy 0.7 on breach. It is called at order time (`tools/registry/field-work-irrigation-gates.ts:85-141`) and settlement (`water-rights.ts:1186-1199`, `deliveryFactor` at `:1198-1199`). The three fields are declared optional on `FieldState` (`engine/state/field-state.ts:189-191`); a repository-wide search finds no writer in `engine/scenario.ts`, `engine/facade.ts`, `catalog/parcels.ts` or `catalog/data/parcels.json` — only input-type declarations and pass-through spreads in `grazing.ts`, `manure-application.ts`, `manure-storage.ts` and `spatial-nutrients-spray-health.ts`. Every live check receives `undefined`, so `breach` is always false and efficacy is always 1. The order-time path now emits `setback_unknown:state_distances_required` (`field-work-irrigation-gates.ts:117-140`), so the gap is visible but the compliance consequence is inert. `source-verified`.
- **Exact fix:** Seed `distanceToWellM`, `distanceToWaterM` and `distanceToHouseM` from the parcel catalog in the opening-state builder (`engine/scenario.ts` / `engine/facade.ts#createRun`), or expose a bounded `set_field_setbacks` tool. Keep the `setback_unknown` warning until distances are present.
- **Positive regression:** A field seeded 8 m from a ditch with a 25 mm pass returns `setbackBreach:true`, the ditch warning, and settled soil water scaled by 0.7 at completion.
- **Negative regression:** With all three distances absent the tool returns `setbackUnknown:true` and no silent pass; today it returns a normal pass with efficacy 1.

## WF-03 — Medium: A missing or expired right at irrigation completion silently no-ops with no notice

- **Why / evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` calls `ensureFieldWater(state.water, field, yearIndex, undefined, day)` without parcel features; `ensureFieldWater:186-191` returns `undefined` for an expired right (`expiresYearIndex < yearIndex`). The handler then `return state` at `:1117` with no notice, ledger posting or work-order flag. By contrast the burst gate at `:1094-1109` writes a durable `PIPE_BURST_ACTIVE` notice. A queued order that completes after the right's expiry year therefore consumes its activation slot and has zero effect, without an enabling-tool hint to renew. `source-verified`.
- **Exact fix:** In `engine/water-rights.ts#applyIrrigateCompletion`, when `resolved === undefined` emit a typed notice (e.g. `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT`) with `enablingTool: 'buy_water_right'`, mirroring the burst branch, and mark the work order failed rather than silently complete.
- **Positive regression:** A right with `expiresYearIndex = 3` completing an order in year 4 produces a durable `WATER_RIGHT_EXPIRED` notice naming `buy_water_right` and posts no cash.
- **Negative regression:** A live right completes and posts the usual energy debit; no spurious expiry notice is emitted.

## WF-04 — Medium: A drought with no deliverable catalog source yields a null recommendation with no reason

- **Why / evidence:** `tools/registry/water.ts#get_water_status:135-182` calls `selectWaterSource` and returns `recommendedSourceId: recommended?.id ?? null`. `catalog/water.ts#selectWaterSource:136-151` returns `undefined` when no source meets `annual_limit_ml`, drought availability >0, or `requiredDailyLpm`; at severity 1 the river surface right is exactly zero (`cutoff = 0.35 + 0.25*0.5 = 0.475`, `:76-78`). The tool exposes per-source `availabilityFactor` and `capacityLpm` but no explicit `noSourceReason` or `enablingTool`, so the agent must infer why the recommendation vanished. `source-verified`.
- **Exact fix:** Extend `get_water_status` data with a `recommendationBlocked` reason (annualLimit / droughtAvailability / dailyCapacity / noCatalog) and an `enablingTool` hint (`buy_water_right` with a well source, or wait-for-drought-end) when `recommended === undefined`.
- **Positive regression:** Under severity 1 with a 20 ML requirement the readout states river availability 0, well capacity 138 LPM, and recommends `domestic_well` with a reason.
- **Negative regression:** With an empty catalog the readout returns an empty sources array and an explicit `noCatalog` reason rather than a bare `null`.

## WF-05 — Low: Several documented "dead helper" claims are stale in the current source

- **Why / evidence:** `lat.md/plan-prompts.md:33-35` and the audit prompts describe `water-rights.ts#frostGuardActiveOn` and `#fieldWaterBudgetView` as having no production caller. Current grep finds live callers: `frostGuardActiveOn` in `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215`; `fieldWaterBudgetView` in `tools/registry/observability.ts:560`; `catalog/water.ts#waterSourceById` in `tools/registry/water.ts:65,225`; `engine/tile-drainage.ts#setOutletBlocked` in `tools/registry/water-operations.ts:186`. `lat.md/land-water.md:43-45` already describes the canonical guard and priced winterisation correctly, so the drift is localized to the prompt/plan prose. `source-verified`; the prompt premise is `historical`.
- **Exact fix:** Update `lat.md/plan-prompts.md:33-35` (and any entity prompt that repeats it) to state that `frostGuardActiveOn` is the canonical live predicate and `fieldWaterBudgetView` is a live read-only status reader. Do not score these helpers as 'dead' in the current audit.
- **Positive regression:** An auditor reading the updated doc finds the exact live call sites above and does not file a false dead-helper finding.
- **Negative regression:** A stale doc claim is caught by a grep-based doc test that requires each named helper to have at least one non-definition caller or an explicit `advisory` tag.

## WF-06 — Low: `yield.ts#waterStressFactor` remains a duplicate advisory alias with no production caller

- **Why / evidence:** `engine/yield.ts:89` defines `waterStressFactor` and `:175` exports `waterStress = waterStressFactor`; the only other references are barrel exports (`public/engine.ts:904-905`, `public/engine-production.ts:117`). Live soil water stress is `engine/soil.ts#waterStress:620`, called from `engine/agronomy.ts:1435`, `engine/automation.ts:409`, `engine/spatial-nutrients-spray-health.ts:480` and `tools/registry/observability.ts:802`. The two identically named helpers are different functions; only the soil one reaches yield. `source-verified`.
- **Exact fix:** Rename the yield alias to `waterStressFactorAdvisory` (or delete it) and update the barrels, or add a `@lat: advisory-only` tag plus a doc note so the duplicate cannot be mistaken for the settlement path.
- **Positive regression:** A grep for production `waterStress` callers resolves uniquely to `soil.ts#waterStress` and the yield effect is attributed correctly.
- **Negative regression:** No settlement code imports `yield.ts#waterStressFactor`; an orphan-export check either passes after removal or the alias is explicitly exempted as advisory.

## WF-07 — Low: `timing-curves.ts#lodgingLossFactor` is still advisory-only

- **Why / evidence:** `engine/timing-curves.ts:694` defines `lodgingLossFactor`; the only non-definition reference is `validity/metamorphic.ts:120`. No settlement path calls it. This matches the prompt's advisory label, so it is recorded as a confirmed limitation, not a defect. `source-verified`.
- **Exact fix:** Either wire the factor into the published lodging settlement path or keep it explicitly labelled advisory in `lat.md/crops.md` with an orphan-export exemption.
- **Positive regression:** A metamorphic check continues to assert `lodgingLossFactor(10) > lodgingLossFactor(50)` as an advisory property.
- **Negative regression:** No production caller is claimed for the helper; if one is added, the metamorphic test must be updated with it.

## WF-08 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Why / evidence:** No operator authorization was given for a live dispatcher run; no `bun test`, check chain or model provider was run. `README.md:3-5` and `CHANGELOG.md:5` publish a whole-farm scripted-year baseline for seeds 1-3, which is a `committed-artifact` for the whole farm and not a per-entity water margin. Source arithmetic proves prices, capacities and guard behavior but cannot prove a 365-day water path reaches terminal state or pays. No `runtime-probed` claim is made anywhere in this pack.
- **Exact fix:** With explicit authorization, run one fixed-seed (seed 3) 365-day public-dispatcher season per entity, with and without the proposed fixes, and record NAV/cash/energy/right/hazard deltas; repeat a second season for expiry/drought/burst persistence. Do not infer entity profitability from the whole-farm reference.
- **Positive regression:** A reproducible per-entity season shows balanced postings and a measurable water-attributable cash/NAV delta.
- **Negative regression:** An identical seed produces a different NAV, or a defect-driven margin (e.g. WF-01 discounted right or WF-03 no-op completion).
