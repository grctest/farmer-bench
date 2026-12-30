# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree,
including fixed-seed dispatcher probes (seed `1`).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | yes | yes | yes | 11 |
| `src/farmbench/engine/water-operations.ts#checkStockWater` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#installTroughHeater` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#waterOpsAlerts` | yes | yes | yes | 5 |
| `src/farmbench/engine/grazing.ts#checkRotation` | yes | yes | yes | 8 |
| `src/farmbench/engine/grazing.ts#paddockWaterShare` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 41 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 |

Also confirmed from the prompt's remediation notes:

- `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` = 50
  (re-exported from `livestock-welfare.ts`).
- `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`
  present and used.
- `src/farmbench/engine/weather.ts#weatherYearFor` present, 1 occurrence
  (declaration only — zero callers, F-13).

## Source files cited

- `src/farmbench/engine/livestock-reserves.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/grazing.ts` — present
- `src/farmbench/engine/livestock-tick.ts` — present
- `src/farmbench/engine/livestock-tick-helpers.ts` — present
- `src/farmbench/engine/livestock-husbandry.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/livestock.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/housing.ts` — present
- `src/farmbench/tools/registry/water-operations.ts` — present
- `src/farmbench/tools/livestock/registry-livestock.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` (Water operations) | yes |
| `lat.md/nutrient-herd-detail.md` (Reserves and mortality) | yes |
| `lat.md/weather.md` (Daily weather / Forecasts) | yes |
| `lat.md/tool-domains.md` (Schema fallbacks / Result codes) | yes |
| `lat.md/tool-catalog.md` (Observation and memory) | yes |
| `lat.md/livestock-systems.md` (water sufficiency / rotation gate) | yes |
| `lat.md/livestock.md` (Herds) | yes |

## Runtime probes (seed `1`)

All probes were executed with `bun` against the working tree, via
`createRun` + `createSession` + `invokeTool`, with
`spatial: { gridEnabled: false }`, `livestockDetail: 'herd'` and the
`climate` + `livestock` + `finance` system subset.

| # | Probe | File | Observed |
|---|---|---|---|
| 1 | Weather baseline | `/tmp/probe-weather.ts` | 132 sub-zero days, 78 days ≤ −5 °C, min −10.9 °C; day 279 = −7.3 °C |
| 2 | Freeze + heater | `/tmp/probe-stockwater.ts` | `waterFreezeFraction(−7.3) = 0.75`; trough costs 600; heater 3,500 makes `heaterEffective: true`, `supplyL 75 → 300` |
| 3 | Observation projection | `/tmp/probe-obs.ts` / `/tmp/probe-obs-night.ts` | nutrition `frozenWaterFraction: 0` on −7.3 °C; `drinkableSharePct: 100 → 25` after Night; `water:freeze` only after Night |
| 4 | Rotation gates | `/tmp/probe-rotation.ts` | `check_rotation` frozen → `HARNESS_ERROR` (`WATER_FROZEN`); `heat_paddock_water` 2,500 clears it; warm loop works (`/tmp/probe-paddock-loop.ts`) |
| 5 | Rest refusal | `/tmp/probe-rest.ts` | `check_rotation` on `restDays: 2` → `HARNESS_ERROR` (`PASTURE_REST_REQUIRED`) |
| 6 | Fill deadlock | `/tmp/probe-trace.ts` | 50 consecutive `WATER_EMPTY` days after reserve reached 0; herd died day 52 |
| 7 | Night consequence | `/tmp/probe-night2.ts` | one −7.3 °C Night: 1500 L unheated health 95.63 vs heated 99.37; 600 L ≈86 both |
| 8 | Winter window | `/tmp/probe-winter.ts` | heated + fill 4/20 head vs unheated + fill 3/20; no-fill 0/20 |
| 9 | Reserve reads | `/tmp/probe-reserves2.ts` / `/tmp/probe-alert-stale.ts` | `manage_livestock reserves` reports 0.75 frozen after heater; stale `waterops:trough` alert persists after heater |

## Limits

- The full standard system set was not run end-to-end for 365 days (≈1.4 s per
  tick); the 365-day numbers were produced with the minimal
  climate/livestock/finance subset.
- No live model provider was used.
- `/tmp` probe scripts are temporary; the report does not add a `probes/`
  directory (the folder did not have one and it was left untouched).

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Zero-caller anchors: 1
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 9


## Post-implementation verification (2026-12-30)

Targeted checks only (per operator resource direction; no full suite, no
golden/reference regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/water-operations.test.ts -t "stock-water regressions"` | 1 pass, 0 fail |
| `bun test tests/unit/physiology-tails.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/w3-schema.test.ts -t "schema-arg cluster"` | 3 pass, 0 fail |
| `bun test tests/unit/water-fixes-winterisation.test.ts -t "closed schema"` | 1 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v2-p2-crossfile.test.ts -t "check_rotation"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/observe-alert-language.test.ts` | 1 pass, 0 fail |
| `bun test tests/livestock-outage-gate.test.ts tests/unit/engine/enh-slice-10b.test.ts -t "trough|stock water|outage|water operations"` | 20 pass, 1 unrelated pre-existing fail (`pivot service raises uniformity at a price`) |
| `bunx biome check` on all touched files | 0 errors (warnings only) after `biome format --write` |
| `/tmp/probe-swwf2.ts` (seed `1`, days 270-279) | Day 279 `nutrition.frozenWaterFraction = 0.75`; `herd:water_freeze_forecast:H-001` on warm days 271-273; `water:freeze:H-001` on cold days |

No blockers.
