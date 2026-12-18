# Water-right acquisition and feasibility (`WR-<fieldId>` / `WELL-<fieldId>`) — source-verified audit

Prompt: `prompts/plan-prompt/water-03-water-right-acquisition.md`.
Audit mode: **source-only** (no test commands, no dispatcher probe, no live model provider, no source/doc edits).

## Overall verdict

**Partially functional**

| Axis | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | The purchase/expiry/feasibility/settlement mechanics are live and source-verified, but a free non-expiring default right on every irrigable parcel lets a correct agent irrigate the opening field without ever calling `buy_water_right`. |
| Technical support | **Partially functional** | Right pricing, expiry, all seven rejection codes, drought cuts, energy/stage weighting, hazards, setbacks, drainage, ledger and invariants are wired; acquisition itself is bypassable and two advisory capacity paths misreport surface drought. |
| Economic viability | **Not verifiable** | No authorized fixed-seed 365-day run; catalog water rows are `estimate`/`low`, and no runtime probe was performed. |

## Persona / evidence record

- Fixed seed: **`3`** (recorded only; no runtime probe executed).
- Ruleset: **default / standard** (no override flags).
- Opening scenario: **`standard`** — `buildStartingState`, one leased 40-acre field `F-001` on `home_place_40` with `parcelFeatures: ['home_yard', 'shed', 'hopper']`; no `water` seam in the opening state.
- Horizon: **365 days** (one crop year, day 1–365).
- Evidence classes used: **source-verified** for every stage claim and finding; **historical** only for the prior report and prompt caveats (cross-checked, never used to establish current status); **committed-artifact** and **runtime-probed** = none.

Runtime behavior was **not re-probed** (no operator authorization for a fixed-seed dispatcher probe); all conclusions are static file/symbol evidence.

## Documents

- [stage-1-identity-and-acquisition.md](stage-1-identity-and-acquisition.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Source anchors

`src/farmbench/catalog/water.ts#selectWaterSource` · `src/farmbench/catalog/data/water/water.json` · `src/farmbench/engine/water-rights.ts#acquireWaterRight` · `#ensureFieldWater` · `#checkIrrigationFeasibility` · `#wellCapacityMm` · `#applyIrrigateCompletion` · `src/farmbench/tools/registry/water.ts#waterToolEntries` · `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` · `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` · `src/farmbench/engine/scenario.ts#buildStartingState`.

## Findings summary

1. **WRA-1 (High)** — a free, non-expiring default right/well is lazily granted on every parcel with `irrigation_pivot`/`home_yard` (including the opening `F-001`), so `buy_water_right` acquisition is bypassable.
2. **WRA-2 (Medium)** — two advisory capacity readouts call `wellCapacityMm` without the right's `sourceType`, so a surface right under drought is displayed with the well 25% cut instead of the surface cutoff.
3. **WRA-3 (Medium)** — a queued `winterise_irrigation` can post the 6,000¢ fee more than once before completion stamps the field.
4. **WRA-4 (Low)** — right expiry/acres are absent from `fieldWaterBudgetView` and there is no expiry deadline row; they are only visible via `get_water_status`/`fieldDecisionProjection`.
5. **WRA-5 (Low)** — `get_water_status` handler reads `plannedMm`/`plannedAcres` that its generated read-tool schema does not advertise.
6. **WRA-6 (Low)** — the reclaimed-source drought branch is unreachable (no reclaimed row in `water.json`) and the engine fallback uses a 25% cut instead of the published 10%.

## Resolved since prior audit (do not re-report as open)

- **Prior WATER-B / prompt WRA-02** (re-purchase resets usage): **resolved** — `water-rights.ts#acquireWaterRight` now sets `usedMl: Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl)` (line 330).
- **Prior WATER-C / prompt WRA-03** (surface drought cutoff not applied at feasibility/settlement): **resolved** — `wellCapacityMm` applies `droughtAvailabilityForSource(..., right.sourceType)`, and the order-time gate passes `droughtSeverityForState(state)` while settlement passes the same authority.
- **Prompt WRA-01** (expiry not observable): **resolved as observability** — `get_water_status` returns the full persisted rights (incl. `expiresYearIndex`/`acres`) and `fieldDecisionProjection.waterService` publishes `expiresYearIndex`; residual deadline/budget-view gap is WRA-4 (Low).
- **RESOLVED-5/6**: `IRRIGATION_CAPACITY_CLAMPED` notice reports requested vs deliverable mm (line 1830); caller capacity regressions are refused with `allowCapacityRegression`.
- **WF-02**: `set_field_setbacks#withFieldSetbacks` writes bounded feature distances and `fieldWaterSetbackCheck` consumes them at order time and settlement.
- **Tariff overrides**: `buy_water_right` echoes `energyCostCentsPerKwh` in `ignoredArgs`; settlement echoes water caller keys in `WATER_CALLER_INPUT_IGNORED`.
- **`fieldWaterBudgetView`** has a live caller (`tools/registry/observability.ts:635`), so it is a live advisory reader, not an orphan.
