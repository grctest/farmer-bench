# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/40-smoke-and-bees-farmer.md`, with fixed-seed
(`1`) engine/dispatcher probes. Evidence classes: `source-verified`,
`runtime-probed`, `doc-derived`.

## Resolved since the prior audit (re-verified this pass)

- **Smoke → forage → taint chain** is live: `settlementForageIndex` includes
  `smokeForageFactor` and is consumed by the apiary tick; `smokeTaintPct`
  accrues above 55 and downgrades `honeyGrade`; harvest settles the lot at the
  tainted grade. `runtime-probed`.
- **Climate-enabled work windows** are live: the climate system enables the
  seam (`weather.ts#createClimateSystem`), `workWindowForDay` produces a
  seeded smoke index, and `assessWorkWindow` yields `open/marginal/closed` and
  `SMOKE_RESTRICTED` at 55. `runtime-probed`.
- **Profitable smoke lens** is declared and priced: `smoke-and-bees-farmer`
  lot-grade counterfactual reports +72,000¢ NAV on seed 1. `runtime-probed`.
- **Grain-only `smoke_damaged`** confirmed with no honey equivalent (honey uses
  taint/grade). `source-verified`.

## Severity-ranked findings

### H-01 [High] Smoke taint is a permanent colony-level accumulator

**Where:** `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
(lines ~91–105); `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
(harvest map, ~275–335).

**Problem:** `smokeTaintPct` is raised every tick the smoke index is ≥ 55 even
when `colony.honeyKg === 0`, and harvest copies it to the lot while leaving the
colony value in place. With seed 1's uniform daily draw (182/365 restricted
days) a hive reaches 100% taint by ~day 120 and every later lot grades
`processing` (0.4×). Runtime: day-300 tick with zero honey raised taint
20 → 22.4; full-year live-smoke run ended at taint 100 (`processing`) vs
clean-air 0 (`A`/`B`).

**Fix:**

1. Gate accrual on honey presence:
   `if (smokeIndex >= smokeTaintOnsetIndex && colony.honeyKg > 0)`.
2. Make taint part of the honey stock, not a permanent colony attribute:
   in `harvestApiaryHoney`, multiply `entry.smokeTaintPct` by
   `(1 - harvestFraction)` (or reset when `colony.honeyKg` reaches 0), or store
   a per-stock `honeyTaintPct` and copy that into the lot.
3. Re-calibrate the smoke baseline (see M-04) so taint is escapable.

### M-01 [Medium] Wildfire-smoke events do not reliably raise the smoke index

**Where:** `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`
(`Math.max(today.smokeIndex, previous.smokeIndex)`), `#assessWorkWindow`
(local `WILDFIRE_SMOKE_WORK_INDEX`), `src/farmbench/engine/events.ts#createEventSystem`
(`triggered.some(...)` branch).

**Problem:** only a *naturally triggered* event bumps the cached smoke to 80,
and only on the trigger tick. `arm_disaster_campaign` events never get the
bump, and the Night carry copies the previous cached value instead of 80.
Runtime: armed `wildfire_smoke` on day 2 was active while `get_observation`
reported `smokeIndex: 1` and work windows `open`.

**Fix:** export `WILDFIRE_SMOKE_WORK_INDEX` from `work-windows.ts` and use it:
- in `advanceWorkWindowNight`, when `smokeActive`:
  `smokeIndex: Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX)`;
- in `createEventSystem`, treat any active `wildfire_smoke` in `state.events`
  (not just `triggered`) as active when raising the cached seam.

### M-02 [Medium] In-field pollination ignores smoke and drought

**Where:** `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`;
callers `src/farmbench/engine/agronomy.ts` (~1435, ~2303).

**Problem:** `canonicalPollinationFactor` calls `forageWeatherFactor`
(precipitation/temperature/wind only). A smoke-restricted day can zero honey
foraging while the flowering crop is credited full pollination service.

**Fix:** add `smokeIndex?` and `droughtSeverity?` to the input, and compute
flight from `settlementForageIndex({ weather, smokeIndex, droughtActive, droughtSeverity })`
with `blooming: true` (crop bloom remains separate). Pass the cached
`state.extendedSystems?.workWindow?.today?.smokeIndex` and the shared
`droughtActiveForState` / `droughtSeverityForState` from the `agronomy.ts`
flowering and harvest-completion call sites (they already have `state`).

### M-03 [Medium] `get_apiary_quality` hides the smoke driver and gates

**Where:** `src/farmbench/tools/registry/foundation.ts#apiaryQuality`.

**Problem:** the payload includes `smokeTaintPct` and a smoke-discounted
`forageIndex`, but no `smokeIndex`, `smokeRestrictIndex`, `workWindow`,
`forageGates`, `flyable`/`groundedReason`, so the agent cannot explain or
anticipate the smoke restriction from the apiary tool.

**Fix:** add these fields to each colony row:
- `smokeIndex: state.extendedSystems?.workWindow?.today.smokeIndex ?? null`
- `smokeRestrictIndex: SMOKE_RESTRICT_INDEX`
- `smokeTaintOnsetIndex: SMOKE_TAINT_ONSET_INDEX`
- `workWindow: { status, code, reasons, enablingTool }` from
  `assessWorkWindow(state, state.fields.some(f => f.trafficable))`
- `forageGates`, `flyable`, `groundedReason` from the `projection` already
  produced by `forageReadoutFor`.

### M-04 [Medium] Daily smoke index is an uncalibrated uniform draw

**Where:** `src/farmbench/engine/work-windows.ts#workWindowForDay`
(`uniform(seed, 'weather.ops', day, coordinate, 0)`).

**Problem:** 182 of 365 days on seed 1 are ≥55 (closed) and 69 are marginal;
the catalog says `wildfire_smoke` is 0.12/year. The baseline alone closes half
the year and saturates honey taint, turning the smoke lens into an always-on
penalty.

**Fix:** replace the flat uniform draw with a calibrated seasonal/episodic
process (e.g. low base probability + the event overlay at 80), or band the
uniform draw so `P(smoke ≥ 55)` matches the published annual hazard. Preserve
the deterministic `weather.ops` stream key so replays remain stable.

### M-05 [Medium] The taint alert does not name the mitigation tool

**Where:** `src/farmbench/engine/bees.ts#apiaryAlerts` (`apiary:smoke:` alert).

**Problem:** the alert says "cool, clean storage protects grade" but has no
`enablingTool`; the only state-changing mitigation is
`manage_bees action=clean_storage` (1,200¢, −25 points).

**Fix:** add `enablingTool: 'manage_bees action=clean_storage'` and mention
the published 25-point mitigation.

### L-01 [Low] Taint rounding is applied per tick, storage age per night

**Where:** `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`.

**Problem:** `smokeHoneyTaintRisk(smokeIndex, 1 / 4)` is called every tick, so
rounding is applied four times per day (smoke 80: 4 × 0.6 = 2.4 vs the 2.2
one-day function). Storage age (`advanceHoneyStorage`) advances only on Night
(`advanceDay: night && honeyPresent`), contradicting the "per tick" note.

**Fix:** move the taint increment and health debit to the Night branch using
`smokeHoneyTaintRisk(smokeIndex, 1)`; keep `advanceDay: night && honeyPresent`.

### L-02 [Low] Observation and `manage_work_windows` do not fold active events

**Where:** `src/farmbench/engine/observe-views.ts#projectWeatherView`;
`src/farmbench/tools/registry/work-windows.ts` (read action).

**Problem:** both call `assessWorkWindow` without `activeEvents`; the field
work block and scheduler pass them. Readouts can disagree with dispatch during
an active wildfire event.

**Fix:** pass `{ activeEvents: state.events, completedTick: state.clock.ticks }`
to `assessWorkWindow` in both paths, or have `assessWorkWindow` default to
`state.events` when options are omitted.

### L-03 [Low] Fresh session has no smoke readout until the seam exists

**Where:** `src/farmbench/engine/observe-views.ts#projectWeatherView`
(`state.extendedSystems?.workWindow === undefined ? {} : {...}`).

**Problem:** before the first tick or `manage_work_windows action=enable`, the
observation weather block emits no `smokeIndex`, and `get_apiary_quality` has
no fallback, so the agent sees a neutral window with no explanation.

**Fix:** when the seam is absent, publish `smokeIndex: null` (or 0) plus a
basis note (e.g. `smokeBasis: 'work-window seam not enabled'`), and have
`apiaryQuality` mirror it.

### L-04 [Low] Honey harvest is not work-window gated

**Where:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
(no `workWindowBlock` / `workWindowGate` call).

**Problem:** the person's goal ("curtail harvest during smoke") has no
mechanical effect: honey extraction is not gated by smoke, and because taint
accrues on the colony regardless of harvest timing (H-01), harvesting early or
late does not change the lot grade. The agent's only lever is
`clean_storage`.

**Fix:** decide the intended design. If extraction is indoor work, state that
explicitly in the tool description and surface the taint value in the harvest
preview; if smoke should gate apiary work, call `workWindowBlock(state, …,
'outdoor')` in `harvestApiaryHoney`. Fix H-01 first so timing matters.

### L-05 [Low] One-year apiary payback is thin

**Where:** `src/farmbench/catalog/data/apiary/apiary.json`
(`hive_value_cents: 25000`, `daily_nectar_flow_kg: 0.08`);
`src/farmbench/catalog/data/products/livestock.json` (`honey_extracted` 500¢/lb).

**Problem:** clean-year honey yield is ~6 kg/hive (~13 lb ≈ 6,600¢), so honey
alone does not repay a 25,000¢ hive in 365 days; smoke's effect on apiary NAV
is real but small relative to the farm.

**Fix (product decision):** review the hive-cost / nectar-flow / honey-price
relationship if the smoke lens is meant to be a material profit driver, or
treat it as a grade-quality lens (which it currently is, and which is
positive).

### I-01 [Info] Grain-only `smoke_damaged` confirmed

`src/farmbench/engine/bin-entry.ts#recordBinEntry` stamps `smoke_damaged` only
on grain-storage lots; honey uses `smokeTaintPct` → `honeyGrade`. No honey
equivalent is required.

## Suggested fix order

1. H-01 (taint accrual/clearance) — restores the decision loop.
2. M-04 (smoke calibration) — makes avoiding smoke possible.
3. M-01 / L-02 (wildfire overlay consistency) — joins the event model to the
   work-window readouts.
4. M-02 (pollination smoke/drought) — closes the last missing apiary link.
5. M-03 / M-05 / L-01 / L-03 / L-04 — readout and tooling polish.

## Implementation status

Implemented on 2026-12-30 against the current tree. Every finding is
implemented or an accepted design decision; no finding is partially
implemented or blocked.

| Finding | Severity | Status | Files/symbols | Targeted test evidence |
|---|---|---|---|---|
| H-01 / T-01 / P-01 | High | Implemented and verified | `engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` gates taint accrual on `colony.honeyKg > 0` and Night tick; `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` scales `smokeTaintPct` by `(1 - harvestFraction)` | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "smoke taint only accrues nightly while honey is present", "harvesting clears the colony taint with the extracted share" |
| M-01 / W-01 / E-01 | Medium | Implemented and verified | `engine/work-windows.ts#WILDFIRE_SMOKE_WORK_INDEX` exported; `#advanceWorkWindowNight` uses 80 instead of `previous.smokeIndex`; `#effectiveWorkWindowSmokeIndex` folds active events; `engine/events.ts#createEventSystem` checks active `wildfire_smoke` in `[...state.events, ...triggered]`; `events.ts#WILDFIRE_SMOKE_INDEX` aliases the one constant; `engine/bees.ts` reads the effective index | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "active wildfire event raises the effective smoke index over the seam", "observation folds an active wildfire event into the smoke readout"; `tests/unit/engine/a3-seed-rates.test.ts`: "an armed wildfire-smoke event closes the cached work window" passes |
| M-02 / F-01 | Medium | Implemented and verified | `engine/agronomy-field-weather.ts#canonicalPollinationFactor` accepts `smokeIndex?`/`droughtSeverity?` and multiplies `smokeForageFactor`/`droughtDesiccationFactor`; callers in `agronomy.ts` (3 sites), `crop-completion-harvest.ts#harvestPollinationValueFactor`, `tools/livestock/registry-apiary-contracts.ts`, `engine/observe-views.ts` pass the state-derived values | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "in-field pollination is curtailed by smoke and drought"; `bee-foraging-weather-readiness.test.ts` and `drought-heat-bloom-fixes.test.ts` pass |
| M-03 / T-02 / F-02 / O-01 | Medium | Implemented and verified | `tools/registry/foundation.ts#apiaryQuality` now publishes `smokeIndex`, `smokeBasis`, `smokeRestrictIndex`, `smokeTaintOnsetIndex` and `workWindow`, alongside the already-published `forageGates`/`flyable`/`groundedReason` | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "get_apiary_quality publishes the smoke driver and work-window gates" |
| M-04 / W-03 | Medium | Implemented and verified | `engine/work-windows.ts#workWindowForDay` maps the same deterministic `weather.ops` draw through calibrated bands (`SMOKE_RESTRICTED_DAY_SHARE` 0.05, `SMOKE_MARGINAL_DAY_SHARE` 0.20); seed 1 now has 19 restricted / 91 marginal days (was 182 / 69); 365-night unharvested taint reaches 43.2 not 100 | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "baseline smoke draw is calibrated and does not close half the year" |
| M-05 / T-03 | Low | Implemented and verified | `engine/bees.ts#apiaryAlerts` `apiary:smoke:` alert now carries `enablingTool: 'manage_bees action=clean_storage'` and names the 25-point mitigation | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "smoke taint alert names the clean-storage mitigation" |
| L-01 / T-04 | Low | Implemented and verified | `engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` calls `smokeHoneyTaintRisk(smokeIndex, 1)` and debits health once on the Night branch; storage age stays `advanceDay: night && honeyPresent` | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "smoke taint only accrues nightly while honey is present" |
| L-02 / W-02 / E-02 | Low | Implemented and verified | `engine/observe-views.ts#projectWeatherView` and `tools/registry/work-windows.ts` read branch pass `{ activeEvents: state.events, completedTick }` to `assessWorkWindow`; read data also publishes `smokeIndex`/`smokeRestrictIndex`/`smokeBasis` | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "observation folds an active wildfire event into the smoke readout" |
| L-03 / O-02 | Low | Implemented and verified | `projectWeatherView` and `apiaryQuality` publish `smokeIndex: null` plus `smokeBasis: 'work-window seam not enabled'` when the seam is absent | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "fresh observation publishes a null smoke index with a basis note" |
| L-04 | Low | Implemented and verified | `tools/livestock/apiary.ts` description documents extraction as indoor/not work-window gated; `manageBeesExtraction` and harvest results publish `smokeTaintPct`; H-01 makes harvest timing change the remaining colony taint | `tests/unit/engine/smoke-and-bees-environmental.test.ts`: "extraction quote surfaces the colony smoke taint", "harvesting clears the colony taint with the extracted share" |
| L-05 / P-02 | Low | Implemented (accepted design decision) | No catalog rebalance: the lens is retained as a grade-quality/consequence lens (documented in [README.md](README.md) and stage 07) | n/a (product decision) |
| B-01 / I-01 | Info | No change required | `engine/bin-entry.ts#recordBinEntry` remains grain-only `smoke_damaged`; honey uses `smokeTaintPct` → `honeyGrade` | source-verified |

Intentional deterministic-value shift: `workWindowForDay` now returns
calibrated smoke indices for every seed (seed 1 day 1: 42 → 19). This is the
calibration fix itself, not a golden drift; no golden/reference hashes were
regenerated.
