# Verification — cherry orchard block

## Fixed evidence setup
- Seed: `42`
- Ruleset: current (`src/farmbench` as checked out)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no dispatcher probe was authorised; `bun test`, the check
  chain and a live model provider were not run).

## What was verified (source-verified)
- `cherry` exists in `PERENNIAL_PROFILES` (`perennial-blocks.ts:134-149`) and is admitted by
  `isPerennialCropId`/`isTrainingSystem` (`:236-243`), but is absent from `CROP_IDS`
  (`catalog/schemas.ts:43-61`); `plant_field` additionally refuses block fields
  (`registry/field-work.ts:291-299`).
- Each of the nine perennial tool names is registered exactly once; `TOOL_BY_NAME` is uniqueness-checked
  (`registry.ts:643-652`).
- `establishBlock` preconditions, block record, structure, single ledger post and pure rollback
  (`perennial-blocks.ts:328-428`).
- Training factors affect both cost and yield (`:214-224,251-264,888-899`).
- Prune/thin windows, once-per-year guards, cost posting and persisted patches
  (`:431-557`); the unpruned `×0.85` feeds the harvest factor (`:1286`).
- Bearing gate and double-harvest/duplicate guards (`:863-886`); with `bearingAgeYears: 5` no cherry
  sale is possible in one 365-day run.
- Yield-factor terms and the `[0.6,1.2]` clamp (`:1275-1318`); `biennialStrength` 0.1 (`:142`).
- Harvest grade/value/lot and bounded history (`:233,560-600,850-990`); invariants
  (`invariants-extra.ts:485-502`).
- Sale price is lot-value derived, with grade, lien and instant-sale gates
  (`:1001-1124`); refused grades are shared by donation/forced-sale/processing outlets
  (`registry/community.ts:232-234`, `registry/market-channels.ts:172-183,650-669`,
  `registry/value-added-processing.ts:45-47`).
- NAV structure + write-down accounting (`scoring.ts:276-298,368-372,584-590,700-722`); removal
  credits worn resale once and deletes exactly one structure (`perennial-blocks.ts:1193-1272`).
- Alerts and observation (`perennial-blocks.ts:1395-1518`; `observe-alerts.ts:1007-1035,3033-3048`;
  `observe-views.ts:3401-3402`).
- Agronomy/Night consumption of the block factor (`agronomy.ts:1763,2075-2081`).

## What was not verified
- Actual dispatcher success, lot minting at a real seed, or multi-year behaviour at runtime
  (not probed).
- Exact opening-state cash and field acreage of "standard diversified farm" (scenario data not
  replayed); economic figures are per-acre arithmetic, not a run.
- Whether `repair_structure` can target a `PERENNIAL-*` structure (outside this entity's direct loop).

## Queries/commands used
- `grep` over `src/farmbench` for `PERENNIAL_PROFILES|cherry|strawberry|FAST_BEARING`,
  `perennialBlock|PERENNIAL-`, `FRUIT_REFUSED_GRADES|disposePerennialFruitLot|sellPerennialFruitLot`,
  `chillHours|chillingHours`, `salvage|resale|depreciat`, `structureWriteDownCents|structureNavBasisCents`.
- `python3` to parse `input-schema-fallbacks.json` and `markets.json` (key sets).
- Direct reads of the perennial engine, registry, agronomy, scoring, observe, water-rights and
  invariant files.
- `lat search`/`lat locate`: not used (lat CLI not installed; direct reads used instead).

## Evidence-class summary
| Class | Use |
|---|---|
| source-verified | all material claims and all six findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | prior audit IDs (CH-01/CH-06) used only as cross-checks, not as status |

## Notes
- `lat.md` was intentionally **not** modified and `lat check` was not run, per the audit brief
  (no source/test/catalog/config/lat.md changes; no full check chain).
- The prompt's "salvage is age-based" documentation defect is **not reproduced**: current tool text
  says "no age adjustment" (`registry/perennial-blocks.ts:442`) and no such claim remains in
  `lat.md/crops.md`.
