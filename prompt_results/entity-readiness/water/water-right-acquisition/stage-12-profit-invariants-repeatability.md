# Stage 12 — Profit, invariants and repeatability

Scope: reconcile a fixed-seed 365-day season (right purchase, per-event energy, frost,
winterisation, burst repair) against yield gained; prove a second season persists
expiry/drought/burst; prove guard paths fail safely. Technical support and economics
reported separately.

## Evidence matrix

| Check | Exact source | Evidence | Pass |
|---|---|---|---|
| Water invariants | `state/invariants-sensing-marketing-water.ts#assertWater` (line 364): unique right/well ids, valid source type, `usedMl ≤ annualLimitMl`, `priorityYear`/`expiresYearIndex` valid years, well `capacityLpm > 0`, `pumpEfficiency` unit interval, `condition ≤ 100`, unique bounded events, event `costCents` safe integer ≥ 0 | source-verified | yes |
| Tick wiring | `runTick` → `agronomy.ts` quarter settlement → `agronomy-field-weather.ts` (drainage, frost, burst) → `applyBurstToField` + `settleAgronomyCharges` | source-verified | yes |
| Night water ops wiring | `advanceWaterOpsNight` called from `agronomy.ts:1294` and `labor-system.ts:578` | source-verified | yes |
| Year boundary | `normalizeWater` resets `usedMl` per right when `lastIrrigationYearIndex !== yearIndex`; expiry compared on `yearIndex` | source-verified | yes |
| Expiry persists and bites | `ensureFieldWater` returns `undefined` when `expiresYearIndex < yearIndex`; `applyIrrigateCompletion` maps to `WATER_RIGHT_EXPIRED` (`enablingTool: buy_water_right`) | source-verified | yes |
| Drought persists | `droughtSeverityForState` from active `events`, recomputed per call | source-verified | yes |
| Burst persists | `burstUntilDay` absolute day (`yearIndex*365+day+21`) and `burstCostPosted` persisted on field | source-verified | yes |
| Guard paths fail safely | no right / acreage / volume / well capacity / saturated soil / active burst all return before mutation | source-verified | yes |
| Scoring/NAV | `scoring.ts#scoreFarmRun` includes `waterRights` via `waterRightCapitalCents`; scored weight 0.7/1.0 in the published coefficients | source-verified | yes |
| Season economics | not executed — no fixed-seed run | not re-probed | no |

## Source-derived cost model (arithmetic only, not a viability result)

- Purchase: `annual_limit_ml × 2,500 × years + max_flow_lpm × 100 × years + field.acres × 1,000` cents.
  Example: 40-acre pivot field, `domestic_well` (25 ML, 150 LPM), `years=1` →
  `62,500 + 15,000 + 40,000 = 117,500c` ($1,175). `river_surface_right` (80 ML, 420 LPM)
  → `200,000 + 42,000 + 40,000 = 282,000c` ($2,820).
- Per-pass energy: `mm × acres × 4,046.8564224 / 1,000,000 × 1.8 / 0.65 × tariff`.
  For 20 mm on 40 acres at 12c/kWh ≈ `44.8 kWh × 12 ≈ 537c`; surface at 11c/kWh and
  `energy_kwh_per_ml = 0.9` ≈ half.
- Winterisation 6,000c vs burst 65,000c + 21 days out of service.
- Frost protection 18,000c per night; pivot service 6,000c.

These are source-verified formulas, not a fixed-seed outcome; no yield-gain reconciliation
was executed.

## Invariants and durability

- `assertStateInvariants` runs `assertWater` every state boundary, so an invalid expiry
  year, zero well capacity, over-limit usage or malformed event is rejected rather than
  persisted.
- `usedMl` increment at settlement is bounded by `remainingRightMm`, so the invariant
  `usedMl ≤ annualLimitMl + 1e-9` holds by construction.
- Persisted `winterisedYearIndex`, `burstUntilDay`, `burstCostPosted`, `pivotUniformityPct`
  and `drainage` all survive the tick and year boundary (the winterisation boolean is
  year-scoped via `winterisationStatus`).

## Repeatability and economics recommendation

Because no fixed-seed 365-day run was performed, the following remain **not verified**
and should be exercised in an authorised probe: (a) one-year and two-year right purchase
renewal across the `expiresYearIndex` boundary; (b) drought → surface cutoff → refusal →
recovery; (c) skip winterisation → cold snap → burst → repair → next-season clear. The
expiry boundary issue (WRA-04) must be settled before a repeatability claim is meaningful.

## Outcome

Technical support: high for the core loop; invariants are sound. Economic result:
**not verified** (source arithmetic only). Overall verdict at the entity level:
**Partially functional**.
