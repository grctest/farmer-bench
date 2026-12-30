# 02 — Balancing

## Scope
Trace `manage_livestock action=minerals` and its `mineral` / `mineral_supplement` / `supplement_minerals` aliases. Verify `inventoryLotId`, positive `quantityKg`, accepted `mineral-mix` / `sheep-mineral` products, inventory debit, `clearDeficiencies` behaviour, health change and Night reserve consumption.

## Evidence matrix

| Sub-check | Public tool / exact schema | Registration & availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Action exposure | `manage_livestock` — domain `livestock`, `action: 'manage'`, phase `M/A/E`; `available: state.livestock.length > 0`, `prerequisite: 'livestock'`; generated schema admits `action`, `herd_id`/`herdId`, `inventoryLotId`/`lot_id`, `quantity_kg` (normalized to `quantityKg`), `clear_deficiencies` (boolean, normalized to `clearDeficiencies`), `product_id` | `livestockToolEntries` order 81; one registry entry (`TOOL_BY_NAME` throws on duplicates); `providerVisibleTools` includes it | `manageLivestock` → `manageLivestockFollowups` → `FOLLOWUP_ACTION_HANDLERS` | See below | Night tick `advanceHerdForTick` → `thermalReserveForHerd` → `applyMineralTick` | — | — | — | `registry-livestock.ts#manageLivestock`, `registry-livestock-followups.ts#manageLivestockFollowups` (current owner; the prompt's `registry-livestock.ts#manageLivestockFollowups` path is stale) | source-verified |
| Aliases | `minerals`, `mineral`, `mineral_supplement`, `supplement_minerals` all map to `mineralsFollowup` | `FOLLOWUP_ACTION_HANDLERS` at `registry-livestock-followups.ts:1596` | same | same | — | — | — | — | `FOLLOWUP_ACTION_HANDLERS` | source-verified |
| Lot/product validation | Reads `inventoryLotId`; requires lot with `productId ∈ {mineral-mix, sheep-mineral}` and `unit === 'kg'`; otherwise `INSUFFICIENT_INVENTORY` with `accepted` list. Does not check `herd.minerals` exists. | Handler-level, after `manageLivestock` found the herd (`UNKNOWN_ID` otherwise) | `mineralsFollowup` | No mutation on rejection | — | — | Returns `accepted: ['mineral-mix','sheep-mineral']` | — | `registry-livestock-followups.ts:692` | source-verified |
| Quantity validation | `numberArg(input,'quantityKg',0)`; rejects `!finite`, `<= 0`, or `> lot.quantity` with `VALIDATION_ERROR`; accepts fractional positive values | Handler | `mineralsFollowup` | None on rejection | — | Inventory never negative (invariant) | — | — | same | source-verified |
| Inventory debit | Debits `quantityKg` from the named lot (pro-rata value reduction, `valueCents` floored at 0) | Handler | `mineralsFollowup` | `state.inventory[lotIndex]` updated before return | — | Invariant `assertInventorySeams` bounds inventory | — | **No ledger posting** for mineral consumption (F-07) | `mineralsFollowup` | source-verified |
| Supplementation + health | `supplementMinerals(herd, quantityKg, clock, [], productId)`; adds `quantityKg` to `herd.minerals.inventoryKg`, stamps `lastSupplementedYearIndex/Day` and `lastProductId`, raises `healthPct` by +0.5 (capped 100) | Engine | `supplementMinerals` | Persists `HerdMineralState` | — | `inventoryKg` finite ≥0; `validOptionalDate`; `deficiencyFlags` ≤16 non-empty strings | — | — | `livestock-nutrition.ts#supplementMinerals` | source-verified |
| Balancing / `clearDeficiencies` | `clearDeficiencies`/`clear_deficiencies` is accepted by the schema as a boolean but **ignored** by the handler (echoed in `ignoredArgs`). One oldest real flag is cleared when `mineralBalancingDose` finds `inventoryKg ≥ 2×dailyNeed` | Handler + engine | `mineralBalancingDose`, `setMineralDeficiencies` | `deficiencyFlags` filtered to drop the single cleared flag | `applyMineralTick` also clears one oldest flag at Night under the same cover rule | Persisted flags bounded to 16 | Emits `MINERAL_BALANCED` notice from the tick when a flag clears | — | `livestock-nutrition.ts#mineralBalancingDose` (316), `#applyMineralTick` (163) | source-verified |
| Night reserve consumption | Not a tool; runs on the Night tick: `dailyNeedKg = head × 0.02 / 4` per tick; adds `'minerals low'` when `inventoryKg < 2×` that tick's need; at Night consumes one extra day's need (`head × 0.02`) to clear one oldest flag | Engine tick | `applyMineralTick` | `herd.minerals.inventoryKg` and flags updated in the tick patch | `thermalReserveForHerd` (`livestock-tick.ts:325`) | Invariants | `MINERAL_BALANCED` notice | — | `livestock-nutrition.ts#applyMineralTick` | source-verified |

## Trace

- **Exposed**: exactly one `manage_livestock` entry; `action` string schema; additional aliases handled inside the followup table.
- **Reachable**: `manage_livestock` requires a live herd; the opening layer herd satisfies it. Mineral lots are purchasable via `order_input` (catalog: `mineral-mix` 200 c/kg, `sheep-mineral` 240 c/kg).
- **Executed**: validation happens before mutation; the handler mutates inventory, mineral reserve, flags, and (on copper) health/head/treatments. `clearDeficiencies` is deliberately ignored and echoed as `ignoredArgs`.
- **Effective**: reserve cover and flags drive the Night `applyMineralTick`; flags feed `deficiencySeverity` → health/condition/mortality in the tick.
- **Observable**: `clearDeficiencies` echo, `clearedFlags`, `minerals`, `balance` (`mineralBalanceReport`), `ignoredArgs`.
- **Settled & durable**: inventory decrement persists; the ledger does not record a consumption expense (F-07); NAV still falls through inventory valuation.
- **Repeatable**: dosing, balancing and Night consumption repeat without state corruption (subject to F-05 duplicate-id case and F-04 nightly copper case).

## Stage result

- **Partially functional** (source-verified). The core balancing loop is wired; `clearDeficiencies` is intentionally ignored (not a defect, but the schema advertises a boolean that does nothing beyond echoing). The main gap is the missing ledger expense posting for mineral consumption (F-07).
- Runtime behaviour: **not re-probed**.

