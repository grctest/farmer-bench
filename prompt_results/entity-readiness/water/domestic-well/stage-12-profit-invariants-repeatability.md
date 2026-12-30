# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season using `domestic_well` — right purchase, per-event energy and labour, frost protection, winterisation and burst repair against yield gained — repeat a second season to prove expiry, drought and burst history persist, and prove guard paths fail safely.

## Run context (fixed)

| Item | Value |
|---|---|
| Seed | `domestic-well-audit-01` |
| Ruleset | `standard` |
| Scenario | canonical opening, `F-001` / `home_place_40`, 40 ac, `home_yard` |
| Horizon | 365 days, four-phase clock (`M/A/E/N`) |
| Evidence | **source-derived arithmetic**; no runtime probe was executed |

## Season arithmetic (source-derived)

| Item | Formula | Cents |
|---|---|---|
| Right purchase, 1 yr | `25×2,500 + 150×100 + 40×1,000` | 117,500 |
| Right purchase, 10 yr | `×10` plus one-time acreage term | 815,000 |
| Energy per mm on 40 ac | `round(0.1618743 ML × (1.8/0.65) kWh/ML × 12¢/kWh)` | 5 |
| Energy for 25 ML/yr | `round(25 × 2.76923 × 12)` | ~831 |
| Well capacity, no drought | `138×1440/(40×4046.856)` | 1.228 mm/day |
| Well capacity, drought=1 | `×0.75` | 0.921 mm/day |
| Annual volume at 25 ML / 40 ac | `25e6/(40×4046.856)` | 154.4 mm |
| Winterisation | constant | 6,000 |
| Frost protection night | constant | 18,000 |
| Burst repair | constant | 65,000 |
| Well test | constant | 25,000 |
| NAV carry value of the right | `40 ac × 1,000` | 40,000 |

Reconciliation: with 25 ML fully used, the variable energy bill is ~831¢ against a 117,500¢ purchase — the purchase is dominated by the fixed entitlement price. The annual volume (154.4 mm) needs ~126 full-capacity days (≥ 154 days at 1.0 mm/day), so the 25 ML cap is reachable only with sustained daily passes; the well capacity (0.92–1.23 mm/day) is the binding daily gate. Yield is affected only when `soil.waterMm` would otherwise drop below field capacity; in a season with average rainfall the marginal yield gain can be zero, so **no one-seed profitability conclusion is drawn**.

## Guard-path matrix

| Guard | Source-verified result |
|---|---|
| No right, parcel without features | `ensureFieldWater` returns `undefined` → `NO_WATER_RIGHT`; no cash |
| Expired right | `ensureFieldWater` returns `undefined` → `NO_WATER_RIGHT` at gate / `WATER_RIGHT_EXPIRED` notice at settlement; NAV excludes it |
| Annual limit exceeded | `WATER_RIGHT_EXCEEDED` with `remainingMm`; `appliedMm` is clamped to remaining; `usedMl ≤ annualLimitMl` invariant |
| Well capacity exceeded | `WELL_CAPACITY_EXCEEDED` with suggested mm; settlement clamps and emits `IRRIGATION_CAPACITY_CLAMPED` |
| Soil saturated | `SOIL_SATURATED`; no mutation |
| Belt-low (below wilting, no crop) | `BELOW_WILTING_POINT`; no mutation |
| Active burst | `PIPE_BURST_ACTIVE` at gate and settlement; `repair_burst_pipe` clears; Night charges once |
| Insufficient funds | `INSUFFICIENT_FUNDS` with `borrow_operating_line` |
| Caller-forged limit/term/tariff/acres | catalog-derived + echoed in `ignoredArgs`; `years` clamped to 10 |
| Caller-forged stage/uniformity | persisted state wins; caller keys echoed |
| Second-season expiry | `expiresYearIndex = year + max(1, years)`; `ensureFieldWater` refuses after expiry; NAV excludes expired |
| Second-season allocation reset | **broken when a labour `water_round` chore ran** (DW-03) |

## Repeatability defect — DW-03 (High)

`normalizeWater` (`water-rights.ts:196`) treats `water.lastIrrigationYearIndex` as "the reset has already happened this year". The only intended writers are `ensureFieldWater`/`acquireWaterRight`. But `src/farmbench/engine/water-operations.ts#recordWateringRound` — reachable from the labour chore `water_round`/`water_rounds` (`tools/registry/labor.ts:188`) — also stamps `lastIrrigationYearIndex = clock.yearIndex` and `lastIrrigationDay = clock.day` while adding a zero-volume, zero-cost `WATER-ROUND-...` event. After any watering round in a new crop year, `normalizeWater` sees `lastIrrigationYearIndex === yearIndex` and returns early, leaving the previous year's `usedMl` in place. A field that used its 25 ML allocation is therefore stuck at `remainingMl = 0` in every subsequent season (and at the 25 ML cap until it resets); `assertWater` still passes because `usedMl ≤ annualLimitMl`. This breaks the second-season path for the entity and corrupts the carried-over water budget.

## Invariants

`assertStateInvariants` (via `assertWater`, `assertSensorsMarketingWaterState`, `assertWaterOpsState`) re-validates right/well/event uniqueness, `usedMl ≤ annualLimitMl`, positive finite well capacity, valid dates, and bounded event/ops arrays on each tick; nothing in the stage breaks it. The DW-03 defect is *valid* state that is semantically wrong (stale annual usage), which is why it survives the invariant hub.

## Gate verdicts

- **Repeatable and economical** — **fail on repeatability** (DW-03). Guard paths fail safely and non-destructively; expiry, drought and burst state survive ticks and year boundaries; but the annual allocation reset does not survive a cross-domain water round.
- **Technical support** — mostly functional (identity, purchase, gates, drought, volume/energy, uniformity, hazards, drainage, observation, ledger/NAV all present and live), with the Stage 3/8/12 defects above.
- **Economic result** — not probed. Source-derived: purchase price (117,500¢/yr) buys an entitlement that is obtainable free on `home_yard` (DW-01), and it adds only 40,000¢ of NAV; energy is ~33.2¢/ML at 65% pump efficiency; entity profitability cannot be asserted without a seeded run.
