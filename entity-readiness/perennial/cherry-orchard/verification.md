# Verification — Cherry orchard block (`cherry`)

## Read and traced

All non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; `plan-prompt/perennial-04-cherry-orchard.md`. Source-first trace: `tools/registry.ts#TOOL_REGISTRY:401` → `providerVisibleTools:541`/`exportToolSchemas:607` → `availableToolsForState:519` → `tool-validation.ts#validateToolArgs:30` → `registry-types.ts#normalizeToolArgKeys:311` → `dispatcher.ts#invokeTool:805` → nine handlers in `tools/registry/perennial-blocks.ts` → `engine/perennial-blocks.ts` → `agronomy.ts:1165`, `finance/household-night.ts#structuresWearNight`, `labor-system.ts#runNightDomainPasses:627` → `observe-views.ts:2794`/`observe-alerts.ts#perennialPaybackAlerts` → `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav` → `state/invariants.ts#assertStateInvariants`, `state/invariants-extra.ts:382–399`.

## Symbol/tool existence (grep)

Present: all cited `perennial-blocks.ts` symbols (`PERENNIAL_PROFILES`, `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem`, `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`, `FAST_BEARING_PERENNIAL_PROVISIONAL`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `recordBlockYield`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `perennialBlockFactor`, `perennialBlockAlerts`, `perennialBlockValueCents`, `blockStructureId` (private), `CROP_IDS`). Nine perennial tool names occur once each. Absences recorded as findings: `training_system` schema alias (P-10), cherry market price (P-01), catalog provisional entry (P-12). No cited symbol was silently dropped.

## Arithmetic checked without runtime

`age = 1 < 5` in the establishment year, so `harvestBlock` must return `NOT_BEARING`; `perennialBlockValueCents = max(1, round(acres × 2,000,000 × costFactor))`; maximum gross per acre at bearing `10,000 × 90 × 1.38 = 1,242,000¢` below establishment cost; `spotQuoteForLot` finds no cherry price, so `sellSpotLot` throws before posting. All source-derived; none runtime-probed.

## Not done

No `bun test`, check chain, dispatcher probe or live provider. No source, test, catalog, config or `lat.md/` change. Runtime not re-probed; committed artifacts are dated intent only. No fixed-seed success claimed.
