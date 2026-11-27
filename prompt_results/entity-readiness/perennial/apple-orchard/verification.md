# Verification — Apple orchard block (`apple`)

## What was read and traced

- **Design docs:** all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`. Current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`) treated as current; `plans/` and `deferred/` not used for status. `lat.md/crops.md:57–61`, `lat.md/plan-prompts.md:25–29`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-domains.md` were the primary intent sources.
- **Prompt:** `plan-prompt/perennial-01-apple-orchard.md`, all six sections, including the deliberate instruction to flag the age-based salvage claim.
- **Source-first trace:** `TOOL_REGISTRY` (`tools/registry.ts:401`) → `providerVisibleTools` (`:541`) / `exportToolSchemas` (`:607`) → `availableToolsForState` (`:519`) → `validateToolArgs` (`runner/tool-validation.ts:30`) / `normalizeToolArgKeys` (`tools/registry-types.ts:311`) → `invokeTool` (`runner/dispatcher.ts:805`, core `:888`) → nine handlers in `tools/registry/perennial-blocks.ts` → the engine functions in `engine/perennial-blocks.ts` → `agronomy.ts:1165`, `finance/household-night.ts#structuresWearNight`, `labor-system.ts#runNightDomainPasses` → `observe-views.ts:2794` / `observe-alerts.ts#perennialPaybackAlerts` → `ledger.ts#postLedgerEntry` and `scoring.ts#computeNav` → `state/invariants.ts#assertStateInvariants` and `state/invariants-extra.ts:382–399`.

## Symbol and tool-name existence checks (grep)

Verified present: `PERENNIAL_PROFILES`, `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem`, `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`, `FAST_BEARING_PERENNIAL_PROVISIONAL`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `recordBlockYield`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `perennialBlockFactor`, `perennialBlockAlerts`, `perennialBlockValueCents`, `inWindow`, `daysPastWindow`, `blockStructureId`, `CROP_IDS`. Tool names verified exactly once: `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status`. `blockStructureId` exists but is **not exported** (private helper at `perennial-blocks.ts:169`); no missing cited symbol was silently dropped.

Absent-but-cited items recorded as findings: the `training_system` alias is read by the handler but absent from the exported schema (P-10); no market price record exists for `apple` anywhere in `markets.ts` or the market catalog (P-01); no `perennial` entry exists in the catalog provisional/source registers (P-12).

## Arithmetic checked without runtime

- `age = clock.yearIndex − establishedYearIndex + 1`; on day 1–365 of the establishment year `age = 1 < 4`, so `harvestBlock` must return `NOT_BEARING` (**source-derived impossibility**, not a probe).
- `perennialBlockValueCents = max(1, round(acres × 1,800,000 × costFactor))`; structure condition 100 at establishment.
- Maximum settlement value per acre at bearing is bounded by `20,000 × 45 × 1.15 × 1.2 = 1,242,000¢`, below the 1,800,000¢/ac establishment cost.
- `spotQuoteForLot` returns price 0 for `apple` because `marketPrice()` looks up `state.pricesCents['apple'] ?? 0` and no such key is seeded; `sellSpotLot` therefore throws before posting.

## Explicitly not done

- No `bun test`, no full check chain, no dispatcher probe, no live model provider, no `lat check` run as part of the audit.
- No source, test, catalog, configuration or `lat.md/` file was modified; only this `entity-readiness/perennial/apple-orchard/` folder was written.
- **Runtime behaviour is not re-probed.** Committed artifacts (README reference seed, CHANGELOG remediation notes, prior audits) are dated evidence of intent only; no claim of a successful fixed-seed season is made.
