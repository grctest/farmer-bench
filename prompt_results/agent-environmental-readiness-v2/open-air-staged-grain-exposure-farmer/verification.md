# Verification

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**. No dispatcher probe was authorized and no model provider, test suite, check chain or lat CLI was run.

## What was verified

- The Night shrink block is live in `createMarketSystem` and only runs in the Night phase (`src/farmbench/engine/market-system.ts:436-567`).
- `grainNightShrinkLoss` is the single shrink formula called by that block, and `openAirExposureLossBu` is reached through its staged branch (`src/farmbench/engine/drying.ts:333-344`, `388-419`).
- The uncovered and vermin multipliers are exported constants of `1.5` and `1.4` (`src/farmbench/engine/drying.ts:201-204`); the only live call passes both.
- The wet-holding clock advances by real phase hours (`src/farmbench/engine/storage-logistics.ts:788-838`; `src/farmbench/engine/market-system.ts:413-417`) while the wet-bin loss call uses one hour (`src/farmbench/engine/drying.ts:346-357`).
- A staged lot is excluded from `grainStorageView` because that view filters on `storageStructureId` (`src/farmbench/engine/observe-views-slices.ts:159-170`).
- Loss is written to lot quantity/value, posted as `losses` debit / `inventory` credit, and NAV reads the reduced lot value (`src/farmbench/engine/market-system.ts:579-643`; `src/farmbench/engine/scoring.ts:565-569`).
- `store_grain` is the only staging mutation and it only assigns a structure id; `manage_storage` has no cover/uncover action (`src/farmbench/tools/registry/storage.ts:1593-1601`, `1810-1875`).

## What was not verified

- No 365-day run, dispatcher call, or fixed-seed rain-night versus covered/promptly binned profit comparison was executed.
- No runtime claim about the exact loss delta, NAV delta, or stage verdict beyond source reachability.
- No test suite or check chain was run, per the audit brief.

## rg queries used

- `grainNightShrinkLoss|stagedOutdoor|openAirExposureLossBu|OPEN_AIR_UNCOVERED_MULTIPLIER|OPEN_AIR_VERMIN_MULTIPLIER|WET_BIN_SPOILAGE_RATE_PER_HOUR`
- `wetHoldingHours|wetHoldingLimitHours|storageStructureId|staged`
- `tarp|covered|coverMultiplier|verminMultiplier|stagedLot|staging`
- `preSaleStorageRiskView|grainStorageRiskReadout|storageRisk|wetHolding|staged`
- `storageLossCents|heatingLossCents`
- `export function binPrepSpoilageMultiplier|export const BIN_PREP_MULTIPLIER|export function advanceWetHoldingClocks|export function storageDecayBu|export function binSpoilageLossBu|export function grainQualityDecayBu|export function siloHeatingRisk|export function binMixingSpoilageShare`
- `export function grainGradeAfterAging|export function settlementGradeAfterStorage|export function grainGradeAfterStorageDays`
- `## Hauling and storage|## Valuation and moisture|wet|storage|shrink`

## Evidence summary

- `source-verified`: 5 findings (2 High, 2 Medium, 1 Low).
- `committed-artifact`: not used.
- `runtime-probed`: none.
- `historical`: none.

## Evidence classes by stage

| Stage | Class |
|---|---|
| 1 Orientation | source-verified |
| 2 Exposure | source-verified |
| 3 Wet bin | source-verified |
| 4 Night writer | source-verified |
| 5 Profit | not verifiable; no runtime probe |

## Enhancement pass

Re-verified the 5 findings against current `src/farmbench`; no runtime, provider,
test suite or lat CLI was run.

- **Re-verified:** ENV72-H1 (`drying.ts:202-204`, `333-344`; no cover state or
  action), ENV72-H2 (`drying.ts:333-357`; `storage-logistics.ts:806-832`;
  `market-system.ts:413-417`), ENV72-M1 (`drying.ts:285`, `346-357`),
  ENV72-M2 (`drying.ts:296-302`), ENV72-L1 (`observe-views-slices.ts:159-170`;
  `observe.ts:1315-1337`).
- **Corrected citations (not findings):** `manage_storage` is `storage.ts:1810-1864`
  and `store_grain` `1866-1875`; the old `1593-1601` reference now points at
  `estimateStorage`'s allowed-action list.
- **Could not be re-verified:** the fixed-seed rain-night versus covered/promptly
  binned profit counterfactual (no covered arm, no runtime probe) - runtime not
  re-probed under seed 42, current ruleset, "standard diversified farm", 365 days.
- **Queries used:** `grep grainNightShrinkLossBase|stagedOutdoor|OPEN_AIR_*|WET_BIN_SPOILAGE_RATE_PER_HOUR`
  and `grep tarp|stagingCover|coverMultiplier|stagedLot|stagingBait` in
  `src/farmbench`, plus reads of `drying.ts`, `market-system.ts`,
  `storage-logistics.ts`, `storage.ts`, `observe-views-slices.ts`, `observe.ts`.
- **Summary:** confirmed 5, corrected 0, invalidated 0, new 0.
