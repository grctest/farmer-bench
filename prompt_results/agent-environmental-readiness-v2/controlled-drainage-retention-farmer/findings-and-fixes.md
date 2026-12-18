# Findings and fixes — controlled drainage retention

Verdict: **READY WITH GAPS**. The public loop is exposed, reachable and functional: outlet actions mutate persisted state, the retention factor is consumed by the live field-weather tick, physics reaches trafficability/work windows, and value reaches NAV. The lens-specific gaps are a fixed blocked-outlet derate with no day-blocked tracker, age-only retention whose growth is frozen in the coefficient path, and no paired outlet-management counterfactual.

Runtime note: no tests and no fixed-seed dispatcher probe were run (operator instruction); all findings are static file/symbol evidence from the current `src/` tree.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 (F1, F2, F3) |
| Low | 3 (F4, F5, F6) |

---

## F1 [Medium] Blocked outlet uses a fixed 0.25 derate and has no day-blocked state

- **Where:** `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 192: `const outlet = field.outletBlocked === true ? 0.25 : 1;`); `src/farmbench/engine/tile-drainage.ts#FieldDrainage` (lines 28–67, no blocked-day field); `src/farmbench/engine/water-operations.ts#setDrainageBlocked` (lines 766–790, stamps no day).
- **Why:** the prompt's remaining caveat is confirmed — a *blocked* outlet is a hard constant, so the lens's "retains a growing share of rainfall with days blocked" is not modelled. `controlledDrainageRetention` grows with `outletSetDay` (controlled mode), not with blocking; a blocked-but-free outlet gets retention `0`.
- **Fix:** add `outletBlockedDay?: number` (absolute `yearIndex*365 + day`) to `FieldDrainage`, persist it in the `manage_water_ops block/unblock` handler (`src/farmbench/tools/registry/water-operations.ts` lines 304–345) and in `setDrainageBlocked`; replace the `0.25` literal with a throttle derived from days blocked and ponding/soil water, reusing `controlledDrainageRetention`. Keep the design bound and invariants (`assertDrainageState` in `invariants-extra.ts`) intact.
- **Evidence:** source-verified.

## F2 [Medium] Retention is age-only and its growth is frozen in the effective-coefficient path

- **Where:** `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` (lines 794–807: `min(0.6, 0.35 + min(age,30)/100)`, age from `outletSetDay` only); `src/farmbench/engine/tile-drainage.ts#outletControlFactor` (lines 8–18) called by `effectiveDrainageCoefficientMmPerDay` line 193 without `currentDay`.
- **Why:** a dry day retains the same share as a downpour (no soil water/weather term), and because `currentDay` defaults to `outletSetDay`, `age = 0` in the coefficient path — the coefficient is permanently `0.65 × design` for a controlled outlet and never sees the grown `0.6` retention. The live soil-water path (`agronomy-field-weather.ts` lines 305–326) does use the real day, so the two paths disagree.
- **Fix:** thread `currentDay` from the clock through `effectiveDrainageCoefficientMmPerDay` → `outletControlFactor`; extend `controlledDrainageRetention` to scale with soil water relative to field capacity; reconcile the excess-threshold sign between `tileDrainageForSoilWater` and `updateSoilWithFlux`.
- **Evidence:** source-verified.

## F3 [Medium] No paired outlet-management counterfactual / profit evidence

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` (lines 1613–1624) and `V6_PERSONA_LENSES` (line 1670+); nearest existing lens is `flood-waterlogging-farmer` with arms `['drained','waterlogged']` (lines 804–810).
- **Why:** there is no `drainage_retained`/`drainage_free` (blocked vs open outlet) lens with a full-year NAV metric, so the profit edge for this narrow persona is not evidenced by the committed reference artifact. The value path exists statically (yield → lots → `computeNav`), but its magnitude is unpublished.
- **Fix:** add a lens spec with blocked+controlled versus free arms on a saturated opening, emit a full-year NAV delta, and regenerate the reference artifact. Runtime probe was not re-executed this audit.
- **Evidence:** source-verified (registry) + committed-artifact baseline.

## F4 [Low] No retention readout or day-blocked counter; status omits blocked-only fields

- **Where:** `src/farmbench/tools/registry/observability.ts#get_drainage_risk` (lines 2449–2514, publishes `outletSetDay` but no retention/days); `src/farmbench/tools/registry/water-operations.ts#manage_water_ops status` (lines 394–402, filters `outletControl !== undefined`).
- **Why:** an agent can derive outlet age but cannot read the actual retained share, and a blocked-but-not-controlled field is missing from the `outlets` status array (it still appears in `get_field_status`/`get_drainage_risk`).
- **Fix:** publish `retentionFactor`, `daysSinceOutletSet` and (after F1) `daysBlocked` from `controlledDrainageRetention`; widen the status filter to `outletControl !== undefined || outletBlocked === true`.
- **Evidence:** source-verified.

## F5 [Low] `setDrainageBlocked` is a no-op engine helper; the real write is duplicated in the registry

- **Where:** `src/farmbench/engine/water-operations.ts#setDrainageBlocked` (lines 766–790 returns `{ok: true, state, data: {outletBlocked: blocked}}` with the **unchanged** state); `src/farmbench/tools/registry/water-operations.ts` lines 307–333 (imports `setOutletBlocked` from tile-drainage and performs the actual field mutation).
- **Why:** the public tool works, but any engine-level caller of `setDrainageBlocked` gets a success result with no state change — a dead/misleading seam and a duplicate authority.
- **Fix:** make `setDrainageBlocked` the single writer by calling `setOutletBlocked` on the field and returning the new state; have the registry consume `result.state.fields` rather than re-deriving the field list, and keep the pure tile helper as the only mutation authority.
- **Evidence:** source-verified.

## F6 [Low] Trafficability delay is bypassable and GDD is not trafficability-gated despite the docs

- **Where:** `src/farmbench/tools/registry-work-orders.ts` line 1061 (`isTrafficable(field.soil) || trafficOverride`) with caller flag at line 830; `src/farmbench/engine/agronomy.ts#cropGdd` (lines 1376–1392, no trafficability input); `lat.md/crops.md#Crop development` line 48 claims "GDD accrues only while the seedbed is trafficable".
- **Why:** retained water does delay work orders by default, but a caller can book on a wet field with a boolean, and thermal time keeps accruing, so the work-window/yield cost promised by the docs is under-enforced.
- **Fix:** gate `cropGdd` on `field.trafficable` (or correct the doc claim), and restrict `trafficOverride` to a priced diagnostic mode rather than a free bypass.
- **Evidence:** source-verified.

---

## Resolved since prior audit

The prior report (`findings-and-fixes.md` historical lead) is treated as a lead only; each item below was re-verified against current source.

- **Resolved — retention factor consumed by the field weather tick.** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` lines 305–326 computes `controlledDrainageRetention(field.drainage, context.completedClock.day)` and passes `drainageRetentionFactor` into both `tileDrainageForSoilWater` and `updateSoilWithFlux`.
- **Resolved — coefficient respects all management.** `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` lines 185–203 applies condition, blowout, blocked outlet, controlled-outlet factor and `assetServiceFactor`.
- **Resolved — outlet tools mutate state.** `manage_water_ops` `block`/`unblock` writes `setOutletBlocked` (`src/farmbench/tools/registry/water-operations.ts` lines 321–333); `outlet` writes `outletControl`/`outletSetDay` via `setDrainageOutlet` (`water-operations.ts` lines 745–763). (Note F5: the helper `setDrainageBlocked` itself remains a no-op.)
- **Resolved — prior F4 "reopen gain ignores the retained water".** `drainageTrafficabilityGain` now scales by `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts` lines 369–381) and `tileReopensField` caps reopen capacity by the live coefficient (lines 417–428).
- **New/renamed symbols verified:** `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` (lines 71–99, live in the tick at line 174) and `src/farmbench/engine/soil.ts#coverFractionForField` (lines 1383–1391, used by `runoffForField` and the field-weather settlement). Changed files from the remediation inventory (`agronomy-field-weather.ts`, `tile-drainage.ts`, `water-operations.ts`, `tools/registry/water-operations.ts`) were all source-verified.

**Still open from the prior report:** prior F1 → current F1, prior F2 → current F2, prior F3 → current F3, prior F5 → current F4.

## Verified working (no finding)

- `controlledDrainageRetention` is zero for a free outlet, grows with controlled-outlet age, and is bounded at 0.6 (`water-operations.ts` lines 794–807).
- The quarter-day flux is the sole soil-water writer; `tileDrainageForSoilWater` supplies the depth and `DRAINAGE_NIGHT` reports it once (`agronomy-field-weather.ts` lines 309–349).
- `get_field_status`, `get_drainage_risk` and `FieldObservation` expose outlet mode, blocked flag, design/effective coefficient, pond depth, soil water and trafficability (01-orientation.md).
- `workWindowGate` returns canonical `TRAFFICABILITY` with an enabling tool, consumed by work-order and harvest tools (04-reopening.md).
- `computeNav` folds harvested-lot value through the single NAV assembly (`scoring.ts` lines 1021–1038).
