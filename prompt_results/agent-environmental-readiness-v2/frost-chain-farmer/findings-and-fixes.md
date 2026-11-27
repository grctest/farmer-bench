# Findings and fixes — frost-chain farmer (v2)

Original re-derivation from current `src/**`; no old findings copied. Seed-1 pure-function probes via `node` confirmed kill-threshold reachability. Full dispatcher probes were blocked by injected `EIO` on `bun` reads of `src/**` and a broken typebox path under `node`; no live model provider was used. Profit rests on `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| FR-01 | **High** | Arming has no forecast/target-night input; Night resolves the wrong night and applies 0.7–0.85 survival penalty even when no frost occurred. | 5,7 |
| FR-02 | **High** | Harvest-grade gate ignores `protectedBufferC`; a protected night de-risks the plant but not the grade. | 4 |
| FR-03 | Medium-High | `corn` omitted from `FROST_TENDER_CROPS`; both gates default to realized same-day low rather than a forecast. | 2,4 |
| FR-04 | Medium-High | Arming/structure caps enforced only as invariant crashes; protected yield uplift clipped by the [0,1] quality clamp. | 6 |
| FR-05 | Medium | `frost` event forces only −2 °C (graded injury, never kill); hardened winter-kill band is unreachable. | 3 |
| FR-06 | Medium | No frost-chain driver or armed-vs-control counterfactual; seed 1 remains unprofitable. | 7 |
| FR-07 | Low | Duplicate arming-cost constant; `frostRiskFlag` write-only; no frost arming/capacity fields in observations. | 1,5 |

**Counts:** Critical 0 · High 2 · Medium-High 2 · Medium 2 · Low 1.

---

## FR-01 — High — arming priced from the wrong night, no forecast input

- **Evidence:** `src/farmbench/engine/water-operations.ts:120-124` `armFrostProtection(state, fieldId, clock)` takes no forecast/target day; `src/farmbench/tools/registry/water-operations.ts:44-45` passes only `fieldId`; the record's `targetDay` is the arming day (`:148`). `advanceWaterOpsNight` resolves with `dailyWeather(seed, clock.day).tMinC` (`:179-183`) — the night just closed — while the guard applies to the next day (`agronomy.ts:1040-1057`). `frostProtectionOutcome` returns `survivalFactor` 0.7/0.85 (`water-rights.ts:834-844`), multiplied into `thermalQuality` unconditionally (`agronomy.ts:1204-1208`).
- **Why it blocks:** an agent cannot "arm ahead of a cold night" with the tools, and a warm-night arm is net-negative (15–30% quality haircut) because the survival penalty is applied without a frost trigger.
- **Fix:** add `forecastMinC`/`targetDay` to the engine function and tool, persist on `FrostArmRecord`, resolve against the target night's weather, and gate the `frostSurvivalFactor` multiplier on an actual cold night. Unify the two cost constants.

## FR-02 — High — harvest-grade gate ignores protection

- **Evidence:** `weather.ts#frostHarvestGate` (`:1082`) accepts `protectedBufferC`, but `src/farmbench/tools/registry-work-order-harvest.ts:228-234` passes only `cropId`, `forecastMinC`, `override`; the settlement haircut is a flat `1 - qualityRisk` (`crop-completion.ts:1013-1032`).
- **Why it blocks:** the persona's chain ("arming protects grade") breaks at settlement; an agent that arms correctly gets no harvest-grade credit.
- **Fix:** pass `frostBufferC(field)` and a guard credit into `frostHarvestGate` and report `effectiveForecastMinC` in the `FROST_RISK` result; add a settled-value protected-vs-unprotected test.

## FR-03 — Medium-High — tender list and forecast defaults

- **Evidence:** `water-rights.ts#FROST_TENDER_CROPS` (`:762-766`) omits `corn`; `registry-work-order-planting.ts:793-802` and `registry-work-order-harvest.ts:219-227` substitute `dailyWeather(seed, state.clock.day).tMinC` when the agent omits `forecastMinC`; `failedStandRisk` is returned but not persisted.
- **Why it blocks:** full-season corn is ungated, the "forecast" the agent should act on is realized weather, and override consequences are unauditable.
- **Fix:** add `corn`, wire the default to `Observation.water.winterisation.forecastMinC`/`forecastWeatherWithConfidence`, and persist override risk on the stand.

## FR-04 — Medium-High — capacity and buffer bound gaps

- **Evidence:** `frostArms` unbounded in `armFrostProtection` (`water-operations.ts:161`), capped only by `invariants-extra.ts:916` (`> 24`); `MAX_PROTECTED_STRUCTURES` (`protected-cultivation.ts:58`) checked only at `invariants-extra.ts:151-152`, not in `buildProtectedStructure`; `protectedYieldFactor` 1.06–1.35 (`:126-131`) multiplied into `physicalQualityRaw` then clamped to [0,1] (`agronomy.ts:1000-1003`).
- **Why it blocks:** "work within protection capacity" has no user-facing constraint (a 25th arm/21st structure crashes), and the advertised yield uplift is largely cosmetic near full quality.
- **Fix:** add real rejection paths with caps and capacity in `Observation.capacity`; apply the uplift after the clamp or as a separate harvest yield factor.

## FR-05 — Medium — event-driven kill and hardened band

- **Evidence:** `agronomy-field-weather.ts:68-70` sets `frostKillMinC = min(tMin, -2)` on a frost event; `frostKillFactor(tender, -2, false) = 0.33` (probe), so the event itself never kills. Hardened crops use hardiness −5 with slope 12 (`agronomy.ts:172-183,221`), needing ≤ −17 °C.
- **Why it blocks:** stand kill relies on incidental natural extremes (reachable: seed-1 min −10.9 °C, 92 days ≤ −3 °C), not on the forecastable frost event the persona manages; winter-kill is inert.
- **Fix:** scale the event's forced low by severity so tender tissue can be killed on an event night; recalibrate or retire the hardened path.

## FR-06 — Medium — no frost scenario/counterfactual

- **Evidence:** no frost id in `src/farmbench/runner/lifecycle-drivers.ts` or `scenario-library.ts:64-205`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no protection lens; reference seed 1 profit −470,673 cents.
- **Why it blocks:** no published evidence that frost chaining beats naive planting; seed 1 cannot profit.
- **Fix:** add a `frost_chain_response` driver with an armed-vs-control NAV assertion after FR-01/FR-02 land.

## FR-07 — Low — duplicate cost, write-only flag, missing observation fields

- **Evidence:** `FROST_PROTECTION_COST_CENTS` (`water-operations.ts:25`) duplicates `frostProtectionOutcome.costCents` (`water-rights.ts:843`, unread); `frostRiskFlag` is written by planting/harvest tools but only read by its declaration/invariant; `FieldObservation` (`observe.ts:124-183`) has no arming/buffer/capacity fields.
- **Why it blocks:** the agent cannot confirm arming from the compact observation; maintenance risk from two cost sources.
- **Fix:** unify constants, surface or delete the flag, add `frostArmed`/`protectedBufferC`/`frostCapacity` to `FieldObservation`.

---

## Resolved since the prior audit (verified in current source)

- Kill threshold is reachable: tender slope reduced from 6 to 3 (`timing-curves.ts:221`) and seed-1 tMin reaches −10.9 °C.
- Graded frost damage now multiplies `thermalQuality` (`agronomy.ts:1059,1204-1208`) instead of being discarded.
- `frostBufferC` is credited in both kill and planting gates (`agronomy.ts:1055-1057`; `registry-work-order-planting.ts:798-802`).
- Planting/harvest gates block with `FROST_RISK` and expose `forecastMinC`/`frostOverride` in fallback schemas (`registry-work-order-planting.ts:803-822`; `registry-work-order-harvest.ts:228-247`).
- `armFrostProtection`/`advanceWaterOpsNight` mutate and settle real state (`water-operations.ts:120-213`); Night pass runs for owner-only farms.
- Frost damage and a freeze forecast are observable (`observe.ts:968-976`, `observe-views.ts:1289-1291`, `observe-alerts.ts:837-844`).
- Reference seeds 2–3 are profitable (prior audit had all seeds ~−$50k).

## Recommended fix order

1. **FR-01** — add forecast/target-day arming and stop the unconditional survival penalty; the chain is misleading until then.
2. **FR-02** — credit protection in the harvest-grade gate.
3. **FR-03** — `corn` coverage and forecast-derived gates.
4. **FR-04** — real capacity rejections and non-clipped uplift.
5. **FR-05** — event-driven kill/hardened calibration.
6. **FR-06, FR-07** — publish the counterfactual and clean observations/constants; re-probe with a seed-1 dispatcher run when `EIO` clears.
