# Stage 1: Identity, catalog exclusion and discovery - `strawberry` (Strawberry planting)

## Stage verdict

**Fully functional (exposed, reachable, observable)** Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| PERENNIAL_PROFILES loads `strawberry` with published facts | src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES | source-verified | PASS - profile constants match the entity brief |
| orchard ids absent from annual crop catalog | src/farmbench/catalog/schemas.ts#CROP_IDS:43-61 | source-verified | PASS - CROP_IDS has 17 annual ids, no cherry/strawberry/apple/grape/peach |
| isPerennialCropId / isTrainingSystem admit the block | perennial-blocks.ts:169-176 | source-verified | PASS |
| get_perennial_profiles exposes catalogue-derived facts | tools/registry/perennial-blocks.ts:427-479 | source-verified | PASS - no caller-supplied display facts |
| exactly one registry entry; provider-visible | src/farmbench/tools/registry.ts#TOOL_REGISTRY:578-632, #uniqueness:635-644, #availableToolsForState:714-733, #providerVisibleTools:736-738, #exportToolSchemas:802-830 | source-verified | PASS - name uniqueness asserted at construction |

## Complete end-to-end trace

1. **Public tool/action + schema.** All nine block tools are declared once in `tools/registry/perennial-blocks.ts:117-555` with domain `field_work` and phases `M/A/E` or `*`; establish (`order 147`) and thin (`149`) declare closed `inputSchema` objects with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system` aliases and `dry_run`; the care/harvest/sale/removal entries take field/lot ids. `TOOL_REGISTRY` wraps them and asserts name uniqueness (`tools/registry.ts:578-644`).
2. **Registration and availability.** `providerVisibleTools()` keeps non-placeholders (`registry.ts:736-738`); `exportToolSchemas()` emits closed schemas (`:802-830`); `availableToolsForState(state, phase)` filters phase plus `available`/`prerequisite` predicates (`:714-733`). The `field_work` domain is active from the canonical opening; no hidden state is required to call the tools.
3. **Dispatcher execution.** `invokeTool` (`runner/dispatcher.ts:832`) validates with `validateToolArgs` (`tool-validation.ts:39`) and normalises aliases with `normalizeToolArgKeys` (`tools/registry-types.ts:325`) before the handler runs. Runtime success **not re-probed**.
4. **Handler and engine mutation.** `establishBlock`/`pruneBlock`/`thinFruit`/`harvestBlock`/`sellPerennialFruitLot`/`removeBlock` are synchronous pure reducers; the paid actions mutate `fields[].perennialBlock` and post exactly one ledger entry through `applyBlockWork` or `postLedgerEntry`.
5. **Scheduler/Night caller.** Perennial care is synchronous with owner-hour charging (`PERENNIAL_OWNER_HOURS`/`perennialCapacityGate`, tools/registry/perennial-blocks.ts:30-87); no work order is queued. Night settlement runs `structuresWearNight` (household-night.ts:14-32) and `computeNav` consumes the block structure (scoring.ts:559-565).
6. **Persisted state and invariants.** src/farmbench/engine/state/invariants-extra.ts:447-464 validates crop id, training system, established day, crop-load bounds and `yieldHistory.length <= 4`.
7. **Observation/alert.** src/farmbench/engine/perennial-blocks.ts#perennialBlockView:754-790 supplies age/load/next tool to observability.ts:507-516; src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:818-880 feeds observe-views.ts:2876 and observe-alerts.ts:2077.
8. **Ledger/NAV settlement.** src/farmbench/engine/lender.ts#lienSaleGuard:661-669; src/farmbench/engine/scoring.ts#structureNavBasisCents:276-298 / #computeNav:559-565. Establishment debits equipment/credits cash; care debits labor/credits cash; sale debits cash/credits crop_sales; removal debits cash/credits equipment.
9. **Exact source symbols.** src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES, src/farmbench/engine/perennial-blocks.ts#establishBlock:216-294, src/farmbench/engine/perennial-blocks.ts#harvestBlock:463-548, src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:555-645, src/farmbench/engine/perennial-blocks.ts#removeBlock:648-710, src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor:713-745, src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:818-880.
10. **Evidence class.** All rows are source-verified; no runtime-probed result is claimed.

## Stage-specific analysis

PASS - profile constants match the entity brief The entity facts are taken from the state/catalog profile, never from a caller label. See the stage index in `README.md` for the other stages of the loop.

## Runtime probe

**Not re-probed.** No dispatcher call, `bun test`, check chain or live model provider was run; any "PASS" above is a source-verified wiring or arithmetic finding only.

## Related findings

No stage-specific finding; see `findings-and-fixes.md` for entity-level findings.
