# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree,
including fixed-seed (`1`) runtime probes of the engine and dispatcher. No
live model provider was used.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/work-windows.ts#workWindowForDay` | yes | yes | yes | 5 |
| `src/farmbench/engine/work-windows.ts#assessWorkWindow` | yes | yes | yes | 15 |
| `src/farmbench/engine/work-windows.ts#SMOKE_RESTRICT_INDEX` | yes | yes | yes | 5 |
| `src/farmbench/engine/events.ts#createEventSystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/apiary-quality.ts#smokeHoneyTaintRisk` | yes | yes | yes | 3 |
| `src/farmbench/engine/apiary-quality.ts#smokeForageFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/apiary-quality.ts#settlementForageIndex` | yes | yes | yes | 8 |
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | 26 |
| `src/farmbench/engine/apiary-quality.ts#forageIndex` | yes | yes | yes | 12 |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | yes | 2 |
| `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` | yes | yes | yes | 11 |
| `src/farmbench/engine/bin-entry.ts#recordBinEntry` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/observe-views.ts#projectWeatherView` | yes | yes | no (internal) | 6 |
| `src/farmbench/tools/registry/foundation.ts#apiaryQuality` | yes | yes | no (internal) | 2 |
| `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` | yes | yes | yes | 2 |

All prompt-cited anchors resolve and have production callers; no dead
prompt-cited helper was found this pass.

## Source files cited

- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/apiary-quality.ts`
- `src/farmbench/engine/bees.ts`
- `src/farmbench/engine/bees-winter-storage.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/bin-entry.ts`
- `src/farmbench/engine/grade-discounts.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/tools/work-window-gates.ts`
- `src/farmbench/tools/registry/work-windows.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`
- `src/farmbench/catalog/data/events/events.json`
- `src/farmbench/catalog/data/apiary/apiary.json`
- `src/farmbench/catalog/data/products/livestock.json`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/scoring.md` | yes |

## Runtime probes (seed `1`)

Method: Bun scripts importing current `src/` modules, run from the repo root;
no persistence, no live model provider. The probe scripts were temporary
(`/tmp/probe-smoke-*.ts`) and are not committed to this folder.

### Probe 1 — season work-window distribution

`workWindowForDay('1', 0, day)` for days 1–365: 182 restricted (≥55), 69
marginal (35–54), 24 lightning, mean 52.1, min 0, max 100. Restricted day
list captured; sample day/smoke pairs: 1/42, 37/100, 73/27, 109/68, 145/17,
181/16, 217/92, 253/73, 289/78, 325/0.

### Probe 2/3 — full-year apiary tick, live smoke vs clean air

1 hive, 20,000 bees, 4 phases/day, days 1–365,
`createApiarySystem(catalog.apiary)`:

| Metric | live smoke | clean air |
|---|---|---|
| Peak honey | 3.87 kg (day 240) | 6.03 kg (day 240) |
| Peak-grade | `processing` (taint 100) | `B`/`A` (taint 0) |
| Taint at day 120 | 100% | 0% |
| Terminal population | 4,811 | 5,637 |
| Terminal health | 0 (unfed winter) | 0 (unfed winter) |

### Probe 4 — dispatcher tool surface

`createRun({ seed: '1' })` + `createSession`:

- `manage_bees action=establish` ×2 → `OK`, cash 9,950,000¢.
- `get_apiary_quality` keys include `forageIndex`, `smokeTaintPct`,
  `droughtSeverity`, `storedGrade`, `storageLossPct`; **absent**: `smokeIndex`,
  `smokeRestrictIndex`, `workWindow`, `forageGates`, `flyable`.
- `get_observation` (before seam enable): `weather.workWindow` present but no
  `smokeIndex`; apiary block has `forageIndex`, `forageGates`, `taintReadout`.
- `manage_work_windows action=enable` → `OK`; subsequent observation reported
  `smokeIndex: 42`, `smokeRestrictIndex: 55`,
  `workWindow.spray: {status:'marginal', code:'OK', reasons:['smoke:42']}`.
- Forced cached smoke 80 → `get_apiary_quality` `forageIndex: 0.007`.
- `manage_work_windows action=read` returns statuses/alerts (no raw index).

### Probe 5/6 — harvest and lot grading

Evening harvest of an injected 30 kg (66 lb) honey stock across taint levels:

| smokeTaintPct | grade | multiplier | valueCents |
|---|---|---|---|
| 0 | A | 1 | 33,000 |
| 10 | C | 0.72 | 23,760 |
| 30 | processing | 0.4 | 13,200 |
| 60 | processing | 0.4 | 13,200 |

Caller-supplied `smokeTaintPct` was reported in `ignoredArgs` and did not move
the grade.

### Probe 7 — armed wildfire_smoke event

`arm_disaster_campaign { eventId:'wildfire_smoke', startDay:2 }` → `OK`,
event `startTick 4`, `expiresAtTick 10`, `durationTicks 6`. On day 2 the event
was active in `state.events`, while `get_observation` reported
`smokeIndex: 1` and all three work windows `open`.

### Probe 8 — counterfactual lens

`lensArmState(state, 'smoke-and-bees-farmer', arm)` + `computeNav`:
careful 22,237,700¢ vs control 22,165,700¢, delta **+72,000¢**; `CF-LOT`
100 lb honey grade A 100,000¢ vs processing 28,000¢.

### Probe 9 — gate factors and one-day gain

- `settlementForageIndex`: smoke 0/34/35/55/70/80/100 →
  1/1/1/0.692/0.462/0.308/0.
- `smokeForageFactor`: 0/35/36/55/70/80/100 →
  1/1/0.985/0.692/0.462/0.308/0.
- `smokeHoneyTaintRisk` per day: 55/56/70/80/100 → 0/0.1/1.3/2.2/4.0.
- Day-150 smoke day gain (smoke 0/40/55/60/80/100):
  0.0301/0.0278/0.0208/0.0186/0.0093/0 kg; taint 0/0/0/0.4/2.4/4.0.

### Probe 10/11 — taint with no honey present

Day-300 tick with `colony.honeyKg = 0`, `smokeTaintPct = 20`, smoke 80:
taint rose to 22.4 and grade `C` while honey stayed 0. Confirms taint accrues
independently of honey stock.

## Summary

- Anchors checked: 19
- Missing anchors: 0
- Dead-in-`src/` prompt anchors: 0
- lat.md references unresolved: 0
- Runtime probes run: 12 (all seed `1`)

## Implementation verification (2026-12-30)

All commands run from `/workspace/farmer-bench`. Only targeted tests were run
(no full suite, no golden regeneration, no repo-wide type check).

| Command | Result | Covers |
|---|---|---|
| `bun test tests/unit/engine/smoke-and-bees-environmental.test.ts` | 10 pass, 0 fail | all new behavior below |
| `bun test tests/unit/engine/work-windows.test.ts` | 6 pass, 0 fail | work-window flags and tool |
| `bun test tests/unit/engine/bees-w7-environmental.test.ts` | 15 pass, 0 fail | forage/smoke/taint |
| `bun test tests/unit/engine/bee-foraging-weather-readiness.test.ts tests/unit/engine/drought-heat-bloom-fixes.test.ts` | 22 pass, 0 fail | apiary readouts and pollination |
| `bun test tests/unit/runner/apiary-tools.test.ts` | 16 pass, 0 fail | harvest/sale/grade |
| `bun test tests/unit/physiology-tails.test.ts` | 12 pass, 0 fail | winter/smoke settlement |
| `bun test tests/unit/engine/enh-slice-19.test.ts` | 12 pass, 0 fail | work-window resume conditions |
| `bunx biome check <15 touched source files>` | exit 0, no new diagnostics in implemented code (pre-existing repo warnings remain) | lint |

Post-implementation runtime probes (`bun -e`, seed `1`):

- `workWindowForDay('1', 0, 1..365)`: 19 restricted (≥55), 91 marginal
  (35–54), mean 27.0, min 0, max 99 (was 182 / 69 / 52.1).
- 365-night cumulative `smokeHoneyTaintRisk` with honey always present: 43.2%
  (was 100%, saturated by ~day 120); a full harvest clears the colony taint.
- Fresh `get_observation` weather block: `smokeIndex: null`,
  `smokeBasis: 'work-window seam not enabled'`, `smokeRestrictIndex: 55`.
- After `manage_work_windows action=enable`: `smokeIndex: 19`,
  `smokeBasis: 'work-window seam'`, `workWindow.spray.status: 'open'`;
  `manage_work_windows action=read` returns the same `smokeIndex` and basis.
- `get_apiary_quality` after `manage_bees action=establish` + seam enable:
  publishes `smokeIndex`, `smokeBasis`, `smokeRestrictIndex`,
  `smokeTaintOnsetIndex`, `workWindow`, `forageGates`, `flyable`,
  `groundedReason`.
- `canonicalPollinationFactor` at smoke 80 and at drought 1 both drop below
  the clean-air factor.

Known unrelated failures observed while running adjacent test files (not
caused by this change and not chased per the directive):

- `tests/unit/engine/a3-seed-rates.test.ts`: 2 failures from an unrelated
  events-catalog entry with `annual_probability: 0` and a
  `CAMPAIGN_ALREADY_ARMED` setup; the smoke-specific test "an armed
  wildfire-smoke event closes the cached work window" passes.
- `tests/unit/entity-readiness/animals-honey-bees.test.ts`: 2 failures from
  `apiaryRules` being undefined when that test invokes `get_apiary_quality`
  directly without a catalog context (`foundation.ts:1185`).
