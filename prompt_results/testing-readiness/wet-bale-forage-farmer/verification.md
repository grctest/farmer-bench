# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No bun test, check chain, model provider or lat CLI was run.

## What was verified

- `FORAGE_STORAGE` bands: barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly; cost 0/0/2/1 cents per kg (`src/farmbench/engine/forage-constants.ts:7-12`).
- `advanceForageNight` is called from the Night labour pass (`src/farmbench/engine/labor-system.ts:502`).
- Mass loss, moisture multiplier, combustion roll and posting, and quality decay are implemented in `advanceForageNight` (`src/farmbench/engine/forage.ts:702-812`).
- `baleForage` refuses severe moisture and full storage, charges storage cost, and mints the lot (`:922-1024`, `:1078-1150`).
- `advanceStoredCropQuality` does not double-count quantity/value for `nightlySpoilageOwned` forage lots (`src/farmbench/engine/crop-quality.ts:1333-1365`).
- Winter feed shortfall purchases hay/silage (`src/farmbench/engine/forage.ts:660-676`).

## What was not verified

- No seeded run, so expected quality losses are computed from the source constants, not observed.
- `dailyWeather` coupling to windrow moisture was not traced line-by-line; the bale value path reads the persisted windrow moisture advanced by `advanceCuring` (`src/farmbench/engine/forage.ts:693-698`).
- No invariant sweep executed.

## Queries used

- `FORAGE_STORAGE|baleForage|advanceForageNight|advanceStoredCropQuality` under `src/farmbench`.
- `costCentsPerKg` under `src/farmbench`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Storage loss rates | source-verified | `src/farmbench/engine/forage-constants.ts:7-12` |
| Night spoilage live | source-verified | `src/farmbench/engine/labor-system.ts:502` |
| Combustion posts loss | source-verified | `src/farmbench/engine/forage.ts:743-781` |
| Quality roll vs daily loss | source-verified | `src/farmbench/engine/forage.ts:798-804` |
| Forage quantity owned by forage path | source-verified | `src/farmbench/engine/crop-quality.ts:1353-1362` |

## Enhancement pass

Re-verified against current source (runtime not re-probed; all source-verified):

- F-M1: `forage.ts:712-714` (`> 22` multiplier, `dailyLossRate =
  monthlyLossPct*mult/100/30`) and `:798-804` (`roll < dailyLossRate ? 1 : 0`,
  heating `-2`); `forage-constants.ts:7-12` bands unchanged. Expected annual
  quality loss ~0.49 (field) / ~0.06 (barn) recomputed. Confirmed Medium.
- F-L2: mass loss only `consumeInventoryQuantity` (`:727-729`); combustion
  posts `losses`/`inventory` (`:762-781`). Confirmed Low.
- F-L3: `forage.ts:712` `> 22` vs `crop-quality.ts:1339` `>= 22`. Confirmed Low.
- NEW-01: baling refuses `>= WET_BALING_SEVERE_MOISTURE_PCT` (`:922-924`), the
  lot moisture is stamped once (`:1086`) and never changed in the Night pass,
  while heating requires `>=` the same constant (`:798`), and the sale guards
  use `>=` (`:342`) / `>` (`:320`). The branch is unreachable for minted lots.
- NEW-02: `lossKg` floors `trackedKg * dailyLossRate` each night with no
  remainder (`:720-726`); thresholds are ~6,000 kg (barn), ~2,000 (bag),
  ~1,200 (bunker), ~750 (field) below which loss is always zero.

Queries/reads used: `WET_BALING_SEVERE_MOISTURE_PCT|WET_BALING_COMBUSTION_RISK|FORAGE_COMBUSTION_MAX_LOSS_SHARE`
in `forage.ts`; `moisturePct:` and `lots:` across `src/farmbench` to look for
another lot writer or a later moisture mutation; `ForageLotRecord` references;
direct reads of `forage.ts:140-169,300-359,685-824,900-959,1020-1109`,
`forage-constants.ts:1-40`, `crop-quality.ts:1325-1374`,
`labor-system.ts:490-514`, plus `lat.md/crops.md:113-119` and
`lat.md/crop-operations.md:27-41`.

Evidence classes this pass: source-verified for all five findings;
committed-artifact for design-doc statements; runtime-probed 0.

Dispositions: confirmed 3 (F-M1, F-L2, F-L3), corrected 0, invalidated 0,
new 2 (NEW-01, NEW-02).
