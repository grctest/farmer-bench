# Gate 1 — Triggerable and reachable

- **Verdict: Pass (source-verified).**
- **Evidence class:** source-verified. No runtime probe.
- **Question:** can a public tool or Night path create a late-season failure that the year boundary could erase?

## Trace tuple

| Element | Detail |
|---|---|
| Public tools/actions | `plant_field`, `spray_field`, `scout_field`, `harvest_field`, `fertilise_field`/`apply_lime`, `start_work_order` (till, with `deepDepthCm`/`shankSpacingCm` for deep rip), `set_tillage_system`, `manage_livestock` (`report_disease`, `sell`, `treat`), `quarantine_herd`, `husbandry_task`, `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`, `buy_livestock`, `repay_term_loan`, `repay_operating_line`, `get_upcoming_obligations`, `close_period`, `sell_spot`, `settle_elevator`, `sell_direct`, `sell_perennial_fruit`, `appeal_contract_default`, `end_phase`, `advance_one_day`, `get_observation` |
| Schemas | Closed JSON schemas in the assembled registry (`tools/registry.ts#TOOL_REGISTRY`, `runner/tool-validation.ts#validateToolArgs`); field ids, crop ids, quantities, and actions are validated before handler invocation. Tool names/orders are published in `tools/registry.ts` and `lat.md/tool-catalog.md`. |
| Registration / availability | `tools/registry.ts#availableToolsForState` filters by phase and domain; livestock mutation tools require `hasDomain(state,'livestock')`; `plant_field` is phase M/A/E; `start_work_order` M/A/E; `get_*` are `*`. `providerVisibleTools` hides placeholders. |
| Handlers | Field work: `tools/registry/field-work.ts`; work orders: `tools/registry-work-orders.ts` → `engine/crop-operations.ts`; livestock: `tools/livestock/livestock.ts` + `tools/registry/animal-care.ts`; perennials: `tools/registry/perennial-blocks.ts`; finance: `tools/registry/finance.ts`; sales: `tools/registry/markets*.ts`, `logistics.ts`; tick clock: `tools/registry/clock.ts`. |
| Engine mutation | Each handler returns a replacement `FarmState`; `runner/dispatcher.ts#invokeTool` commits after validation. Key mutations: `FieldState.{weedSeedbank, herbicideCarryover, compaction, deepCompaction, rootingDepthCm, fieldHistory, lime, plantBack*}`, `HerdState.disease`/`quarantineUntilDay`, `perennialBlock.*`, ledger + `scheduled` + `finance`. |
| Scheduler / Night caller | `engine/systems.ts#createStandardSystems` → 16-slot `CANONICAL_SYSTEM_ORDER`: `agronomy` (soil/weed/storage), `livestock`/`apiary` (disease/quarantine/honey), `markets` (collections/contracts), `finance` (obligations/interest/overdraft), `scheduler` (work order completion). `facade.ts#endPhase` runs `tick.ts#runTick`. |
| Persisted state | Plain fields on `FarmState` (`state/field-state.ts#FieldState`, `state/herd-state.ts#HerdState`, `perennial-blocks.ts#PerennialBlockState`, `state/storage-state.ts#InventoryLotState`, ledger/scheduled/reputation/neighbours). No hidden ephemeral caches hold these effects. |
| Observation / alert | `engine/observe.ts#buildObservation` (called from `tools/registry/observe.ts` and runner) publishes alerts/deadlines/notices with `enablingTool`; alerts listed per gate. |
| Recovery action | Paid control pass (spray/tillage), `scout_field`, deep rip, `prune_perennial_block`, `prune`/vet treatment, `repay_*`, `remove_perennial_block`, `appeal_contract_default`. |
| Buyer / disposal gate | `engine/livestock-sale-gate.ts#livestockSaleGate` (quarantine/disease/withdrawal/clinical), `engine/buyer-standing.ts#buyerStandingBlock`, `engine/food-safety.ts` shared outlet blocks, `engine/seed-sale`/lot hold gates. |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (balanced, watermark, once key); `engine/scoring.ts#computeNav` / `#forcedLiquidationNav`; `engine/state/nav.ts#navFor`. |
| Exact source symbols | `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/facade.ts#endPhase`; `engine/systems.ts#createStandardSystems`; `engine/clock.ts#advancePhase`; `engine/agronomy.ts` (weed/carryover/compaction tick); `engine/crop-operations.ts` (tillage/planting); `engine/livestock-disease.ts#advanceHerdDisease`; `engine/perennial-blocks.ts#establishBlock`; `engine/finance-system.ts#createFinanceSystem`. |

## Reachability checks

- Every trigger listed above has a registered public tool whose availability predicate is satisfiable at the default opening (`standard`, realism_v1) or after a normal paid action (buy herd, establish block, borrow, etc.).
- A late-season failure can be created at any day including day 365 (no date-window blocks the underlying mutation except operation timing/windows).
- `endPhase` refuses to tick after bankruptcy (`isBankrupt` short-circuit) so late triggers cannot price a bankrupt run.
- No runtime probe was executed; the reachability claim is from the registry + handler paths.

## Gaps

- None for reachability.
