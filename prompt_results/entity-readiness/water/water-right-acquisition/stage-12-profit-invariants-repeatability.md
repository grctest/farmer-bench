# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional** technically; **Not verifiable** economically · Evidence class: **source-verified; runtime not re-probed**.

Guard paths fail safely and state survives a tick/year boundary by construction (`runTick` re-validates invariants; `normalizeWater` resets annual use once per year). But the free default right (WRA-1), the advisory drought drift (WRA-2) and the potential duplicate winterisation posting (WRA-3) prevent a clean source-only proof of a single-right 365-day reconciliation, and no authorized fixed-seed run exists to establish economics.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Tick re-validates invariants | `tick.ts#runTick:105-118` | source-verified |
| Yearly usage reset once | `water-rights.ts#normalizeWater:196-213` | source-verified |
| Expiry enforcement across years | `water-rights.ts#ensureFieldWater:279-284`, `applyIrrigateCompletion:1769-1795` | source-verified |
| Guard paths safe (no right/limit/capacity/saturated/burst) | `checkIrrigationFeasibility:718-859` | source-verified |
| Catalog provenance estimate/low | `catalog/data/water/water.json` provenance rows | source-verified |
| No runtime probe | operator constraint; this report | source-verified (process) |

## Complete trace

- **Public tool/action + schema**: full water surface (`get_water_status`, `buy_water_right`, `test_well`, `set_field_setbacks`, `irrigate_field`, `schedule_irrigation`, `manage_water_ops`, `winterise_irrigation`, `repair_burst_pipe`, `inspect_pivot`).
- **Registration/availability**: verified one registration each via `TOOL_BY_NAME` duplicate guard.
- **Handler & engine mutation**: traced in Stages 1–11; right purchase, per-event energy/labour, frost protection, winterisation and burst repair all reach persisted state.
- **Scheduler/Night caller**: `runTick` canonical 16-system order; `advanceWaterOpsNight` in labor Night pass; scheduler completion for work orders.
- **Persisted state/invariants**: rights/wells/events, field water + hazard stamps, waterOps arms; `assertSensingMarketingWaterState`, `assertWaterOpsState`, summary tier every tick.
- **Observation/alert**: rejection codes, notices, deadlines, waterService advisory projection.
- **Ledger/NAV settlement**: purchases and per-event costs post through `postLedgerEntry`; NAV reads cash/obligations via `computeNav`.
- **Exact source symbol**: `tick.ts#runTick`, `water-rights.ts#normalizeWater`, `#ensureFieldWater`, `scenario.ts#buildStartingState`.

## Technical support

Partially functional. Repeatability is structurally supported (expiry, yearly reset, persisted burst/hazard history), but the acquisition gate is bypassable (WRA-1) and two readouts misreport surface drought (WRA-2). A source-only audit cannot prove that a dispatcher path succeeds; it can only establish these defects.

## Economic viability

Not verifiable. No fixed-seed 365-day run was authorized or performed; the only committed artifacts are catalog rows marked `estimate`/`low`. Generic reference profitability does not establish entity profitability for `WR-<fieldId>` / `WELL-<fieldId>`.

## Regression guard paths (source-derived, not runtime-probed)

- No right on a non-irrigable parcel → `NO_WATER_RIGHT` via `ensureFieldWater` returning `undefined`.
- Exceeded annual volume → `WATER_RIGHT_EXCEEDED`; exceeded acres → `WATER_RIGHT_ACREAGE_EXCEEDED`.
- Well capacity (incl. drought) → `WELL_CAPACITY_EXCEEDED` with `suggestedMm`.
- Saturated soil → `SOIL_SATURATED`; bare below-wilting field → `BELOW_WILTING_POINT`.
- Active burst → `PIPE_BURST_ACTIVE` naming `repair_burst_pipe`.
