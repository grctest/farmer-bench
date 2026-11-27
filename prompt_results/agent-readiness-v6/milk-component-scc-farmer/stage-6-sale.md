# Stage 6 — Sale

## Stage verdict

Partially functional. `collect product=milk unit=kg` mints a catalog-valued lot and `sell_product product=milk` applies withdrawal, SCC, temperature, spoilage and component gates with state-derived truth; the collect-side caller temperature override breaks full gate parity (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=collect product=milk unit=kg`, raw-lot minting and `sell_product product=milk`: withdrawal/SCC/temperature parity, caller overrides, spoilage, cash and processor acceptance.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `sell_product` via `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:176`. | source-verified |
| Provider schema / fallback / aliases | `sell_product` admits `product`, `qty`/`quantity`, `channel`, `pickupDay`; `tankTempC` is listed in ignored caller args (`registry-livestock-sales.ts:199-213`). `manage_livestock` admits `tankTempC` and reads it at collect (:727-730). | source-verified |
| Dispatcher validation | `validateToolArgs`; safe-integer `quantity` required at sale; price keys rejected. | source-verified |
| Handler | `collectLivestock` checks `checkLivestockSaleAllowed`, `milkAndBlock`, `milkCollectValueCents` and mints lot `LIV-{herd}-{year}-{day}-{phase}-{n+1}` (:690-895); `sellLivestockProduct` re-checks gates and settles (:453-754). | source-verified |
| Engine mutation | `src/farmbench/engine/dairy-operations.ts#milkAndBlock`, `#tankDumpShare`, `#milkSpoilageShare`, `#milkSettlementValueCents`; `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`. | source-verified |
| Scheduler / Night caller | No Night caller for sale; Night tick maintains tank/SCC/productUnits truth that sale reads. | source-verified |
| Persisted state / invariants | Lots have safe-integer quantity/value and origin; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks inventory and cash/ledger. | source-verified |
| Observation | Collect result discloses `scc`, components, `netPriceMultiplier`, `milkGrade`; sale result discloses `tankDumpShare`/spoilage. | source-verified |
| Ledger / NAV / scoring | Collect debits inventory, credits `livestock_sales`; sale debits cash, credits inventory by book value; `scoreFarmRun` sees cash and remaining inventory. | source-verified |

## Positive path

A clean, cool, low-SCC herd collects kg milk into a lot and sells it at catalog value times the component/SCC multiplier minus any graded dump/spoilage, posting cash once.

## Negative / guard path

Withdrawal → `WITHDRAWAL_BLOCKED`; SCC >400 → `SCC_DUMPED`; warm tank ≥9 C → `COOLER_FAILURE`; catalog price override → `INVALID_SALE`; insufficient inventory → `INSUFFICIENT_INVENTORY`; residue rejection posts a bounded fine and standing loss.

## Citations

`src/farmbench/tools/livestock/registry-livestock.ts:690-895`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:189-754,817-946`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/dairy-operations.ts#milkAndBlock`.

## Stage findings

- **MC-02 — Medium:** caller `tankTempC` is trusted at collect but explicitly ignored at sale; the two outlets do not enforce identical temperature truth from persisted state.
