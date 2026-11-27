# Stage 1 — Identity and catalog — `crop protection SKUs`

`catalog/data/products/crop_protection.json` supplies five validated catalog SKUs. The prompt-cited `applySpray` symbol does not exist; the live symbols are `applySprayWorkOrder` and `applySprayLabelChecks`.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `crop_protection.json` supplies 5 SKUs with prices/units/provenance | source-verified | PASS | src/farmbench/catalog/data/products/crop_protection.json:4-55 |
| `ProductCatalogSchema`/`loadProductCatalog`/`CROP_IDS` validate identity | source-verified | PASS | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| `spray_field` registration single and provider-visible | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:134; registry.ts:541 |
| Prompt-cited `applySpray` absent; real handler `applySprayWorkOrder` | source-verified | FINDING (Low) | src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:965; grep: no standalone `applySpray` |
| `applySprayLabelChecks` is the label authority | source-verified | PASS | src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks:91 |

## Full trace

- **Public tool/action + exact schema.** `spray_field` (field_work, M/A/E) requires field/product/rate alternatives (`registry.ts#REQUIRED_TOOL_ARGS:281-285`); optional growth stage, machine/operator, zones, nozzle/pressure/boom/water volume, tank mix.
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453`, `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519`.
- **Handler.** `invokeTool` (`dispatcher.ts:805`) → validate/normalize → `createSprayWorkOrder` (`registry-work-orders.ts:1337`).
- **Engine mutation.** `applySprayWorkOrder:965` → `applySprayWorkOrderCore:532` debits inventory and mutates field/crop/resistance state.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`, completion at `crop-completion.ts:2364`.
- **Persisted state/invariants.** `field.cropStand`, `workOrders[].effectData`, inventory, ledger, resistance; invariants validate spray effectData.
- **Observation/alert.** `scout_field`, `get_field_status`, spray-stop/withdrawal readouts.
- **Ledger/NAV.** Catalog price × caller rate, posted at completion from consumed lot value.
- **Exact source symbols.** `crop_protection.json`; `crop-operations.ts#applySprayWorkOrder:965`, `#applySprayWorkOrderCore:532`; `work-order-label-checks.ts#applySprayLabelChecks:91`; `registry-work-orders.ts#createSprayWorkOrder:1337`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: absent cited symbol.

## Stage verdict

**Partially functional** — catalog identity live; citation drift for handler name.
