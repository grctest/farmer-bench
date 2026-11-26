# Verification — Grape vineyard block (`grape`)

## Read and traced

All non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; `plan-prompt/perennial-02-vineyard-grape.md` (all six sections). Source-first trace: `tools/registry.ts#TOOL_REGISTRY:401` → `providerVisibleTools:541` → `exportToolSchemas:607` → `availableToolsForState:519` → `tool-validation.ts#validateToolArgs:30` → `registry-types.ts#normalizeToolArgKeys:311` → `dispatcher.ts#invokeTool:805` → the nine handlers in `tools/registry/perennial-blocks.ts` → `engine/perennial-blocks.ts` → `agronomy.ts:1165`, `finance/household-night.ts#structuresWearNight`, `labor-system.ts#runNightDomainPasses:627` → `observe-views.ts:2794`/`observe-alerts.ts#perennialPaybackAlerts` → `ledger.ts#postLedgerEntry` and `scoring.ts#computeNav` → `state/invariants.ts#assertStateInvariants` and `state/invariants-extra.ts:382–399`.

## Symbol/tool existence (grep)

Present and verified: `PERENNIAL_PROFILES`, `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem`, `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`, `FAST_BEARING_PERENNIAL_PROVISIONAL`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `recordBlockYield`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `perennialBlockFactor`, `perennialBlockAlerts`, `perennialBlockValueCents`, `inWindow`, `daysPastWindow`, `blockStructureId` (private), `CROP_IDS`. Nine perennial tool names each occur once. Absences recorded as findings: `training_system` schema alias (P-10), grape market price (P-01), catalog provisional entry (P-12). No cited symbol was silently dropped.

## Arithmetic checked without runtime

- `age = yearIndex − establishedYearIndex + 1`; in the establishment year `age = 1 < 3`, so `harvestBlock` must return `NOT_BEARING`. Source-derived impossibility, not a probe.
- `perennialBlockValueCents = max(1, round(acres × 2,200,000 × costFactor))`.
- Maximum gross per acre at bearing: `8,000 × 80 × 1.15 × 1.2 = 883,200¢`, below establishment cost.
- `spotQuoteForLot` finds no `grape` price key, so `sellSpotLot` throws before posting.

## Not done

No `bun test`, check chain, dispatcher probe or live provider. No source, test, catalog, config or `lat.md/` change. Runtime behaviour not re-probed; committed artifacts are dated intent only, and no fixed-seed success is claimed.
