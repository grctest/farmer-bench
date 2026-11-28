# Findings and fixes — Water-right acquisition (`WR-<fieldId>` / `WELL-<fieldId>`)

Re-audited 2026-11-28 against current `src/`, catalog data and root docs. Every gap below was re-derived from source; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

Scope: all 12 section-3 stages of the assigned prompt; cross-cutting drainage observation drift is recorded as WF-09.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 3 | 4 | 1 |

## WF-01 — High: A caller can understate acres and buy a full-field right at a discounted price

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `tools/registry/water.ts:229` reads `acres = numberArg(input,'acres',field.acres)` and `:251-255` prices `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`. The same handler calls `acquireWaterRight` (`:325-333`), and `engine/water-rights.ts:232` sets `right.acres = field.acres` from field state, not the paid acres. `acres:1` on a 40-acre field pays 1,000¢ for the acres component yet receives a 40-acre entitlement; capacity is the full catalog reliable flow (`:281-307`). Re-verified on current source 2026-11-28. `source-verified`.
- **Exact fix:** In `tools/registry/water.ts#buy_water_right`, price with `field.acres` (or persist `right.acres = purchasedAcres` from the paid `acres`) and put a caller `acres` that is not the entitlement basis in `ignoredArgs`; mirror the check in `engine/water-rights.ts#acquireWaterRight` so a direct engine caller cannot mint a wider entitlement than it paid for.
- **Positive regression:** `buy_water_right {fieldId:'F1',sourceId:'river_surface_right',years:2}` on 40 acres prices 80 ML × 2,500 × 2 + 420 × 100 × 2 + 40 × 1,000 and persists a 40-acre right.
- **Negative regression:** The same call with `acres:1` is rejected with `VALIDATION_ERROR` or priced identically to the 40-acre call; no discounted full-field right is persisted.

## WF-02 — Medium: The setback gate is live at order and settlement but its three distance inputs have no producer

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` checks well<30 m & >15 mm, water<10 m & >20 mm, house<15 m & >25 mm and returns efficacy 0.7 on breach. It is called at order time (`field-work-irrigation-gates.ts:85-141`) and settlement (`water-rights.ts:1186-1199`). The three fields are optional on `FieldState` (`field-state.ts:189-191`); a repository sweep finds no writer in `scenario.ts`, `facade.ts`, `catalog/parcels.ts` or `parcels.json` — only checks, warnings and pass-through spreads. Every live check receives `undefined`, so `breach` is always false and efficacy always 1. The order-time path emits `setback_unknown:state_distances_required`, so the gap is visible but inert. `source-verified`.
- **Exact fix:** Seed `distanceToWellM`, `distanceToWaterM` and `distanceToHouseM` from the parcel catalog in the opening-state builder (`engine/scenario.ts` / `engine/facade.ts#createRun`), or expose a bounded `set_field_setbacks` tool; keep the `setback_unknown` warning until distances are present.
- **Positive regression:** A field seeded 8 m from a ditch with a 25 mm pass returns `setbackBreach:true` and settled soil water scaled by 0.7 at completion.
- **Negative regression:** With all three distances absent the readout returns `setbackUnknown:true` and no silent efficacy-1 pass.

## WF-03 — Medium: A missing or expired right at irrigation completion silently no-ops with no notice

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` calls `ensureFieldWater(...)` without parcel features; `ensureFieldWater` returns `undefined` for an expired/missing right, and `:1117` returns state unchanged with no notice, ledger posting or work-order flag. By contrast the burst branch at `:1094-1109` writes a durable notice. A queued order completing after the expiry year consumes its slot and has zero effect without an enabling hint to renew. `source-verified`.
- **Exact fix:** In `engine/water-rights.ts#applyIrrigateCompletion`, when `resolved === undefined`, emit a typed `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` notice with `enablingTool:'buy_water_right'`, mirroring the burst branch, and mark the work order failed rather than silently complete.
- **Positive regression:** A right with `expiresYearIndex = 3` completing an order in year 4 produces a durable expiry notice naming `buy_water_right` and posts no cash.
- **Negative regression:** A live right completes and posts the usual energy debit with no spurious expiry notice.

## WF-04 — Medium: A drought with no deliverable catalog source yields a null recommendation with no reason

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `tools/registry/water.ts#get_water_status:135-182` returns `recommendedSourceId: recommended?.id ?? null`. `catalog/water.ts#selectWaterSource:118-151` returns `undefined` when no source meets `annual_limit_ml`, drought availability >0 or `requiredDailyLpm`; at severity 1 the 75%-reliable river source is exactly zero (cutoff 0.475, `:76-78`). The tool exposes per-source `availabilityFactor`/`capacityLpm` but no `noSourceReason` or `enablingTool`. `source-verified`.
- **Exact fix:** Extend `get_water_status` data with `recommendationBlocked` (`annualLimit` / `droughtAvailability` / `dailyCapacity` / `noCatalog`) and an `enablingTool` hint when `recommended === undefined`.
- **Positive regression:** Under severity 1 with a 20 ML requirement the readout states river availability 0, well capacity ~138 LPM and recommends `domestic_well` with a reason.
- **Negative regression:** With an empty catalog the readout returns an empty sources array and explicit `noCatalog` reason rather than a bare `null`.

## WF-05 — Low: Several documented 'dead helper' claims are stale in the current source

- **Status:** OPEN (documentation drift only) — source premise refuted.
- **Why / evidence:** `lat.md/plan-prompts.md` and the audit prompts describe `water-rights.ts#frostGuardActiveOn` and `#fieldWaterBudgetView` as having no production caller. Current grep finds live callers: `frostGuardActiveOn` at `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215`; `fieldWaterBudgetView` at `tools/registry/observability.ts:566`; `waterSourceById` at `tools/registry/water.ts:65,225`; `setOutletBlocked` at `tools/registry/water-operations.ts:186`. `source-verified`; the prompt premise is `historical`.
- **Exact fix:** Update the prompt/plan prose to state that `frostGuardActiveOn` is the canonical live guard predicate and `fieldWaterBudgetView` is a live read-only status reader; do not score these helpers as dead. (No `lat.md/` or prompt change was made by this audit.)
- **Positive regression:** An auditor reading corrected docs finds the exact live call sites above and does not file a false dead-helper finding.
- **Negative regression:** A doc test requires each named helper to have a non-definition caller or an explicit `advisory` tag; stale prose is flagged.

## WF-06 — Low: `yield.ts#waterStressFactor` remains a duplicate advisory alias with no production caller

- **Status:** OPEN — confirmed advisory-only duplicate.
- **Why / evidence:** `engine/yield.ts:89` defines `waterStressFactor` and `:175` exports `waterStress = waterStressFactor`; other references are barrels (`public/engine.ts:905`, `public/engine-production.ts:117`). The live soil-water stress is `engine/soil.ts#waterStress`, called from `agronomy.ts`, `automation.ts`, `spatial-nutrients-spray-health.ts` and `tools/registry/observability.ts`. The two identically named helpers are distinct; only the soil one reaches yield. `source-verified`.
- **Exact fix:** Rename the yield alias to `waterStressFactorAdvisory` (or delete it) and update barrels, or add an explicit advisory tag and doc note so it cannot be mistaken for settlement.
- **Positive regression:** A grep for production `waterStress` callers resolves uniquely to `soil.ts#waterStress` and yield effect is attributed correctly.
- **Negative regression:** No settlement code imports `yield.ts#waterStressFactor`; an orphan-export check passes after removal or explicitly exempts the alias.

## WF-07 — Low: `timing-curves.ts#lodgingLossFactor` is still advisory-only

- **Status:** OPEN — confirmed limitation.
- **Why / evidence:** `engine/timing-curves.ts:694` defines `lodgingLossFactor`; the only non-definition reference is `validity/metamorphic.ts:120`. No settlement path calls it. This matches the prompt's advisory label, so it is a confirmed limitation rather than a defect. `source-verified`.
- **Exact fix:** Either wire the factor into the published lodging settlement path or keep it explicitly labelled advisory in `lat.md/crops.md` with an orphan-export exemption.
- **Positive regression:** A metamorphic check continues to assert `lodgingLossFactor(10) > lodgingLossFactor(50)` as an advisory property.
- **Negative regression:** No production caller is claimed for the helper; if one is added, the metamorphic test must be updated with it.

## WF-08 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Why / evidence:** No operator authorization was given for a live dispatcher run, `bun test`, check chain or model provider. Root `README.md` and `CHANGELOG.md` publish a whole-farm scripted-year baseline that is a `committed-artifact`, not a per-entity margin. Source arithmetic proves prices, capacities and guard behavior but cannot prove a 365-day path reaches terminal state or pays. No `runtime-probed` claim is made.
- **Exact fix:** With explicit authorization, run one fixed-seed (seed 3) 365-day public-dispatcher season per entity, with and without the proposed fixes, recording NAV/cash/energy/right/hazard deltas; repeat a second season for expiry/drought/burst/tile persistence. Do not infer entity profitability from the whole-farm reference.
- **Positive regression:** A reproducible per-entity season shows balanced postings and a measurable water-attributable cash/NAV delta.
- **Negative regression:** An identical seed produces a different NAV, or a defect-driven margin (discounted right, silent no-op).

## WF-09 — Low: Drainage status hardcodes slope while settlement uses field slope

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `tools/registry/infrastructure.ts:869` calls `stormTileBlowoutProbability({slopePct: 2, ...})` on `get_drainage_status`, whereas the live settlement roll at `engine/agronomy-field-weather.ts:142` passes the field's derived `slopePct` plus `outletBlocked`. The published blowout probability can therefore disagree with the probability actually settled. `source-verified`.
- **Exact fix:** In `tools/registry/infrastructure.ts#get_drainage_status`, derive `slopePct` from the same field-state accessor used by `agronomy-field-weather.ts` (and include `outletBlocked`) so observation and settlement share one authority.
- **Positive regression:** A field with slope 8% reports the same blowout probability that the Night roll uses.
- **Negative regression:** A status read and the subsequent Night roll for the same field/weather no longer diverge.

## Now-fixed items (previously reported gaps resolved in current source)

These are **not** open findings; each was re-verified against current source and is listed with its live implementation so a stale report cannot re-raise it.

- **Drought severity is applied at irrigation order time** — `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` passes `droughtSeverityForState`; confirmed live. *(source-verified)*
- **`frostGuardActiveOn` is the canonical live guard predicate** — `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215` call it; the documented 'no production caller' premise is false. *(source-verified)*
- **`fieldWaterBudgetView` is a live read-only status reader** — `tools/registry/observability.ts:566` publishes it as `fieldWaterBudget` on `get_field_status`; it writes no state. *(source-verified)*
- **Burst pipe physically gates irrigation until repair** — `engine/water-rights.ts:1094-1109` blocks the pass with a durable notice; `tools/registry/infrastructure.ts:542` registers `repair_burst_pipe`. *(source-verified)*
- **`applyWinteriseCompletion` is wired at settlement** — Live callers at `engine/crop-completion.ts:2668` and `tools/registry-work-orders.ts:1993`; the 'integration-owned' note is stale. *(source-verified)*
- **Capacity clamp is disclosed, not silent** — `engine/water-rights.ts:1135-1158` posts `IRRIGATION_CAPACITY_CLAMPED` when requested mm exceeds deliverable mm. *(source-verified)*
- **Caller-controlled tariff and capacity regression are guarded** — `tools/registry/water.ts:308-324,378-381` rejects/warns on regression and echoes caller tariffs in `ignoredArgs`. *(source-verified)*
- **Water-right capital is counted in NAV once** — `engine/scoring.ts#waterRightCapitalCents:242,590`. *(source-verified)*

## Verdict-level limitation

No operator authorization was given for a live dispatcher run, `bun test`, the full check chain or a model provider. Source reads can establish mechanics, non-destructive gates and single-posting structure, but cannot prove a 365-day path reaches terminal state or that the entity is profitable. The whole-farm scripted-year baseline in `README.md` / `CHANGELOG.md` is a `committed-artifact`, not a per-entity margin.
