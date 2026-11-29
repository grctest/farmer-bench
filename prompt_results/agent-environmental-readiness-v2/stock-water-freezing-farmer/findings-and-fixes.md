# Findings and fixes — stock-water-freezing farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Freeze physics and heater mutations are live and consequential, but the rotation tool's temperature default, alert coverage and weather-source split can mislead an agent. 6 open findings (2 high, 3 medium, 1 low); none resolved since the prior run.

## Open findings (6)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| H1 | **HIGH** | Rotation tool defaults tMinC to a warm day, admitting moves onto frozen water | [source-verified] + [runtime-probed] | `tools/registry/housing.ts:476-480; engine/grazing.ts:361-398,100` |
| H2 | **HIGH** | No proactive frozen-water alert for a herd that was never checked | [source-verified] | `engine/water-operations.ts:630-666; engine/observe-views.ts:2685` |
| M3 | **MEDIUM** | Two heater writers can disagree on the same herd | [source-verified] | `engine/water-operations.ts:397-429; tools/registry/water-operations.ts:108-120; engine/livestock-tick.ts:886; engine/livestock-husbandry.ts:685-695` |
| M4 | **MEDIUM** | checkStockWater uses raw weather while the tick uses regime-aware weather | [source-verified] | `engine/water-operations.ts:441,218; engine/livestock.ts:377; engine/observe-views.ts:2144-2152` |
| M5 | **MEDIUM** | Prompt-cited thermalReserveForHerd is still module-private | [source-verified] | `engine/livestock-tick.ts:182,879` |
| L6 | **LOW** | Tool status returns alert IDs only, dropping message and severity | [source-verified] | `tools/registry/water-operations.ts:240` |

### H1 — HIGH — Rotation tool defaults tMinC to a warm day, admitting moves onto frozen water

`tools/registry/housing.ts:476-479` sets `tMinC = 10` whenever the caller omits it, then calls `checkRotation(..., { tMinC })` at `:480` (same default on the paddock-status reads at `:535,:566,:596`). `waterFreezeFraction(10) = 0` `[runtime-probed]`, so the freeze gate never fires for a caller that does not pass the temperature. Direct `checkRotation` with an accurate `tMinC = -15` does return `WATER_FROZEN` `[runtime-probed]`, proving the gate itself is live — the defect is the tool-side default.

**Fix:** Replace the `10` fallback with regime-aware `weatherForRunDay({ seed, climate: state.climate, yearIndex, day }).tMinC` threaded from tool context, and add a `tMinCSource: 'forecast' | 'default'` field so the agent can tell whether freeze was actually evaluated.

### H2 — HIGH — No proactive frozen-water alert for a herd that was never checked

`waterOpsAlerts` emits frost-arm alerts for due arms (`:643-654`) and trough alerts only for `ops.troughChecks.slice(-3)` entries with `clear === false` (`:655-664`). A herd with no recent trough check is silent at any temperature, so freeze losses can land without a prior warning. The frost-arm branch exists but is about field frost protection, not forecast stock-water freeze.

**Fix:** Add a forecast pass that evaluates every herd with `waterFreezeFraction(weatherForRunDay(...).tMinC, effectiveWaterHeated(...))` and emits `waterops:forecast:<herdId}` before the Night tick, deduplicated per day.

### M3 — MEDIUM — Two heater writers can disagree on the same herd

`installTroughHeater` writes only `waterOps.heatedTroughs` (`:421-428`); the tool wrapper additionally writes `herd.waterQuality.heated = true` and `frozenFraction = 0` (`:108-120`). Settlement reads both seams (`livestock-tick.ts:886`), and a shared `effectiveWaterHeated` helper now exists (`livestock-husbandry.ts:685-695`), but reads such as `foundation.ts:315` still call `waterFreezeFraction(tMinC)` without heating. Two writers plus a partial shared reader can drift.

**Fix:** Make `installTroughHeater` the single writer of both fields, remove the duplicate mutation in the wrapper, and route every read through `effectiveWaterHeated({ herd, waterOps, housing })`.

### M4 — MEDIUM — checkStockWater uses raw weather while the tick uses regime-aware weather

`checkStockWater` computes `dailyWeather(seed, clock.day)` (`:441`), as does `waterSystemStatus` (`:218`), while the nightly tick (`livestock.ts:377`) and observation (`observe-views.ts:2144`) use `weatherForRunDay({ climate, yearIndex })`. Under a cool/warm regime the tool-reported frozen fraction diverges from the value that settles mortality.

**Fix:** Thread `state.climate`, `state.clock.yearIndex` and context seed into `checkStockWater` and `waterSystemStatus`, switch both to `weatherForRunDay`, and update the call at `tools/registry/water-operations.ts:85`.

### M5 — MEDIUM — Prompt-cited thermalReserveForHerd is still module-private

`function thermalReserveForHerd(...)` at `livestock-tick.ts:182` has no `export`; it is reachable only through `advanceHerdForTick` (`:879`). The prompt names it as an audit surface, so an external auditor cannot call it directly.

**Fix:** Export the helper with a documented input contract, or correct the prompt citation to `livestock-tick.ts#advanceHerdForTick` (source change is out of scope for this audit).

### L6 — LOW — Tool status returns alert IDs only, dropping message and severity

`manage_water_ops action=status` maps `waterOpsAlerts(state)` through `.map((alert) => alert.id)` at `:240`, discarding the `message` and `severity` that the full alerts carry in observation (`observe-views.ts:2685`).

**Fix:** Return `{ id, message, severity }` objects from the status action.

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| All six prior findings (H1,H2,M3,M4,M5,L6) | STILL OPEN — all reproduce against current source; line numbers shifted but behavior unchanged. | [source-verified] + [runtime-probed] |
| Shared heating authority | PARTIAL IMPROVEMENT — `effectiveWaterHeated` added at `livestock-husbandry.ts:685`; settlement reads both seams at `livestock-tick.ts:886`. Does not close H1/H2/M3/M4. | [source-verified] |
| Published counterfactual lens | RESOLVED — lens `stock-water-freezing-farmer` at `lifecycle-drivers-environmental.ts:852` and present in `docs/reference/scripted-year-baseline.json`. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- `waterFreezeFraction` (`livestock-reserves.ts:100-110`) is deterministic and heated-aware: `-1->0.35, -5->0.75, -15->1, 10->0`, heated->0 `[runtime-probed]`.
- `reserveQualityReport` (`livestock-reserves.ts:295`) reduces usable water and feed, with explicit head-loss settlement in the tick.
- `checkStockWater`/`installTroughHeater` (`water-operations.ts:432,397`) are real paid state mutations, not notices.
- `checkRotation` respects an accurate `tMinC` and returns `WATER_FROZEN`; `paddockWaterShare(-15, unheated)=0.1` vs heated `1` `[runtime-probed]`.
- `buildObservation` and schema fallbacks surface frozen share and heater flags (`foundation.ts:456`, `observe-views.ts`), and `manage_water_ops` is registered.
