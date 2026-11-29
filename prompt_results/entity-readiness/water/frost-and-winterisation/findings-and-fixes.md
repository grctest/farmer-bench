# Findings and fixes — Frost protection, winterisation and burst pipe — current-source re-audit

Re-audited against current `src/` (clean working tree at HEAD). Every gap below was re-derived by direct source read; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

Scope: all 12 section-3 stages for the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Entity-specific framing: one cold-season hazard cycle: the ≤0 °C stand risk, the 18,000¢ frost lift, day-280 close-out, the 65,000¢/21-day burst and the repair-only gate.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 4 | 4 | 1 |

## WF-01 — High: Caller-understated acres buy a full-field right at a discounted price

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `tools/registry/water.ts#buy_water_right:229` takes `acres = numberArg(input,'acres', field.acres)`; validation at `:230` only requires 0 < acres ≤ field.acres. Price at `:251-255` uses that caller number (`acres×1,000`), but `acquireWaterRight` persists `acres: field.acres` (`engine/water-rights.ts:232`) and full catalog capacity (`:241`). `acres:1` on a 40-acre field pays 1,000¢ for the acres component and still receives a 40-acre entitlement.
- **Exact fix:** Price with `field.acres` in `buy_water_right`, or persist `right.acres = purchasedAcres`; put a non-entitlement caller `acres` in `ignoredArgs` and mirror the check in `acquireWaterRight`.
- **Positive regression:** A 40-acre `buy_water_right` with no `acres` arg prices 40×1,000 and persists a 40-acre right.
- **Negative regression:** The same call with `acres:1` is rejected or priced identically; no discounted full-field right is persisted.

## WF-02 — Medium: Setback gate is live but its three distance inputs have no producer

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` implements well<30 m/>15 mm, water<10 m/>20 mm, house<15 m/>25 mm and efficacy 0.7 on breach. It is called at order (`tools/registry/field-work-irrigation-gates.ts:85-141`) and settlement (`water-rights.ts:1186-1199`). The distance fields are optional on `FieldState`; a repository sweep finds only reads/spreads (`grazing.ts`, `manure-storage.ts`, `water-rights.ts`, the gates) and no writer in scenario/facade/parcel catalog. Every live check sees `undefined`, so `breach` is always false and efficacy always 1; the order path emits `setback_unknown:state_distances_required`.
- **Exact fix:** Seed `distanceToWellM`, `distanceToWaterM`, `distanceToHouseM` from the parcel catalog in the opening-state builder, or expose a bounded `set_field_setbacks` tool; keep the `setback_unknown` warning until populated.
- **Positive regression:** A field seeded 8 m from a ditch with a 25 mm pass returns `setbackBreach:true` and settled soil water scaled by 0.7.
- **Negative regression:** With all distances absent the readout returns `setbackUnknown:true` and no silent efficacy-1 pass.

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

## Resolved / now-fixed (removed from open findings)

- **RESOLVED-1 — `PIPE_BURST_ACTIVE` is an upfront feasibility rejection.** `engine/water-rights.ts#checkIrrigationFeasibility:360-388` includes `PIPE_BURST_ACTIVE` in its code union (`:353`) and applies `#pipeBurstIrrigationGate` before any other gate (`:373-388`); the order-time gate `tools/registry/field-work-irrigation-gates.ts:70-84` rejects with that code. The prior WA-01/RS-01 claim ("burst not in upfront feasibility") no longer reproduces. *(source-verified)*
- **RESOLVED-2 — `frostGuardActiveOn` is the canonical live guard predicate.** Called at `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215`; the prompt "no production caller" premise is false. *(source-verified)*
- **RESOLVED-3 — `fieldWaterBudgetView` is a live advisory status reader.** Called at `tools/registry/observability.ts:566` to publish `fieldWaterBudget` on `get_field_status`; it writes no state. *(source-verified)*
- **RESOLVED-4 — `applyWinteriseCompletion` is wired at completion.** Live callers at `engine/crop-completion.ts:1455` and `tools/registry-work-orders.ts:1993`; the "integration-owned" doc note is stale. *(source-verified)*
- **RESOLVED-5 — Capacity clamp is disclosed, not silent.** `engine/water-rights.ts:1135-1158` posts `IRRIGATION_CAPACITY_CLAMPED` with requested vs deliverable mm. *(source-verified)*
- **RESOLVED-6 — Caller tariff and capacity overrides are guarded.** `tools/registry/water.ts:308-324` rejects a forbidden capacity regression and warns otherwise; `:378-381` echoes caller tariff overrides in `ignoredArgs`. *(source-verified)*

## Verdict-level limitation

No operator authorization was given for a fixed-seed dispatcher run, `bun test`, the check chain or a model provider. Root `README.md` / `CHANGELOG.md` baselines are `committed-artifact`, not a per-entity margin. Source arithmetic proves prices, capacities and guard structure but cannot prove a 365-day path reaches terminal state.
