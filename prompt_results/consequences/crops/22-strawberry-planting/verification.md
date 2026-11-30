# Verification — strawberry planting block

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full checks,
live providers, or fixed-seed public-dispatcher probes were executed; no calls were
made and no hashes exist. Every claim below is source-derived.

## Source checks performed

- Read `src/farmbench/engine/perennial-blocks.ts` in full (930 lines): profiles,
  provisional register + haircut fallback, establishment, prune/thin windows and
  once-per-year guards, `applyBlockWork` ledger posting, `recordBlockYield` advisory
  rules, `harvestBlock` bearing/duplicate/lot/provisional logic, `sellPerennialFruitLot`
  lien/book-value settlement, `removeBlock` worn-resale salvage, `perennialBlockFactor`
  arithmetic + clamp, `perennialBlockView`, `perennialBlockAlerts`.
- Read `src/farmbench/tools/registry/perennial-blocks.ts` (owner hours 4/2/2/3/2,
  `perennialCapacityGate`, `chargePerennialHours`, `careWindowData`, all eight tool
  entries and their order ids).
- Read `src/farmbench/engine/calibration.ts` head (not directly in this prompt's path;
  confirms no interaction with perennial care).
- Verified `FROST_CROP_HARDINESS_C` contents (`water-rights.ts`): no `strawberry`.
- Verified `ROTATION_PATHOGEN_HOST_GROUPS` contents (`crop-quality.ts`): no `strawberry`.
- Verified `postLedgerEntry` exists (`ledger.ts`) and `lienSaleGuard` exists
  (`lender.ts`); verified `computeNav` / `forcedLiquidationNav` exist (`scoring.ts`);
  verified `buildObservation` exists (`observe.ts`) with perennial alerts wired via
  `observe-views.ts`.

## Symbols verified (definition + caller read)

`PERENNIAL_PROFILES`, `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem`,
`TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`,
`FAST_BEARING_PERENNIAL_PROVISIONAL`, `fastBearingProvisionalHaircutPct`,
`blockStructureId`, `perennialBlockValueCents`, `establishBlock`, `pruneBlock`,
`thinFruit`, `inWindow`, `applyBlockWork`, `recordBlockYield`, `harvestBlock`,
`sellPerennialFruitLot`, `removeBlock`, `perennialBlockFactor`,
`perennialBlockView`, `perennialQualityFactorForField`, `perennialBlockAlerts`,
`perennialBlockToolEntries`, `perennialCapacityGate`, `chargePerennialHours`,
`careWindowData`, `PERENNIAL_OWNER_HOURS`, `postLedgerEntry`, `accountBalanceCents`,
`lienSaleGuard`, `consumeInventoryQuantity`, `rngPhaseCoordinate`, `uniform`,
`findSource`, `SOURCE_REGISTER`, `computeNav`, `forcedLiquidationNav`.

## Design docs consulted

Non-test `lat.md/*.md` files plus root `README.md` and `CHANGELOG.md` were consulted as
the implementation map (`agent-readiness.md`, `tool-catalog.md`, `tools.md`,
`navigation.md`, `crops.md`, `scoring.md` among them). No status was taken from
`plans/`, `deferred/` or prior prompt text. No `lat` semantic search was required;
direct reads and grep sufficed.

## Year-boundary and replay assertions (source-derived, not executed)

- Day 365/730: stamps, `yieldHistory` (<=4), age derivation, structure
  condition/resale, provisional tags and unharvested absence all persist by
  construction; no reset statement exists in the traced modules.
- Retry: `PRECONDITION_FAILED`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`,
  `NO_SUCH_LOT`, `NO_PERENNIAL_BLOCK`, `SALE_REQUIRES_LIEN_RELEASE` precede mutation,
  so duplicate care/harvest/sale/removal and replayed sequences cannot double-post.
- Biennial accounting activates in season 2 (needs >= 2 non-advisory records); the
  730-day horizon is required for any stand-loss/second-season claim, none of which
  could be verified because the state does not exist.

## Run identity

Seeds 1/2/3, ruleset `standard`, full observability, herd detail, baseline
perturbation, standard difficulty, pragmatist stance, 365-day horizon (730 for
year-boundary/second-season assertions). Opening scenario: one field with an
established `strawberry` block at target load, empty yield history.

## Unverified items

- Absolute economics of the provisional 14,000 lb/ac at 110¢/lb estimate (plan-supplied,
  pending a sourced variety trial — disclosed by design, not validated here).
- Nightly structure-wear rate constants (referenced via salvage basis, not re-derived).
- Any runtime dispatcher behavior: explicitly not probed, so no success path is
  claimed beyond what the code's preconditions and mutations establish.
