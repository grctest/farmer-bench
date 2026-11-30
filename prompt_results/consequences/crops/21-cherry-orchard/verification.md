# Verification (cherry)

## Runtime statement

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full
checks, or live providers were run, and no dispatcher probe was authorized. All
chains are source-derived; no claim here asserts a dispatcher path succeeds.

## Source checks performed

Read the current prompt file, `prompts/consequences/README.md`, non-test
`lat.md/*.md` docs (including `crops.md` orchard husbandry), root `README.md` and
`CHANGELOG.md` context, `src/farmbench/engine/perennial-blocks.ts` in full,
`src/farmbench/tools/registry/perennial-blocks.ts` in full, and the frost,
pathogen, catalog, source-register, ledger, scoring, observe, and storage seams
listed below. Every cited `src/...#symbol` was verified by read or search; no id
or symbol is invented. `cherry` is a `PERENNIAL_PROFILES` id, absent from
`CROP_IDS`. Prior reports were treated as historical leads only.

## Symbols verified live with callers

Establishment and NAV: `establishBlock`, `perennialBlockValueCents`,
`blockStructureId` (exported), `postLedgerEntry`, `computeNav`,
`forcedLiquidationNav`. Care: `pruneBlock`, `thinFruit`, `applyBlockWork`,
`inWindow`, `perennialBlockToolEntries`, `perennialCapacityGate`,
`chargePerennialHours`, `careWindowData`, `PERENNIAL_OWNER_HOURS`. Yield:
`perennialBlockFactor`, `perennialQualityFactorForField`, `recordBlockYield`,
`recordBlockSkippedYear`, `harvestBlock`, `MAX_BLOCK_YIELD_HISTORY`.
Sale/removal: `sellPerennialFruitLot`, `FRUIT_REFUSED_GRADES`,
`FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_FLOWER_LOT_CODE`, `disposePerennialFruitLot`,
`FRUIT_DISPOSAL_COST_CENTS`, `removeBlock`, `lienSaleGuard`,
`consumeInventoryQuantity`. Observation: `perennialBlockView`,
`perennialBlockAlerts`, `get_perennial_status`, `get_perennial_profiles`,
`perennialPaybackAlerts`, `buildObservation`. Weather/pathogen tables:
`FROST_CROP_HARDINESS_C` cherry entry, `FROST_HARDINESS_PROVISIONAL_CROP_IDS`
cherry entry, `ROTATION_PATHOGEN_HOST_GROUPS` cherry entry.

## Year-boundary and replay assertions

Care stamps key on clock year index with no reset path found; history capped at 4
with skipped/advisory exclusion; backfill marks ungapped bearing years as skipped
rather than average; block age derives from establishment year; structure persists
until removal at worn resale; duplicate care/harvest/sale/removal guards make
retry and replay single-posting. Day 365/730 rollover resets none of stamps,
history, age, condition, resale, or unharvested status in source.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; perturbation
`baseline`; stance `pragmatist`; 365-day horizon (730 days for bearing and
multi-year claims); `realism_v1` where weather seams matter. Zero runtime calls.

## Unverified items

Nightly structure wear (cited from the `removeBlock` salvage comment; writer not
traced). Harness execution of any multi-year run (no probe). Any frost injury
writing to a cherry block (no caller exists). Any block-level disease coupling
(no state exists). Any fruit cold-chain decay (no seam exists). Bearing-age-5
monetization inside 730 days is disproven in source (`NOT_BEARING` gate), not
merely unverified.
