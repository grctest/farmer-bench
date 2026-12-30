# 2. Ranking

**Scope:** `get_variety_ranking` with `crop`/`cropId`/`crop_id`, `remainingGdd`, `frostRisk`; verify
`rankVarieties` maturity/cold-risk tradeoffs and compare with per-field stress and market information.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; horizon 365 days; no
dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| Registry entry exists once, phase `*`, provider-visible | `observe.ts#observeToolEntries` (1702), `providerVisibleTools` | source-verified | Pass |
| Handler accepts `crop`/`cropId`/`crop_id` | `stringArgAny(input,'crop','cropId','crop_id')` | source-verified | Handler pass; provider schema rejects bare `crop` (F-VS-01) |
| Handler accepts `remainingGdd` / `frostRisk` | `numberArg` + validation (1715–1745) | source-verified | Handler pass; provider schema rejects them (F-VS-01) |
| Wrong-type/range inputs rejected | handler returns `VALIDATION_ERROR` for `<0` remainingGdd, frostRisk outside `[0,1]` | source-verified | Pass (unreachable through provider schema, F-VS-01) |
| Engine ranker tradeoff | `engine/varieties.ts#rankVarieties` (255): `yieldPotentialFactor * (1 - maturityShortfall) * (1 - coldRisk*0.5)` | source-verified | Pass |
| `coldRisk = frostRisk * (1 - coldTolerance)`; `maturityShortfall = max(0,(gddToMaturity-remaining)/gddToMaturity)` | `rankVarieties` 270–285 | source-verified | Pass |
| Rankings sorted by `expectedYieldFactor` descending | `rankVarieties` `.sort` (294) | source-verified | Pass |
| Engine + catalog merged by id, one row per id | `rankVarietiesCanonical` (336–386) | source-verified | Pass |
| `varietiesForCrop` exact-crop lookup | `engine/varieties.ts#varietiesForCrop` (253) | source-verified | Pass (external callers) |
| Catalog `varietiesForCropFromCatalog` with `corn_early` exception | `catalog/varieties.ts#varietiesForCropFromCatalog` | source-verified | Pass |
| Field input folds only `soilClass` at the tool layer | `soilClassYieldMultiplier(field?.soilClass)` at `observe.ts:1760` | source-verified | Partial — documented VS-01 |
| Ranking consumes no market-destination state | `rankVarieties`/`rankVarietiesCanonical` signatures; handler args | source-verified | Confirmed; VS-01 open |
| Ranking decision is not persisted | handler returns unchanged state | source-verified | VS-01 open |
| Unknown crop returns `UNKNOWN_CROP` | handler 1764 | source-verified | Pass |
| GDD/frost default from calendar + seeded forecast | `remainingSeasonGddForDay`, `seededFrostRiskForDay` (`varieties.ts`) | source-verified | Pass |
| Tool schema admits the documented inputs | `exportToolSchemas` / `validateToolArgs` | runtime-probed (pure boundary read) | **Fail** for `remainingGdd`, `frostRisk`, `crop` (F-VS-01) |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `get_variety_ranking` | 70 / observe / `*` | generated read schema: `crop_id`, `field_id`, `variety_id`, `seed_lot_id`, cursor/limit; **`remainingGdd`/`frostRisk`/`crop` absent**, `additionalProperties:false` | `observe.ts#observeToolEntries` (1702–1795) | always |

### Engine + observation

- `get_variety_ranking` parses `cropId`, `remainingGdd`, `frostRisk`, `fieldId`, validates ranges,
  resolves `field` by id (`UNKNOWN_ID` if missing), and calls `rankVarietiesCanonical`.
- `rankVarietiesCanonical` derives `day` (clock), `remainingSeasonGdd = remainingSeasonGddForDay(day)`
  (`(365-day)*12`), `frostRisk = seededFrostRiskForDay(seed, day)`, ranks `VARIETIES` via
  `rankVarieties`, ranks catalog rows via `rankCatalogVarieties`, merges by id (catalog wins),
  and sorts by `expectedYieldFactor` then id.
- The tool then multiplies every `expectedYieldFactor` by
  `soilClassYieldMultiplier(field?.soilClass)` and returns
  `assumptions: {remainingGdd, frostRisk, fieldId?, soilClass?, soilClassYieldMultiplier, catalogVarietiesIncluded}`.
- Market destination is not read: `get_market_offers` and `get_specialty_terms` are separate calls the
  agent must cross-reference.
- The ranker is a pure calculation; the returned `state` is unchanged.

### Persisted state / invariants / observation / ledger

- No mutation, no persisted ranking decision, no invariant to check beyond the field/crop shapes.
- Scheduler/Night caller: none — `get_variety_ranking` is a pure read.
- No observation alert, notice or ledger/NAV movement is emitted by the ranking tool.

## Stage verdict

**Partially functional in source.** The maturity/cold-risk ranking and engine+catalog merge are real
and deterministic, and `fieldId` soil-class scaling works at the tool layer (VS-01 partially
addressed, VS-02 resolved). However, the provider surface rejects the advertised `remainingGdd`,
`frostRisk` and `crop` arguments (**F-VS-01**, High), and the ranking has no field-stress/market
input and persists no decision (**VS-01**, Medium). No runtime probe was performed.
