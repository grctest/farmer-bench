# Gate 01 — Triggerable and reachable

A public intake, store, dry, cool, collect or Night path can create the storage failure.

## Trace tuple

- **Public tool/action and schema**: `store_grain`, `manage_storage`, `store_root_crop`, `hold_produce`, `configure_root_store`, `manage_dairy`, `bale_forage`, `collect_waste`, `sell_product`, `process_livestock`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler**: storage/dairy/forage registry handlers.
- **Engine mutation**: lot moisture/temperature/hold, tank temperature, forage storage.
- **Scheduler/Night caller**: `agronomy`, `livestock`, `markets` slots in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `InventoryLotState`, `HerdState.tankTempC`/`pickupMisses`, `WasteState`.
- **Observation/alert**: storage/cold-chain notices.
- **Recovery action**: dry, aerate, cool, clean, dispose.
- **Buyer/disposal gate**: [[src/farmbench/engine/drying.ts#effectiveGradeForLot]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbol**: [[src/farmbench/engine/tick.ts#runTick]].
- **Evidence class**: source-verified.

## Assessment

Each storage failure is reachable: wet intake and undried holding (grain), warm tank and missed pickup (milk), uncooled flowers, overheld produce, wet bales, held honey, liened fish. No prose-only path was needed.

**Result: PASS.**
