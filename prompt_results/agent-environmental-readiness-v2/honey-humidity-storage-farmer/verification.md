# Verification

Verification on 2026-12-28 against the current `src/` and `lat.md/` tree for `prompts/environmental-prompts/35-honey-humidity-storage-farmer.md`. Focused fixed-seed (`seed 1`) runtime probes were executed in addition to static checks; a full 365-day dispatcher season run was not executed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | 27 refs / 11 files |
| `src/farmbench/engine/apiary-quality.ts#dryStorageSuitability` | yes | yes | yes | 4 refs / 2 files |
| `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` | yes | yes | yes | 4 refs / 3 files |
| `src/farmbench/engine/weather.ts#relativeHumidityForDay` | yes | yes | yes | 7 refs / 2 files |
| `src/farmbench/engine/apiary-quality.ts#harvestCapacity` | yes | yes | yes | 4 refs / 2 files |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 17 refs / 10 files |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | 5 refs / 3 files |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 refs / 1 file |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 refs / 3 files |

## Additional source anchors verified

- `apiary-quality.ts`: `honeyStorageTempC:356`, `HONEY_STORAGE_DEFAULTS:367`, `advanceHoneyStorage:376`, `apiaryStorageQuality:413`, `honeyGradeFromHiveState:817`, `buyerChannelGate:1082`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY:17`.
- `bees-winter-storage.ts`: `settleApiaryWinterAndStorage:15`.
- `bees.ts`: apiary `weatherForRunDay:1169`, storage settle call `:1602`, storage write-back `:1649-1652`.
- `registry-livestock-bees-actions.ts`: `manageBeesGrade:1412`, `manageBeesExtraction:1457`.
- `registry-livestock-bees.ts`: storage route `:310-311`, grade route `:304-305`, extraction route `:307-308`.
- `registry-apiary-harvest.ts`: `honeyTradeBlocked:38`, `harvestApiaryHoney:64`, withdrawal block `:97-116`, storage grade `:207-246`, lot mint `:353-374`.
- `registry-livestock-sales.ts`: `honeyStateGrade:238`, honey gate `:1210-1275`, traceability rejection `:846-861`.
- `food-safety.ts`: `traceabilityComplete:463`, `honeyResidueViolationActive:1047`, `apiarySaleBlocked:1060`, `clearApiaryResidueViolation:1084`.
- `observe-alerts.ts`: `apiaryStorageAlerts:3080`.
- `foundation.ts`: `get_apiary_quality` registration `:200`, `apiaryQuality:832`.
- `w3-read-tools.ts`: `get_food_safety_status` apiary hold `:477`.
- `food-safety-residue-lab.ts`: `clear_honey_residue:455`.

## Source files cited

- `src/farmbench/engine/apiary-quality.ts`
- `src/farmbench/engine/apiary-harvest-capacity.ts`
- `src/farmbench/engine/bees.ts`
- `src/farmbench/engine/bees-winter-storage.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/w3-read-tools.ts`
- `src/farmbench/tools/registry/food-safety-residue-lab.ts`

All cited files are present.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md` (Apiary, Winter ration and honey storage) | yes |
| `lat.md/enterprise-economics.md` (Apiary quality, Chains and sale paths) | yes |
| `lat.md/weather.md` (Daily weather, Forecasts) | yes |
| `lat.md/compliance-trade.md` (Food safety) | yes |
| `lat.md/tool-domains.md` (Bee and apiary actions) | yes |
| `lat.md/tool-plumbing.md` (Bees and apiary) | yes |

## Runtime probes (fixed seed 1, public handlers; no live model provider)

1. **Dispatcher + one night (`/tmp/probe_target.ts`):**
   - `manage_bees establish` → `OK`; `manage_bees grade` → `A`; `manage_bees storage` → `A`, loss 0.
   - `manage_bees extraction` → `OK`, quote 29.93 kg, extraction 200 kg, storage 500 kg, labour 2 h / 4336 c, `advisoryOnly: true`.
   - `advance_one_day` → storage climate moved from 15 °C/55 % to 11.8 °C/83 %, `storageDays: 1`, `honeyGrade: B` (humidity loss 7.2 %).
   - Confirms weather → storage linkage is live.
2. **Storage grade / value (`/tmp/probe_flow2.ts`, `/tmp/probe_flow3.ts`):**
   - Cool/dry 12 °C/45 %/30 d → `A`, 66 lb lot `valueCents: 33000`; warm/humid 35 °C/85 %/30 d → `processing`, `valueCents: 13200`; cold 5 °C/50 %/120 d → `B`, `valueCents: 29700`.
   - Harvest and sale: harvested lot had no `origin`; `sellLivestockProduct` returned `TRACEABILITY_INCOMPLETE`. With a manually injected `origin`, the sale settled `OK` at 200 c/lb (`revenueCents: 8800`, `honeyGradeMultiplier: 0.4`, residue test passed).
   - Dispatcher confirmation (`/tmp/probe_dispatcher_sale.ts`): `createRun({seed:'1'})` → establish → inject 30 kg honey → two `end_phase` calls → `manage_bees harvest` (`OK`, 65 lb, grade A, 32,500 c) → `sell_product` returned `TRACEABILITY_INCOMPLETE` (`lotIds: ["HNY-0-1-evening-5"]`).
3. **Residue / withdrawal (`/tmp/probe_flow2.ts`, `/tmp/probe_flow3.ts`):**
   - `honeyWithdrawalUntilTick = ticks + 16` → harvest `LABEL_VIOLATION` (`withdrawalDaysRemaining: 4`).
   - `colony.chemicalResidueViolation = true` → sale `HONEY_RESIDUE_VIOLATION`; `clearApiaryResidueViolation` refused while honey was still present.
4. **365-day model simulation (`bun -e`, `dailyWeather` + `advanceHoneyStorage`):**
   - With honey present from day 60: stored temp 15.9–21.3 °C, humidity 66–73 %, grade A at day 60 → C by day 120 → processing by day 360 (loss 20.8 %).
   - Ambient weather over the year: max tMax 32.8 °C → max storage temp 25.7 °C (below the 30 °C warm threshold); 224 days above 65 % RH; min storage temp 5 °C on raw ambient, never below 10 °C in the averaged store.

## Focused test run

`bun test tests/unit/engine/apiary-depth-e.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/runner/apiary-tools.test.ts` → **35 pass, 2 fail** (pre-existing, see findings-and-fixes "NOTE"). The storage/grade paths themselves pass.

## Summary

- Prompt anchors checked: 9; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references unresolved: 0.
- Runtime-probed findings: H-1 (sale traceability block), M-1 (temperature/crystallization dormant), storage climate linkage, residue holds, grade/value response.
- Counts: 1 high, 4 medium, 5 low findings.
- Not probed: full 365-day dispatcher season NAV; the economic verdict is based on targeted probes plus the exact storage-chain simulation.


## Post-implementation verification (2026-12-30)

Targeted checks run after the remediation (no full test-suite or golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/honey-storage-environmental.test.ts` | **7 pass, 0 fail** — new regression suite covering warm/cold storage calibration, `effectiveHoneyGrade`/`saleGrade`, `storageClimate` control + weekly upkeep, compulsory Night carryover, per-colony storage rows, clean-sibling harvest/sale, and harvest→sell without any test-only traceability helper |
| `bun test tests/unit/engine/apiary-depth-e.test.ts tests/unit/runner/apiary-tools.test.ts` | **20 pass, 0 fail** (apiary-tools 14/14 after removing the stale `revaluedLots` expectation and emitting `forcedTreatmentPenalty`) |
| `bun test tests/unit/engine/apiary-depth-e.test.ts tests/unit/runner/apiary-tools.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/engine/honey-storage-environmental.test.ts` | **43 pass, 1 fail** — the single failure is the pre-existing unrelated `hive-move task shape > paid pollination without a stand plan is refused until briefed` (`accept_contract` returns `VALIDATION_ERROR`), NOT caused by the honey storage changes |
| `bun test tests/unit/physiology-tails.test.ts` | **12 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-12b.test.ts` | **8 pass, 0 fail** (alert defaults and storage readout) |
| `bunx biome format --write` on touched files | formatted 6 files; no lint errors introduced |

Seed-1 storage calibration probe (`advanceHoneyStorage` + `dailyWeather`, honey from day 60):
`maxT 29.1 °C`, `minT 1.9 °C`, warm days (>25 °C) 91, cold days (<10 °C) 96, final grade `processing` with `crystallized: true` and `storage too humid` — both temperature paths are now reachable.

### Remaining pre-existing failure (out of honey-storage scope)

`tests/unit/engine/apiary-hive-management.test.ts` → `paid pollination without a stand plan is refused until briefed` fails at `accept_contract` (`VALIDATION_ERROR`). This is the pre-existing failure noted at audit time and is unrelated to the honey storage model.
