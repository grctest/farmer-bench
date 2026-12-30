# Findings and fixes

Severity-ranked findings for `prompts/environmental-prompts/49-storm-tile-blowout-farmer.md`,
re-derived from the current tree and the fixed-seed probes on 2026-12-28.
Evidence classes: `source-verified` (code read) and `runtime-probed` (seed 5, see `probes/`).

---

## [High] F1 — The storm-blowout loop is inert on seed 1 (and seeds 4/8/9)

**Where:** `src/farmbench/engine/tile-drainage.ts:610-621` (`STORM_RAIN_MM = 25`,
`STORM_WIND_MS = 15`, `isBlowoutStormNight`); nightly caller
`src/farmbench/engine/agronomy-field-weather.ts:164-240`.

**Evidence:** full-year `weatherForRunDay` for seed 1 has `maxRain 11.0 mm` and
`maxWind 12.5 m/s`, so `isBlowoutStormNight` is false on all 365 nights and
`stormTileBlowoutProbability` returns 0. Seeds 4, 8, 9 are the same; the 15 m/s wind gate
is never reached on seeds 1–10 (max 12.5). Even on storm-active seeds the expected
blowout count is ~0.6–1.1 per field-season and the once-per-season cooldown caps it at 1.

**Impact:** the prompt's own recipe (`--seed 1`) never exercises blowout, repair or
storm erosion. The lens is silently unobservable for the default audit seed.

**Fix:**
- Re-calibrate `STORM_RAIN_MM` / `STORM_WIND_MS` against the generator distribution
  (e.g. use a per-day/seasonal percentile rather than a fixed 25 mm / 15 m/s), or gate on
  `precipMm >= max(20, 95th percentile)` and/or lower the wind gate to the generator tail.
- Add an acceptance test that a documented seed produces at least one storm night and one
  blowout in 365 days (e.g. seed 5 fires on day 211 and seed 10 has 10 storm nights).
- Update `prompts/environmental-prompts/49-storm-tile-blowout-farmer.md` to use a
  storm-active seed (5 or 10) or state the multi-seed expectation.

---

## [High] F2 — The documented `repair_tile` work order is never created; the work-order effect path is dead

**Where:** `lat.md/weather.md:39` claims the blowout "queues a `repair_tile` work order
built with `planOperation` and `createWorkOrder`". The blowout block in
`src/farmbench/engine/agronomy-field-weather.ts:164-240` only pushes a `TILE_BLOWOUT`
notice and never calls `createWorkOrder`/`planOperation`; `repairOrders` is only populated
for burst pipes. Consumers exist (`src/farmbench/engine/crop-completion.ts:1762`,
`src/farmbench/engine/crop-interventions.ts:178`,
`src/farmbench/engine/crop-operations.ts:1667`, type at
`src/farmbench/engine/scheduler/work-orders.ts:333`) but no producer does.

**Evidence:** grep for `kind: 'repair_tile'` across `src/` returns only the type,
completion/validation consumers and the tool handler's bound-order lookup. The existing
unit test `tests/unit/engine/c2-wiring.test.ts` C2-01 expects a repair order and currently
fails earlier at its day-92 probability assertion (`expect(roll).toBeLessThan(probability)`
→ `0.205 < 0`, i.e. probability is now 0 because day 92 is not a qualifying storm night).

**Impact:** the agent gets an alert and a notice naming `repair_tile` (which is enough to
act), but the documented scheduling path does not exist; the `repairPending` guard in the
nightly block is dead; a test is red.

**Fix:**
- In `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts`, the
  `if (probability > 0 && roll < probability)` block) build the order with
  `planOperation` + `createWorkOrder` and push it to `repairOrders`; OR delete the claim
  from `lat.md/weather.md:39` and remove the dead `repair_tile` branch in
  `applyCropWorkOrderCompletion` / `applyCropWorkOrderCompletion` dispatch.
- Update `tests/unit/engine/c2-wiring.test.ts:69-120` to use a qualifying storm night and
  re-pin the expected repair order/cost.

---

## [Medium] F3 — Risk readouts disagree with the nightly roll

**Where:**
- `src/farmbench/tools/registry/observability.ts:2618-2624` (`get_drainage_risk`) calls
  `blowoutProbabilityForField({ field, rainMm, yearIndex })` **without** `storm: true` →
  base `tileBlowoutProbability` with a 0.01 floor.
- `src/farmbench/tools/registry/infrastructure.ts:1060-1120` (`get_drainage_status`)
  computes with **regional** `weatherForRunDay`, omits `yearsSinceInstall`, and does not
  check `tileBlowoutCooldownActive`.

**Evidence (seed 5):**
- after dry nights the `get_drainage_risk` read reported 0.018–0.035 while
  `get_drainage_status` reported 0;
- on day 211 the status read reported 0.1326 while the field-local roll probability was
  0.144;
- after repairing the day-211 blowout, a later storm night would still show nonzero odds
  although `tileBlowoutCooldownActive` skips the roll.

**Fix:** factor one helper in `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`
(or a new `nightlyBlowoutRisk`), have it apply field-local weather, age, cooldown and
`tileBlowout` (return 0 when blown), and call it from both tools. At minimum add
`storm: true`, `yearsSinceInstall` and the cooldown check in both reads.

---

## [Medium] F4 — `install_tile` gives the caller a max-design tile and 100% waterway at the flat price

**Where:** `src/farmbench/tools/registry/field-work.ts:1422+` accepts caller
`drainageCoefficientMmPerDay` (bounds 1..50), `spacingM`, `depthM`, `tileCondition`,
`waterwayCondition`, `waterwayFraction`, `wetSpotFraction`. Cost is
`tileInstallationCostCents(field.acres, system)` (line ~1583), which reads only
`system.installCostCentsPerAcre` (95,000; not caller-overridable).

**Evidence:** `install_tile` with `drainageCoefficientMmPerDay: 50` costs the same
3,800,000 c for 40 acres as the 12 mm/day default while giving 4.17× the drainage capacity
(and `fieldTileValueCents` still books installCost only). `waterwayFraction: 1` makes
`waterwaySedimentLossKgHa` exposure `1 - 1*condition = 0` (zero sediment) and
`waterwayConveyanceShare` = 1, exceeding the slope-derived cap of 0.25
(`WATERWAY_FRACTION_MAX`, `tile-drainage.ts:172`). `tileCondition`/`waterwayCondition`
upper bound is 1 (no direct profit), but geometry and design are underpriced.

**Fix:**
- Scale `installCostCentsPerAcre` with design capacity in `tileInstallationCostCents`
  (or reject caller design overrides and always use `DEFAULT_TILE_SYSTEM`), and clamp
  `waterwayFraction`/`wetSpotFraction` to the `derivedDrainageGeometry` max or charge an
  engineering survey fee for overrides.
- Refuse caller `tileCondition`/`waterwayCondition` on install (always 1) — a new system
  should not be installable pre-worn.

---

## [Medium] F5 — Annual tile-condition decay is cancelled by the day-1 upkeep

**Where:** `src/farmbench/engine/automation.ts:334-410` (`advanceDrainageNight`):
`years: clock.day === 1 ? 1 : 0` applies `TILE_CONDITION_DECAY_PER_YEAR` (0.015), then
`upkeep(condition) = min(1, condition + TILE_CONDITION_DECAY_PER_YEAR)` on day 1 adds the
same 0.015 back. Net condition change = 0.

**Evidence (source):** `drainageNightEffects` → `decayTileCondition(field, years)` then
`upkeptTile = upkeep(effects.decayed.tileCondition)`; on non-day-1 nights `years = 0`, so
nothing decays either. The day-1 drainage maintenance cash charge still posts.

**Impact:** the "Annual tile-condition wear from roots, silt and traffic" seam is inert; a
never-blown tile stays at 100% forever while its blowout risk still ages.

**Fix:** drop the `upkeep` add-back on the condition seam (keep the maintenance charge),
or make it a partial offset (e.g. 0.005) so condition visibly declines; add a regression
test that a 1-year no-blowout run leaves `tileCondition < 1`.

---

## [Low] F6 — `get_drainage_risk` shows a nonzero blowout probability while the tile is blown out

**Where:** `src/farmbench/tools/registry/observability.ts:2618-2624`.

**Evidence (seed 5, day 211):** after the blowout, `get_drainage_risk` returned
`blowoutProbability: 0.1` while `get_drainage_status` returned 0.

**Fix:** short-circuit to 0 when `drainage.tileBlowout === true` (same helper as F3).

---

## [Low] F7 — Per-event waterway sediment is tiny next to the annual erosion term

**Where:** `src/farmbench/engine/tile-drainage.ts:774-820` and settlement
`src/farmbench/engine/agronomy.ts:1548-1575`.

**Evidence (seed 5, day 211, 44.7 mm rain):** sound vs blown waterway changed N by
0.0045 kg/ha, P by 0.0031, K by 0.016, OM by 0.00026 — versus an annual erosion rate of
1595.8 kg/ha/yr (~4.37 kg/ha/day). The settlement is real but economically negligible per
storm. Also `waterwaySedimentKgHa` only fires when `tileInstalled` (line 1549).

**Fix:** decouple waterway sediment from `tileInstalled`, raise the storm-sediment
coefficient, and persist/publish the settled `nightlySoilLossKgHa` split on the field
observation so the agent can see the realized debit.

---

## [Low] F8 — `get_drainage_status` omits `tileBlowoutDetail` and the 90% post-repair ceiling

**Where:** `src/farmbench/tools/registry/infrastructure.ts:1033-1140` and
`src/farmbench/engine/tile-drainage.ts:737-750`.

**Evidence:** the blowout detail (cause, before/after capacity, repair cost, day) is
persisted on the field and readable via `get_field_status`'s whole `drainage` object, but
not in `get_drainage_status`. `repairTileBlowout` restores `tileCondition` to
`max(0.9, prior)`, so a repaired tile is 90% (10.8 mm/day), which is not stated in the
tool description or the docs.

**Fix:** include `tileBlowoutDetail` and an `enablingArgs` hint in the status row; state
the 90% ceiling in the tool description and `lat.md/land-water.md#Drainage`.

---

## Prior-pass caveats re-checked

| Caveat | Current status |
|---|---|
| "direct repair can charge twice" | **Not reproducible.** `repair_tile` posts one ledger entry and completes any bound pending order with `repairCostCents: 0` (`infrastructure.ts:1185-1220`); no work order is auto-created. |
| "repair never restores the waterway" | **Resolved.** `repairTileBlowout` sets `waterwayCondition = max(0.9, prior)` (`tile-drainage.ts:744-748`). |
| "the profit lens prices soil fertility" | **Confirmed and intended.** `soilQualityCents` (`scoring.ts:606-652`) is in NAV; sediment debits therefore hit NAV. Not a bug. |
| "sediment-loss finding is resolved" | **Confirmed.** `agronomy.ts:1548-1575` consumes `waterwaySedimentLossForField` and debits soil (`applyErosionSoilDebit`). |

---

## Implementation status

All eight findings were implemented at the root cause on 2026-12-30.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 — storm gate unreachable | High | **Implemented and verified** | `src/farmbench/engine/tile-drainage.ts` (`STORM_RAIN_MM`, `STORM_WIND_MS` exported, wind gate 12 m/s); `src/farmbench/engine/agronomy-field-weather.ts` (`nightlyBlowoutRisk` suppresses wind under drought); `tests/unit/engine/storm-tile-blowout-readiness.test.ts`; prompt seed note | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` — "storm gate is reachable… and a documented seed fires" pass; seed 1 fires on day 64, seed 5 on day 211 |
| F2 — repair_tile work order never queued | High | **Implemented and verified** | `src/farmbench/engine/agronomy-field-weather.ts` (`settleFieldWeatherAndSoil` pushes `WO-TILE-…` via `planOperation` + `createWorkOrder`); `src/farmbench/engine/scheduler/work-orders.ts` (`WORK_ORDER_OPERATIONS` includes `repair_tile`); `tests/unit/engine/c2-wiring.test.ts` C2-01 dynamic storm day | `bun test tests/unit/engine/c2-wiring.test.ts` — C2-01 pass; new readiness test asserts `operation: 'repair_tile'` and 90% repair restoration |
| F3 — readouts disagree with nightly roll | Medium | **Implemented and verified** | `src/farmbench/engine/agronomy-field-weather.ts#nightlyBlowoutRisk`; `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`; `src/farmbench/tools/registry/observability.ts#get_drainage_risk` | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` — risk parity, cooldown and blown-state cases pass; `bun test tests/infrastructure-observation.test.ts` blowout-probability cases pass |
| F4 — install_tile lets caller buy max design/geometry/pre-worn | Medium | **Implemented and verified** | `src/farmbench/tools/registry/field-work.ts` (`install_tile` rejects over-max waterway/wet-spot fractions and condition overrides; design-scaled cost retained); `src/farmbench/engine/tile-drainage.ts` (`WATERWAY_FRACTION_MAX`, `WET_SPOT_FRACTION_MAX`, `installTile` clamp) | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` install case pass; `bun test tests/unit/backlog-agent1-land-production.test.ts` TD-01 pass; `bun test tests/unit/engine/controlled-drainage-remediation.test.ts` pricing test pass |
| F5 — day-1 upkeep cancels annual decay | Medium | **Implemented and verified** | `src/farmbench/engine/automation.ts#advanceDrainageNight` (removed condition upkeep add-back; maintenance charge retained) | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` — "day-1 upkeep no longer cancels annual tile-condition decay" pass |
| F6 — nonzero blowout odds while blown out | Low | **Implemented and verified** | `src/farmbench/engine/agronomy-field-weather.ts` (`blowoutProbabilityForField` / `nightlyBlowoutRisk` short-circuit on `tileBlowout`) | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` — blown-state status and risk both return 0 |
| F7 — tiny storm sediment / tile-gated / unpublished | Low | **Implemented and verified** | `src/farmbench/engine/tile-drainage.ts` (`WATERWAY_SEDIMENT_COEFFICIENT = 6`); `src/farmbench/engine/agronomy.ts` (derived waterway geometry when no tile record; persists `lastNightlySoilLoss`); `src/farmbench/engine/state/field-state.ts`; `src/farmbench/engine/observe-views.ts`; `observability.ts` | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` — "waterway sediment settles without tile and publishes lastNightlySoilLoss" pass |
| F8 — status omits blowout detail and 90% ceiling | Low | **Implemented and verified** | `src/farmbench/tools/registry/infrastructure.ts` (`get_drainage_status` row publishes `tileBlowoutDetail` + `enablingArgs`; descriptions state 90%); `lat.md/land-water.md#Drainage` updated | `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` — "get_drainage_status publishes blowout detail and enabling args" pass |

No blockers. Unrelated pre-existing failures observed and left untouched: `tests/unit/engine/c2-wiring.test.ts` C2-02 clock-invariant assertion, `tests/infrastructure-observation.test.ts` asset `daysUntilDue` projection, `tests/unit/engine/p2-environmental-observability.test.ts` `apiaryRules` fixture, and `tests/unit/engine/controlled-drainage-remediation.test.ts` shipped-seed wetness case.

