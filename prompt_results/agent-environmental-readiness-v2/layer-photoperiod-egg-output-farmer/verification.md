# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
plus six fixed-seed dispatcher probes executed on seed 1.

## Prompt source anchors (section 4)

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` | Line |
|---|---|---|---|---|---|
| `src/farmbench/engine/poultry.ts#layerLayMultiplier` | yes | yes | yes | 4 | 672 |
| `src/farmbench/engine/poultry.ts#STIMULATORY_LIGHT_HOURS` | yes | yes | yes | 10 | 43 |
| `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` | yes | yes | yes | 3 | 847 |
| `src/farmbench/engine/poultry.ts#poultryFlockObservation` | yes | yes | yes | 3 | 1044 |
| `src/farmbench/engine/poultry.ts#poultryNextActions` | yes | yes | yes | 26 | 1103 |
| `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN` | yes | yes | yes | 4 | 75 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 | 1141 |

## Cited source files

- `src/farmbench/engine/poultry.ts` — present (1,197 lines)
- `src/farmbench/tools/registry/poultry.ts` — present (312 lines)
- `src/farmbench/engine/market-system.ts` — present (2,480 lines)
- `src/farmbench/engine/scoring.ts` — present (2,060 lines)
- `src/farmbench/engine/automation-effects.ts` — present (1,046 lines)
- `src/farmbench/engine/automation.ts` — present (914 lines)
- `src/farmbench/engine/species-husbandry.ts` — present (1,478 lines)

## Additional symbols cited in this report

| Anchor | Present | Line | Notes |
|---|---|---|---|
| `src/farmbench/engine/poultry.ts#LAY_LIGHT_HOURS_MIN` | yes | 41 | 8 |
| `src/farmbench/engine/poultry.ts#LAY_LIGHT_HOURS_MAX` | yes | 42 | 18 |
| `src/farmbench/engine/poultry.ts#setLayerLightProgram` | yes | 558 | returns `costCents: 0` |
| `src/farmbench/engine/poultry.ts#startForcedMolt` | yes | 614 | 2,500 c, −6 shell |
| `src/farmbench/engine/poultry.ts#layerProductionFactor` | yes | 722 | applies molt 0.15 |
| `src/farmbench/engine/poultry.ts#registerPoultryCycle` | yes | 156 | seeds 14 h laying batch |
| `src/farmbench/engine/poultry.ts#setIncubatorEggs` | yes | 296 | — |
| `src/farmbench/engine/poultry.ts#advanceHatcheryNight` | yes | 394 | — |
| `src/farmbench/engine/poultry.ts#placeChicks` | yes | 464 | — |
| `src/farmbench/engine/poultry.ts#poultryAlerts` | yes | 934 | — |
| `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` | yes | 493 | layer branch line 562 |
| `src/farmbench/engine/livestock.ts#updateLivestock` | yes | 189 | productUnits line 318 |
| `src/farmbench/engine/livestock-tick.ts` live call | yes | 1592 | `productUnitsPerHead` |
| `src/farmbench/engine/observe-alerts.ts` eggLay/flock block | yes | 5211 | publishes light/molt |
| `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` | yes | 1200 | posts egg lot |
| `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade` | yes | 1163 | shell <80 → B |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | 481 | — |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` | yes | 265 | — |
| `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` | yes | 281 | egg lot at 423-436 |
| `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` | yes | 946 | floor-egg aging |
| `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage` | yes | 1929 | deadlock finding |
| `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` | yes | 2101 | same gate |
| `src/farmbench/tools/registry/water-operations.ts` heater case | yes | 185 | sets `waterQuality` |
| `src/farmbench/engine/automation-effects.ts#autoEggCollection` | yes | 216 | egg lot at 299 |

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md#Poultry lifecycle and hatchery` | yes (line 115) |
| `lat.md/livestock-systems.md#Nutrition and growth` | yes (line 51) |
| `lat.md/crops.md#Crop development` | yes (line 40) |
| `lat.md/enterprise-economics.md#Chains and sale paths` | yes (line 37) |
| `README.md` (project root) | yes |

## Runtime probes (fixed seed 1)

All probes were executed with `bun` against the current tree through the public
dispatcher (`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`)
and the real `livestock` / `markets` / `finance` tick systems. Outputs are saved
beside each script in `probes/`.

| Probe script | Output | What it establishes |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | `probes/probe-orientation.seed1.out` | `eggLay`/`flock` expose 14 h, 0.85 lay multiplier, 0 uncollected; status says 1 and then 0.94 vs observation 0.85 / 0.15 after molt |
| `probes/probe-light-programme.seed1.ts` | `probes/probe-light-programme.seed1.out` | light 8/16/18 OK and persisted, 7/19 `VALIDATION_ERROR`, 0 c cost, multi-batch and broiler gate |
| `probes/probe-lay-response.seed1.ts` | `probes/probe-lay-response.seed1.out` | multiplier 0 at ≤10 h, 0.425 at 12 h, 0.85 at 14–18 h; one ticked day 38.69 units vs 0; molt 0.15 → recovery 0.878; age sweep 0→0.85→1→0.722 |
| `probes/probe-night-write.seed1.ts` | `probes/probe-night-write.seed1.out` | `advanceLayerProgramNight` posts no lot; collect posts one 38-egg 1,013 c lot; repeat refused; shell quality unchanged at health 2 |
| `probes/probe-profit.seed1.ts` | `probes/probe-profit.seed1.out` | 45-day window (days 32–76): 14 h 2,001 eggs / 55,190 c; 8 h 0 c; molt 703 eggs / 18,959 c |
| `probes/probe-winter-water.seed1.ts` | `probes/probe-winter-water.seed1.out` | heater install sets `waterQuality` at 0 reserve; both water tools then return `WATER_EMPTY` |

## Summary

- Prompt anchors checked: 7 symbols + 7 files — 0 missing, 0 unexported, 0 zero-caller.
- `lat.md` references unresolved: 0.
- Runtime stages probed: 5 of 5 (stage 4 probed; it showed the named night pass
  does not post the lot) plus the winter-water finding.
- A full 365-day dispatcher season was not run; the 45-day window plus the pure
  factor sweep is claimed instead.

## Remediation verification (2026-12-30)

Targeted checks after implementing all findings:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/poultry.test.ts` | PASS — 18 passed, 0 failed; covers status/molt readout, priced lighting, insufficient funds, night shell-quality coupling, and mature-only molt cue. |
| `bun test tests/unit/engine/water-operations.test.ts -t "heating an empty trough"` | PASS — 1 passed, 0 failed; heater on an empty reserve clears the outage gate and `manage_livestock action=water` returns `OK`. |
| `bun test tests/livestock-outage-gate.test.ts -t "water outage refusal"` | PASS — 2 passed, 0 failed; genuine outages still refuse feed/water without mutation. |
| `bunx biome check` on all touched `src/` and test files | PASS after formatting — 0 errors; only pre-existing lint warnings remain. |

The original probe outputs above are retained as the pre-remediation audit
evidence and were not regenerated.
