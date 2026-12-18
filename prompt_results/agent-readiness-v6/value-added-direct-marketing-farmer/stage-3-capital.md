# Stage 3 - Capital: processing and post-harvest lines

## Question
Do `build_processing_line` and `build_postharvest_line` validate the kind, post capital once, create NAV-bearing structures with unique ids and daily capacity, and require real cash?

## Public surface traced

| Element | Processing line | Post-harvest line |
|---|---|---|
| Registry entry | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` order 144.2, `field_work`, phase `M/A/E` | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` order 141, `field_work`, phase `M/A/E` |
| Handler | `build_processing_line` invoke 95-105: `kind`/`lineKind` -> `isProcessingLineId` -> `buildProcessingLine` | `build_postharvest_line` invoke 82-99: `lineKind`/`kind` -> `isPostharvestLineId` -> `buildPostharvestLine` |
| Engine | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` 739-813 | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` 367-441 |
| Kind guard | `UNKNOWN_PRODUCT` before any mutation | `UNKNOWN_PRODUCT` before any mutation |
| Duplicate guard | one per kind -> `ALREADY_INSTALLED` (749-751) before the ledger | one per kind -> `ALREADY_INSTALLED` (375-377) before the ledger |
| Record cap | `MAX_PROCESSING_LINES` = 6 | `MAX_POSTHARVEST_LINES` = 8 |
| Cash guard | `INSUFFICIENT_FUNDS` when `cashCents < capitalCents` (755-757) | same (381-383) |
| Id | `VAL-<kind>-<yearIndex>-<day>-<lines.length+1>` | `POST-<yearIndex>-<lines.length+1>` |
| Ledger | balanced `equipment` debit / `cash` credit; `finance.cashCents` recomputed from the ledger | same |
| Structure | appended with `capacity: capacityKgPerDay`, `capacityUnit: 'kg/day'`, `condition: 100`, `resaleValueCents: capitalCents` | same, plus `conditionPct: 100` on the line record |
| NAV | `scoreFarmRun`/`computeNav` values `state.structures` through `structureNavBasisCents` (the same id), so the purchase is NAV-neutral at par | same |

## Structure sale and release
- `src/farmbench/tools/registry/structures.ts#structureInUse` refuses the sale when the id is an owned line, pointing at `manage_storage`, `move_herd` or `draw_machine_from_layup`; it also refuses positive inventory, housed herds, active work orders and a pledged structure (`SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`).
- `sell_structure` prices the conditioned resale through `machinery.ts#auctionSettlement` (3% commission + 15,000c transport) and books a balanced cash/structures/income-or-loss entry. Caller price and transport keys are echoed as ignored.
- `decommissionProcessingLine` / `decommissionPostharvestLine` exist in the engine but have **no production caller** (only `tests/unit/engine/structure-line-lifecycle.test.ts` imports them). The public release path is `sell_structure`.

## Capacity, condition and wear
- Processing capacity is per line and per day: `PROCESSING_LINES[kind].capacityKgPerDay`, enforced in `processValueAddedBatch` (955-970, 1148-1153) and read back by `get_value_added_status`.
- Post-harvest capacity is per line and per day in `postharvest.processedKg` (`processHarvestLot` 557-570).
- `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts`) lowers `state.structures[].condition` every 30th day, which lowers resale value through `structureResaleValueAtCondition`. **No live writer ages `PostharvestLineState.conditionPct`, and `ProcessingLineState` has no condition at all**; `processValueAddedBatch`/`processHarvestLot` never read structure condition. Capacity therefore never degrades and there is nothing to repair.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | one entry per tool, correct domain/phase, `kind` in the argument surface | source-verified |
| Reachable | Pass | cash + phase are the only prerequisites | source-verified |
| Executed | Pass | handler -> engine -> ledger -> structure -> line record | source-verified |
| Effective | Pass for capital/NAV; Partial for wear | structure and line persist; condition does not affect capacity | source-verified |
| Observable | Pass | `get_value_added_status`/`get_postharvest_status` list lines and resale | source-verified |
| Settled and durable | Pass | balanced posting, cash recomputed from the ledger, structure in NAV | source-verified |
| Repeatable | Pass | duplicate kind refused; cap enforced | source-verified |

## Findings raised here
- VA-07 (Low): line condition/wear is dead state for capacity; only the structure's resale value moves.
- VA-01 (High): a line's output can be produced from pledged raw lots (see processing).
