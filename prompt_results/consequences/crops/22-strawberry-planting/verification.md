# Verification (strawberry)

## Runtime statement

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full
checks, or live providers were run, and no dispatcher probe was authorized. All
chains are source-derived; no claim here asserts a dispatcher path succeeds.

## Source checks performed

Read the current prompt file, `prompts/consequences/README.md`, non-test
`lat.md/*.md` docs (including `crops.md` orchard husbandry and the provisional
register note), root `README.md` and `CHANGELOG.md` context,
`src/farmbench/engine/perennial-blocks.ts` in full,
`src/farmbench/tools/registry/perennial-blocks.ts` in full, and the frost,
pathogen, catalog, source-register, ledger, scoring, observe, and storage seams
listed below. Every cited `src/...#symbol` was verified by read or search; no id
or symbol is invented. `strawberry` is a `PERENNIAL_PROFILES` id, absent from
`CROP_IDS`, and the sole `FAST_BEARING_PERENNIAL_PROVISIONAL` crop. Prior reports
were treated as historical leads only.

## Symbols verified live with callers

Establishment and NAV: `establishBlock`, `perennialBlockValueCents`,
`blockStructureId` (exported), `postLedgerEntry`, `computeNav`,
`forcedLiquidationNav`. Care: `pruneBlock`, `thinFruit`, `applyBlockWork`,
`inWindow`, `perennialBlockToolEntries`, `perennialCapacityGate`,
`chargePerennialHours`, `careWindowData`, `PERENNIAL_OWNER_HOURS`. Yield and
provisional: `perennialBlockFactor`, `perennialQualityFactorForField`,
`recordBlockYield`, `recordBlockSkippedYear`, `harvestBlock`,
`MAX_BLOCK_YIELD_HISTORY`, `FAST_BEARING_PERENNIAL_PROVISIONAL`,
`fastBearingProvisionalHaircutPct`, `findSource`, `SOURCE_REGISTER`.
Sale/removal: `sellPerennialFruitLot`, `FRUIT_REFUSED_GRADES`,
`FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_FLOWER_LOT_CODE`, `disposePerennialFruitLot`,
`FRUIT_DISPOSAL_COST_CENTS`, `removeBlock`, `lienSaleGuard`,
`consumeInventoryQuantity`. Observation: `perennialBlockView`,
`perennialBlockAlerts`, `get_perennial_status`, `get_perennial_profiles`,
`perennialPaybackAlerts`, `buildObservation`. Weather/pathogen tables:
`FROST_CROP_HARDINESS_C` strawberry entry,
`FROST_HARDINESS_PROVISIONAL_CROP_IDS` strawberry entry,
`ROTATION_PATHOGEN_HOST_GROUPS` strawberry entry.

## Year-boundary and replay assertions

Care stamps key on clock year index with no reset path found; history capped at 4
with skipped/advisory exclusion; backfill marks ungapped bearing years as skipped;
block age derives from establishment year; provisional tags ride the lot across
harvest-to-sale and rollover; structure persists until removal at worn resale;
duplicate care/harvest/sale/removal guards make retry and replay single-posting.
Day 365/730 rollover resets none of stamps, history, age, condition, resale, tags,
or unharvested status in source.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; perturbation
`baseline`; stance `pragmatist`; 365-day horizon (730 days for second-season and
stand claims); `realism_v1` where weather seams matter. Zero runtime calls.

## Unverified items

Nightly structure wear (cited from the `removeBlock` salvage comment; writer not
traced). Harness execution of any two-season run (no probe). Any frost injury
writing to a strawberry block (no caller exists). Any block disease or stand-loss
coupling (no state exists). Any fruit cold-chain decay (no seam exists). The
unhaircut yield/price band is a provisional estimate, never a verified quote.
