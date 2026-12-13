# Stage 3: Application mechanics

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `spray_field` entry, order 15, phase `M/A/E`, schema `schemaWithExtraArgs('spray_field','field_work', ZONE_SCOPE_PROPERTIES)` (`src/farmbench/tools/registry/field-work.ts:366-380`). | source-verified |
| Reachable | Phase, drift risk, scouting freshness, resistance, label setup, inventory and operator/certification gates (`field-work.ts:384-459`; `src/farmbench/tools/registry/field-work-resistance.ts:118-273`). | source-verified |
| Executed | Handler `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1790`); completion dispatches `spray_field` to `applySprayWorkOrder` (`src/farmbench/engine/crop-completion.ts:1710`). | source-verified |
| Inventory debit | Completion consumes litres and posts `crop_protection`/`inventory` (`src/farmbench/engine/crop-operations.ts:852-1080` region; consumption loop `:899-929`). | source-verified |
| Label gates at booking | PHI/REI/plant-back/buffer are evaluated from persisted state plus optional caller timing (`src/farmbench/tools/work-order-label-checks.ts:328-510`; `src/farmbench/tools/work-order-planning.ts:442-520`). | source-verified |
| Resistance | `resistanceFactorAfterSpray` prices pest/weed damage in agronomy (`src/farmbench/engine/agronomy.ts:666-717`), and `resistanceStampAfterPass` writes the next stamp after a pass (`src/farmbench/engine/crop-operations.ts:209`; `src/farmbench/engine/application-constraints.ts:1842-1861`). | source-verified |
| Residue | Completed sprays record machine residue and lot withdrawal (`src/farmbench/engine/crop-operations.ts:1329-1364`; `src/farmbench/engine/food-safety.ts#residueTestOutcome`). | source-verified |
| Efficacy | Pest/weed pressure reads the pass and the label (`src/farmbench/engine/agronomy.ts:500-530, 650-730`). | source-verified |

## Trace

- Public tool: `spray_field` (`src/farmbench/tools/registry/field-work.ts:369`).
- Handler chain: field-work `invoke` pre-gates → `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1790`) → work order → `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts:1329`).
- Scheduler/Night caller: `maybeActivateCropWorkOrder`; scheduler completion; agronomy reads efficacy/resistance.
- Persisted state/invariants: spray residue state, resistance stamps, field carryover/plant-back stamps, inventory.
- Observation/alert: resistance and carryover alerts (`src/farmbench/engine/application-constraints.ts`), label view (`src/farmbench/tools/registry/w3-read-tools.ts:224`).
- Ledger/NAV: expense at completion; remaining product stays in NAV inventory.

## Findings

- **PRO-1 (High):** the advertised per-pass max-rate hard block is bypassable and misclassified. The booking pre-check reads only the camelCase key `rateLPerAcre` (`src/farmbench/tools/registry/field-work.ts:421-438`) while the tool description and handler accept `rate_l_ac` (`src/farmbench/tools/registry-work-orders.ts:1821-1825`); `rate_l_ac` is not in `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:264-306`), so the check sees 0 and passes. Settlement only prices the over-rate (`src/farmbench/engine/crop-operations.ts:978-1001`). When the camelCase key is used, the returned `LABEL_RATE_EXCEEDED` (`src/farmbench/engine/application-constraints.ts:1142`) is not registered in `src/farmbench/tools/tool-codes.ts`, so the dispatcher turns it into `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **PRO-6 (Low):** expired stock is detected only from an `EXPIRED` lot-id marker, and a caller flag `expiredStockOverride` waives the refusal (`src/farmbench/tools/registry-work-orders.ts:1914-1916, 2010-2024`). No engine expiry metadata feeds the lot.

## Stage verdict

**Partial.** The spray genuinely settles inventory, residues, resistance and efficacy, but the label max-rate block does not hold on the documented alias.
