# Verification — Strawberry planting block (`strawberry`)

## Read and traced

All non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; `plan-prompt/perennial-05-strawberry-planting.md`. Source-first trace: `tools/registry.ts#TOOL_REGISTRY:401` → `providerVisibleTools:541`/`exportToolSchemas:607` → `availableToolsForState:519` → `tool-validation.ts#validateToolArgs:30` → `registry-types.ts#normalizeToolArgKeys:311` → `dispatcher.ts#invokeTool:805` → nine handlers in `tools/registry/perennial-blocks.ts` → `engine/perennial-blocks.ts` → `agronomy.ts:1165`, `finance/household-night.ts#structuresWearNight`, `labor-system.ts#runNightDomainPasses:627` → `observe-views.ts:2794`/`observe-alerts.ts#perennialPaybackAlerts` → `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav` → `state/invariants.ts#assertStateInvariants`, `state/invariants-extra.ts:382–399`.

## Symbol/tool existence (grep)

Present: all cited `perennial-blocks.ts` symbols (`PERENNIAL_PROFILES`, `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem`, `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`, `FAST_BEARING_PERENNIAL_PROVISIONAL`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `recordBlockYield`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `perennialBlockFactor`, `perennialBlockAlerts`, `perennialBlockValueCents`, `blockStructureId` (private), `CROP_IDS`). Nine perennial tool names occur once each. `FAST_BEARING_PERENNIAL_PROVISIONAL` has exactly two live references: its declaration and `get_perennial_profiles`. Absences recorded as findings: `training_system` schema alias (P-10), strawberry market price (P-01), catalogue provisional/source entry (P-12/P-13). No cited symbol was silently dropped.

## Arithmetic checked without runtime

`age = 1` in the establishment year, so the one-year bearing gate opens and `harvestBlock` can mint a FRUIT lot — source-derived, not probed. `perennialBlockValueCents = max(1, round(acres × 600,000 × costFactor))`; nominal maximum gross per acre `14,000 × 110 × 1.38 = 2,125,200¢` rests on the explicitly unverified provisional price. `spotQuoteForLot` finds no strawberry price, so `sellSpotLot` throws before posting. All source-derived.

## Not done

No `bun test`, check chain, dispatcher probe or live provider. No source, test, catalog, config or `lat.md/` change. Runtime not re-probed; committed artifacts are dated intent only. No fixed-seed success or profitability claimed.
