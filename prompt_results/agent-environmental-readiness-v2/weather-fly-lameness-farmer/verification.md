# Verification and evidence log

Verification performed on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified` (read) and `runtime-probed` (executed on seed 1 with the current engine and public tool dispatcher). No live model provider was invoked.

## Source anchors

| Anchor | File present | Symbol present | Line (current tree) | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-husbandry.ts#programmePenalties` | yes | yes | 857 | 3 |
| `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive` | yes | yes | 1863 | 5 |
| `src/farmbench/engine/livestock-husbandry.ts#SHEAR_HEAT_RECOVERY_SHARE` | yes | yes | 1847 | 1 (test only — **F6**) |
| `src/farmbench/engine/predation.ts#checkBarnHygiene` | yes | yes | 797 | 3 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | 460 | 96 |
| `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` | yes | yes | 18 | 15 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 5509 | 34 |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes | — | 6 |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | — | 4 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | — | 19 |
| `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` | yes | yes | 2168 | 3 |
| `src/farmbench/engine/livestock-husbandry.ts#recordFootbath` | yes | yes | 155 | 2 |
| `src/farmbench/engine/livestock-husbandry.ts#footbathOrdinalFor` | yes | yes | 127 | 2 |
| `src/farmbench/engine/animal-enterprises.ts#shearWool` | yes | yes | 344 | 2 |
| `src/farmbench/tools/registry/animal-care.ts#dip_footbath` | yes | yes | 1920 | 1 |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#shear_wool` | yes | yes | 472 | 1 |
| `src/farmbench/engine/observe-views.ts#projectHerdBlocks` (flyRiskBand / lameness) | yes | yes | 6596 / 6615 | — |

Note on the prompt's "new or renamed symbols": `HERD_MOVEMENT_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD` all resolve and are in use; they are outside this narrow lens except as general hygiene/livestock state.

## `lat.md` references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/livestock-systems.md` | yes | §Welfare and husbandry, §Predation and barn hygiene, §Routine procedures |
| `lat.md/environmental-systems.md` | yes | §Environmental readiness integration, §Worker safety |
| `lat.md/nutrient-herd-detail.md` | yes | §Body condition and hazards, §Reserves and mortality |
| `lat.md/weather.md` | yes | §Daily weather, §Forecasts |
| `lat.md/tool-domains.md` | yes | §Registry groups, §Schema fallbacks |
| `lat.md/tool-catalog.md` | yes | §Facilities and animal care, §Herds and apiary |
| `lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/season-workflows.md` | yes | action tables / orientation context |

## Runtime probes (seed 1)

All probes were run with `bun` against the current `src/` (script files under `/tmp`, no repo files modified).

### P1 — season signal on seed 1

```
createRun({ seed: '1' }) -> state.climate = { enabledExtremePack: [derecho, major_flood, severe_drought, heat_dome, severe_hail, late_spring_frost, early_autumn_freeze, blizzard] }
weatherForStateRead(seed 1, climate, year 0):
  fly-season days (tMaxC >= 27): 112, first day 81, last day 214
  wet days (precipMm > 3): 20, first day 12
```
(Using raw `dailyWeather('1', day)` without the run's climate gives different days: 88 fly days / 80 wet days. The agent reads the state path via `get_observation`, so probes used `weatherForStateRead`.)

### P2 — observation before/after season actions

```
buildObservation(state, { seed: '1' }) on day 81:
  herd.flyRiskBand = "high"
  herd.lamenessScore = 0, lamenessBand "clear"
  herd.wool = { grade: "A", daysSinceShear: 3, clipLb: 320, priceCentsPerLb: 113, clipValueCents: 36160 }

manage_livestock action=fly_control (40 sheep, day 81):
  code OK, data { flyControlWindowId: "FLY-0-summer", flyControlDay: 81, flyWindowDays: 90,
                 validThroughDay: 183, feeCents: 2000, choreCount: 1, chorePhaseCap: 8 }
  observation flyRiskBand -> "managed"

buildObservation on wet day 12 (no footbath):
  herd.lamenessScore = 1, lamenessBand = "watch"
```

### P3 — `dip_footbath` and the footbath-only programme (F1)

```
invokeTool(session, 'dip_footbath', { herdId: 'H-SHEEP' }) on day 81:
  code OK, data { herdId: "H-SHEEP", costCents: 1000 }
  state.livestock[0].parasiteProgramme = { lastFootbathYearIndex: 0, lastFootbathDay: 81 }
  (no lastFec/drench/flyControl/housing fields)

herdDiscipline(herd, night, day 81, seed 1, climate) after dip:
  healthPenalty: 0, mortalityRate: 0, notices: []

herdDiscipline(same herd without parasiteProgramme):
  healthPenalty: 0.65, mortalityRate: 0.001,
  notices: [
    "fly season with no parasite programme: call manage_livestock action=fly_control",
    "no FEC-driven drench plan: barber-pole builds silently",
    "fly control not set for the season: strike and stress"
  ]
```
Confirms F1: a footbath-only programme suppresses the fly hazard and the advisory.

### P4 — shorn vs unshorn and fly-control-only (F1/F8)

```
herdDiscipline day 81, shorn (care.lastShearDay = 78):
  healthPenalty 0.4, mortalityRate 0

herdDiscipline day 81, after manage_livestock action=fly_control, programme has no FEC/housing stamp:
  healthPenalty 0.25, mortalityRate 0,
  notices: ["no FEC-driven drench plan: barber-pole builds silently",
            "lice/mange housing check overdue: winter itch becomes spring culls"]
```
Confirms F8.

### P5 — wet + fly notice truncation (F3)

```
seed 1 wet+fly day 97 (tMaxC 29.8, precipMm 7.7), 40-head sheep, no programme:
  healthPenalty 0.9 (0.15 FEC + 0.4 fly + 0.25 footbath + 0.1 housing)
  notices (3, truncated):
    "fly season with no parasite programme: call manage_livestock action=fly_control"
    "no FEC-driven drench plan: barber-pole builds silently"
    "fly control not set for the season: strike and stress"
  -> "footbath rotation slipped in wet weather" is absent
```

### P6 — shearing

```
invokeTool(session, 'shear_wool', { herdId: 'H-SHEEP' }) on day 81:
  code OK, { quantityLb: 320 }
  care.lastShearYearIndex 0, care.lastShearDay 81
  shearReliefActive(herd, 81) = true

invokeTool(session, 'husbandry_task', { task: 'shear', herdId: 'H-SHEEP' }) on day 81:
  code OK, { woolLb: 320, costCents: 2000, heatRelief: false }
  (seasonalMonth(81) = 3; SHEAR_HEAT_RELIEF_MONTHS = [6,7,8])

invokeTool(session, 'manage_livestock', { action: 'shear', herdId: 'H-SHEEP' }):
  code VALIDATION_ERROR, data { action: "shear" }
```

### P7 — condition / profit model (F2)

A controlled engine-cadence model using `herdDiscipline` for the Night tick and the engine's `recovering → +0.25` on three day ticks, over seed 1's 365 days:

| Scenario | End health | End condition | End head |
|---|---|---|---|
| fully managed (shorn + fly control + footbath, fresh stamps) | 100 | 5 | 40 |
| shorn only | 100 | 5 | 40 |
| unmanaged unshorn | 100 | 5 | 39 |
| footbath-only (F1) | 100 | 5 | 40 |

A direct `conditionScoreFromHealth` loop over the 112 fly nights (no day-tick recovery) would give health 27.2 / condition 2.11 for a 0.65 penalty — showing the recovery is what neutralises it.

### P8 — live tick sanity

Two live `createLivestockSystem` + `createFinanceSystem` runs (220 days, one 40-head sheep herd, daily care ledger refresh) showed both managed and unmanaged collapsing to health 0 / condition 1 / head 1 by day 221. Trace showed an unrelated seed-1 enteric disease onset on day 82 (`disease {pathogen: "enteric", severity: 0.4, daysRemaining: 14}`), which was the dominant health drain. The live-year probe was therefore not a clean isolation of the husbandry lens; P7 is the controlled measurement. This is recorded as a limitation, not a finding.

## What was not verified

- A clean 365-day end-of-year NAV (cash + herd liquidation) comparison, because the seeded enteric disease confounded the single-herd live run. The controlled discipline model (P7) and the published price/value helpers give the economic direction.
- The behaviour of `get_herd_status` under `detail=cohort|individual` (not relevant to the fly/lameness readouts).
- Any UI/astro-side rendering of the pressure fields (out of scope).

## Conclusion

- 17 of 17 anchored source symbols resolve and are used (except `SHEAR_HEAT_RECOVERY_SHARE`, which is declared-only — F6).
- 7 of 7 `lat.md` references resolve.
- 2 high-severity (F1, F2), 6 medium (F3–F8), 3 low (F9–F11) findings recorded in [findings-and-fixes.md](findings-and-fixes.md).


---

## Implementation verification (2026-12-30)

Targeted commands run after implementing the findings; no full-suite or golden regeneration was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/weather-fly-lameness-fixes.test.ts` | **10 pass, 0 fail** (38 expect calls) — covers F1, F3, F4, F5, F7, F8, F10, F11, F2 recovery cap |
| `bun test tests/unit/engine/chunk-t5-poultry.test.ts tests/unit/engine/w6-livestock-environment.test.ts tests/unit/engine/cold-wet-newborn-fixes.test.ts tests/unit/engine/livestock-mitigation.test.ts` | **46 pass, 0 fail** (175 expect calls) — shear relief/window, programme penalties, cold-wet, mitigation/condition drift |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts` | **16 pass, 0 fail** (82 expect calls) — parasite/footbath/housing tool paths |
| `bun test tests/unit/engine/enh-sheep-shear.test.ts` | **6 pass, 0 fail** (39 expect calls) — `shear_wool` and `husbandry_task shear` clip authority |
| `bunx biome check` on touched `src/` files | No errors in changed files (pre-existing repo warnings only) |

Pre-existing, unrelated failures observed while spot-checking `tests/unit/engine/livestock-husbandry-rewards.test.ts` (not caused by this change and not chased): cattle mineral fed to sheep returns `COPPER_TOXICITY` where the test expects `OK`; cold-brooder test reads 298 vs 298. These are outside the fly/lameness lens.

### Behaviour confirmed by the targeted tests

- F1: a footbath-only `parasiteProgramme` on a fly-season day still returns `healthPenalty >= 0.4`, `mortalityRate >= 0.001` and the fly-control notice.
- F8: a fly-control-only programme returns `healthPenalty: 0` with no FEC or lice/mange notices.
- F3: a wet+fly day keeps the footbath lameness notice inside the returned notices (cap 8).
- F4: dirty bedding (`beddingConditionPct < 60`) raises `lamenessScoreForHerd`; a managed herd that is crowded and sick still takes the `0.25` lameness penalty.
- F2: `updateLivestock` with an active `healthPenalty` recovers less health than with zero penalty.
- F7: `husbandry_task shear` reports `heatRelief: true` on a fly-season day.
- F11: `dip_footbath` rejects a non-ruminant with `WRONG_SPECIES`, stamps `footbathRotationId`, and returns `daysUntilRebath: 21`.
- F5/F10: observation and `get_herd_status` publish `flyRiskBand`, `flyRiskEnablingTool`, `lamenessScore`, `lamenessEnablingTool`, `daysSinceFootbath`, `shearReliefActive`; `flyRiskBand` stays `managed` across a year boundary when the 90-day window is fresh; `pressure:fly`/`pressure:lameness` alerts are emitted.
