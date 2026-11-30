# Findings and fixes — Irrigation window, stage weights and energy (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 9 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

## WF-01 — High: Caller-understated acres buy a full-field right at a discounted price

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `tools/registry/water.ts#buy_water_right:229` takes `acres = numberArg(input,'acres', field.acres)`; validation at `:230` only requires 0 < acres ≤ field.acres. Price at `:251-255` uses that caller number (`acres×1,000`), but `acquireWaterRight` persists `acres: field.acres` (`engine/water-rights.ts:232`) and full catalog capacity (`:241`). `acres:1` on a 40-acre field pays 1,000¢ for the acres component and still receives a 40-acre entitlement.
- **Exact fix:** Price with `field.acres` in `buy_water_right`, or persist `right.acres = purchasedAcres`; put a non-entitlement caller `acres` in `ignoredArgs` and mirror the check in `acquireWaterRight`.
- **Positive regression:** A 40-acre `buy_water_right` with no `acres` arg prices 40×1,000 and persists a 40-acre right.
- **Negative regression:** The same call with `acres:1` is rejected or priced identically; no discounted full-field right is persisted.

## WF-03 — Medium: Missing or expired right at irrigation completion silently no-ops

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` calls `ensureFieldWater(...)` with `parcelFeatures = undefined`; `ensureFieldWater` returns `undefined` for an expired/missing right (`:182-191`) and `:1117` returns state unchanged — no notice, no ledger, no work-order failure. The neighbouring burst branch at `:1094-1109` does write a durable notice.
- **Exact fix:** When `resolved === undefined`, emit a typed `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` notice with `enablingTool:'buy_water_right'` and mark the work order failed.
- **Positive regression:** A right expiring in year 3 completing an order in year 4 produces a durable renewal notice and posts no cash.
- **Negative regression:** A live right completes, posts the single energy debit and emits no spurious expiry notice.

## WF-04 — Medium: Null source recommendation has no reason or enabling tool

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `tools/registry/water.ts#get_water_status:135-182` returns `recommendedSourceId: recommended?.id ?? null`. `catalog/water.ts#selectWaterSource:118-151` returns `undefined` when no source meets `annual_limit_ml`, drought availability >0 or the daily-capacity filter; at severity 1 the 75% surface source is exactly zero (cutoff `0.35+(1−0.75)·0.5 = 0.475`, `:76-78`). Per-source `availabilityFactor`/`capacityLpm` are exposed (`:147-163`) but there is no `noSourceReason` or enabling hint.
- **Exact fix:** Add `recommendationBlocked` (annualLimit / droughtAvailability / dailyCapacity / noCatalog) and an `enablingTool` when `recommended === undefined`.
- **Positive regression:** Under severity 1 with 20 ML required, the readout states surface availability 0 and recommends `domestic_well` with a reason.
- **Negative regression:** With an empty catalog the readout returns an empty `sources` array and explicit `noCatalog` reason instead of a bare `null`.

## WF-05 — Medium: `get_water_status` omits winterisation and burst state

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `tools/registry/water.ts#get_water_status:164-200` returns rights/remaining litres, per-source availability/capacity/cost, `windowAdvice` and field ids, but no `winterisationStatus`, burst flag or repair deadline. That state is live elsewhere: `engine/water-rights.ts#winterisationStatus:677`, `#pipeBurstIrrigationGate:795`, and the separate `get_winterisation_status` tool (`tools/registry/infrastructure.ts:482-540`).
- **Exact fix:** Add `winterisationStatus({...field.winterisedYearIndex, day:clock.day})` and burst-gate fields to each `fields[]` row of `get_water_status`.
- **Positive regression:** A field past day 280 without close-out shows `overdue:true`, `dueDay:280` and `enablingTool:'winterise_irrigation'` in the primary status tool.
- **Negative regression:** A winterised, non-burst field shows clean status and no false alert.

## WF-06 — Low: Energy tariff is locked into the right at purchase

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `buy_water_right` stamps `energyCostCentsPerKwh: source.energy_cost_cents_per_kwh` onto the right (`tools/registry/water.ts:334-337`); settlement reads `right.energyCostCentsPerKwh` with source-type fallbacks (`engine/water-rights.ts:1230-1242`). Deterministic and non-exploitable — a caller tariff override is echoed in `ignoredArgs` (`:378-381`) — but a later catalog change does not propagate to existing rights.
- **Exact fix:** Document the tariff as a locked contract term, or re-read the catalog tariff at settlement with provenance.
- **Positive regression:** A purchased well right pays `appliedMl × 1.8 kWh/ML × 12¢` at completion.
- **Negative regression:** A denied irrigation (`NO_WATER_RIGHT`, burst, capacity) posts no energy cash.

## WF-07 — Low: Reclaimed-water drought branch is unreachable in the shipped catalog

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `catalog/water.ts#waterSourceDroughtAvailability:75` implements the reclaimed cut `1 − 0.1·severity`, but `catalog/data/water/water.json:3-26` contains only `domestic_well` (well) and `river_surface_right` (surface). The branch is correct but dead for the shipped two-source catalog.
- **Exact fix:** Either ship a reclaimed source row with its published tariff/reliability or mark the branch as a documented extension point outside the current catalog.
- **Positive regression:** A reclaimed row added to the catalog resolves through the same deterministic availability function.
- **Negative regression:** With the current catalog, selection still resolves only well and surface sources.

## WF-08 — Low: Advisory-helper and dead-helper prose is stale

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** The prompt premise that `water-rights.ts#frostGuardActiveOn` and `#fieldWaterBudgetView` have no production caller is refuted: `frostGuardActiveOn` is called at `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215`; `fieldWaterBudgetView` at `tools/registry/observability.ts:566`. `yield.ts#waterStressFactor:89` (aliased as `waterStress` at `:175`) and `timing-curves.ts#lodgingLossFactor:694` remain advisory-only — the live yield path uses `soil.ts#waterStress`.
- **Exact fix:** Correct the prompt/plan prose to call these live helpers advisory/live as appropriate; keep an orphan-export exemption for the two advisory helpers.
- **Positive regression:** A doc check finds exact non-definition call sites for the live helpers and an explicit `advisory` tag for the other two.
- **Negative regression:** No settlement code imports the advisory aliases; an orphan-export check passes.

## WF-09 — Low: Drainage status hardcodes slope while settlement uses field slope

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `tools/registry/infrastructure.ts:866-873` calls `stormTileBlowoutProbability({rainMm, windMs, slopePct:2, tileCondition})` on `get_drainage_status` and omits `outletBlocked`; the live Night roll at `engine/agronomy-field-weather.ts:139-145` passes the field-derived `slopePct` plus `tileCondition` and `outletBlocked`. The published probability can disagree with the settled roll.
- **Exact fix:** Derive `slopePct` from the same field accessor used by `agronomy-field-weather.ts` and include `outletBlocked` in `get_drainage_status`.
- **Positive regression:** A field with 8% slope reports the same blowout probability that the Night roll uses.
- **Negative regression:** A status read and the subsequent Night roll for the same field/weather no longer diverge.

## WF-10 — Verdict-level: Economic viability is not verifiable without an authorized probe

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** No operator authorization was given for a fixed-seed dispatcher run, `bun test`, the check chain or a model provider. Root `README.md` / `CHANGELOG.md` baselines are `committed-artifact`, not a per-entity margin. Source arithmetic proves prices, capacities and guard structure but cannot prove a 365-day path reaches terminal state.
- **Exact fix:** With authorization, run one fixed-seed (seed 7) 365-day public-dispatcher season per entity with and without the fixes, recording cash/NAV/energy/right deltas; repeat a second season for expiry/drought/burst persistence.
- **Positive regression:** A reproducible per-entity season shows balanced postings and a measurable water-attributable cash/NAV delta.
- **Negative regression:** An identical seed produces a different NAV, or a defect-driven margin (discounted right, silent no-op).

## Resolved since the prior audit

- **WF-02.** Closed by `water-rights.ts#fieldSetbackDistancesFromFeatures / #withFieldSetbacks feeding community.ts#waterSetbackGate (WATER_SETBACK_MIN_DISTANCE_M / WATER_SETBACK_NEIGHBOUR_ID)`; setback distances now have a bounded producer and the gate publishes the binding neighbour and distance.
- **RESOLVED-1.** Closed by `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`; burst is an upfront feasibility code.
- **RESOLVED-2.** Closed by `water-rights.ts#frostGuardActiveOn at water-operations.ts:339`; frost guard has a live caller.
- **RESOLVED-3.** Closed by `water-rights.ts#fieldWaterBudgetView at observability.ts:566`; budget view is a live advisory reader.
- **RESOLVED-4.** Closed by `water-operations.ts#applyWinteriseCompletion`; winterisation completion is wired.
- **RESOLVED-5.** Closed by `water-rights.ts IRRIGATION_CAPACITY_CLAMPED`; capacity clamp is disclosed, not silent.
- **RESOLVED-6.** Closed by `tools/registry/water.ts#buy_water_right ignoredArgs`; caller tariff/capacity overrides are echoed, not applied.
- **ET authority.** Closed by `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS + agronomy.ts#etWaterQualityCounterfactual`; stage-banded ET and a named settlement diagnostic are live.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
