# Stage 11: Failure modes and recovery - `cherry` (Cherry orchard)

## Stage verdict

**Fully functional (source-verified rejection paths)** Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| non-empty field | src/farmbench/engine/perennial-blocks.ts#establishBlock:233-242 | source-verified | FIELD_OCCUPIED |
| insufficient cash | src/farmbench/engine/perennial-blocks.ts:244-246 / :319-321 / :364-366 | source-verified | INSUFFICIENT_FUNDS |
| out-of-window prune/thin | src/farmbench/engine/perennial-blocks.ts:309-311 / :354-356 | source-verified | PRECONDITION_FAILED |
| repeat work same year | src/farmbench/engine/perennial-blocks.ts:312-314 / :357-359 | source-verified | PRECONDITION_FAILED |
| NOT_BEARING / low grade | src/farmbench/engine/perennial-blocks.ts:476-477 / :502-509 | source-verified | specific codes |
| lien-blocked sale | src/farmbench/engine/perennial-blocks.ts:586-589 | source-verified | SALE_REQUIRES_LIEN_RELEASE |
| no mutation on failed action | src/farmbench/engine/perennial-blocks.tsguard-before-write pattern | source-verified | PASS |

## Complete end-to-end trace

1. **Public tool/action and exact schema.** Nine `field_work` tools are declared once in `tools/registry/perennial-blocks.ts` (orders 147 `establish_perennial_block`, 148 `prune_perennial_block`, 149 `thin_perennial_fruit`, 150.5 `harvest_perennial_block`, 150.55 `sell_perennial_fruit`, 150.6 `record_block_yield`, 150.7 `remove_perennial_block`, 150.85 `get_perennial_profiles`, 150.8 `get_perennial_status`). Establish (`:127-179`) and thin (`:261-288`) carry closed `inputSchema` objects with `fieldId`/`field_id` and `cropId`/`crop`/`crop_id` or `trainingSystem`/`training_system` aliases; the remaining actions take field/lot ids. `TOOL_REGISTRY` (`tools/registry.ts:578`) asserts name uniqueness (`registry.ts:635-644`). **source-verified**.

Stage focus: every guard returns before mutation, so no failed action mints a lot or cash; the one exception is code specificity at the tool boundary (CH-03).

2. **Registration and availability.** `providerVisibleTools` (`tools/registry.ts:736-738`) keeps non-placeholders; `exportToolSchemas` (`:802-830`) emits the closed schemas; `availableToolsForState` (`:714-733`) filters phase and prerequisites. The `field_work` domain is active from the canonical opening, so a correct agent needs no hidden caller state to reach the block tools. **source-verified**.

3. **Dispatcher execution.** `invokeTool` (`runner/dispatcher.ts:835`, core `:918`) validates with `validateToolArgs` (`engine/tool-validation.ts:39`) and normalises aliases with `normalizeToolArgKeys` (`tools/registry-types.ts:325`) before the handler runs. Runtime success **not re-probed**; this entry documents wiring only.

4. **Handler and engine mutation.** Pure reducers in `perennial-blocks.ts`: `establishBlock:216-294`, `pruneBlock:297-335`, `thinFruit:338-381`, `applyBlockWork:384-417`, `recordBlockYield:420-460`, `harvestBlock:463-548`, `sellPerennialFruitLot:555-645`, `removeBlock:648-710`. The tool layer adds a single owner-hour gate and charge (`perennialCapacityGate`/`chargePerennialHours`, `tools/registry/perennial-blocks.ts:42-87`). **source-verified**.

5. **Scheduler/Night caller.** All paid care and harvest actions are synchronous with owner-hour charging (`PERENNIAL_OWNER_HOURS`, registry `:30-33`); no work order is queued. Night wear writes the structure condition (`engine/finance/household-night.ts:28`) and `computeNav` (`engine/scoring.ts:757`) consumes the block structure. `runTick` is `engine/tick.ts:80`. **source-verified**.

6. **Persisted state and invariants.** `PerennialBlockState` lives on `fields[]` (`engine/state/field-state.ts`); `assertStateInvariants` (`engine/state/invariants.ts:106`) and `invariants-extra.ts:447-464` validate crop id, training system, crop-load bounds, established day and `yieldHistory.length <= MAX_BLOCK_YIELD_HISTORY` (4). **source-verified**.

7. **Observation and alert.** `perennialBlockView` (`perennial-blocks.ts:754-790`) and `perennialQualityFactorForField` (`:799-806`) feed `get_field_status` (`tools/registry/observability.ts:513-522`) and `observe-alerts.ts:2082-2097`. `perennialBlockAlerts` (`perennial-blocks.ts:818-880`) feeds the observation tail (`engine/observe-views.ts:2925`). **source-verified**.

8. **Ledger and NAV settlement.** `postLedgerEntry` (`engine/ledger.ts:141`) is single-writer: establishment debits equipment/credits cash, care debits labor/credits cash, sale debits cash/credits crop_sales, removal debits cash/credits equipment. `lienSaleGuard` (`engine/lender.ts:661`) gates sale; `structureNavBasisCents` (`engine/scoring.ts:276-298`) and `computeNav` (`:757`) carry the block structure. **source-verified**.

9. **Exact source symbols.** `perennial-blocks.ts#PERENNIAL_PROFILES:36-122`, `#isPerennialCropId:169`, `#isTrainingSystem:174`, `#perennialBlockValueCents:184`, `#establishBlock:216`, `#pruneBlock:297`, `#thinFruit:338`, `#applyBlockWork:384`, `#recordBlockYield:420`, `#harvestBlock:463`, `#sellPerennialFruitLot:555`, `#removeBlock:648`, `#perennialBlockFactor:713`, `#perennialBlockView:754`, `#perennialQualityFactorForField:799`, `#perennialBlockAlerts:818`; `tools/registry/perennial-blocks.ts#perennialBlockToolEntries:117`; `catalog/schemas.ts#CROP_IDS:43`. **source-verified**.

10. **Evidence class.** Every source row above is **source-verified** from the current tree; design intent from `lat.md/crops.md#Orchard and perennial husbandry` and `lat.md/plan-prompts.md` is **committed-artifact** only. No runtime outcome is claimed.

## Stage-specific analysis

All guards are pure early returns; `applyBlockWork` is only reached after window, annual and cash checks. A low grade still mints a lot but prices it at the 0.85/0.65 factor rather than rejecting it, which is the intended recovery path.

## Runtime probe

**Not re-probed.** No dispatcher call, `bun test`, check chain or live model provider was run; any PASS above is source-verified wiring or arithmetic only.

## Related findings

- **CH-03 (Medium)** Duplicate code collapsed
