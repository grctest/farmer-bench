# Stage 3 — Application mechanics — `crop protection SKUs`

`spray_field` creates a label-gated work order; `applySprayWorkOrder` debits inventory, posts ledger and mutates field/crop/resistance state. A spray that only emitted a notice would be a core-loop finding; source shows real mutation.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Work order validates `crop_protection` SKU + `L` unit | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1341-1365 |
| Standard legal blocks refuse with `LABEL_VIOLATION` | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1571-1589; work-order-label-checks.ts:47,81 |
| Non-legal label cuts logged for night inspection | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1591-1610 |
| `applySprayWorkOrderCore` consumes matching `L` inventory and posts ledger | source-verified | PASS | src/farmbench/engine/crop-operations.ts:532-611 |
| Overdue sprayer applies state-derived over-rate to damage/carryover/resistance | source-verified | PASS | src/farmbench/engine/crop-operations.ts:546-571 |
| `resistanceFactorAfterSpray` advances resistance at completion | source-verified | PARTIAL | src/farmbench/engine/agronomy.ts:318-328 (standard path hard-codes flags) |

## Full trace

- **Public tool/action + exact schema.** `spray_field` (field_work, M/A/E) with required field/product/rate; optional stage, machine/operator, zones, setup, tank mix, booking/ticket ids.
- **Registration/availability.** Single provider-visible entry.
- **Handler.** `createSprayWorkOrder:1337` → `checkStandardSprayBlocks` → `applySprayLabelChecks` → `maybeActivateCropWorkOrder:1928`.
- **Engine mutation.** `applySprayWorkOrder:965` → core:532; inventory consumed by matched `L` lots; ledger `crop_protection`/`inventory` posting; field spray/carryover/resistance state mutated.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`, completion at `crop-completion.ts:2364`.
- **Persisted state/invariants.** `field.cropStand`, inventory, ledger, work orders; invariants validate spray effectData.
- **Observation/alert.** `scout_field`, `get_field_status`, spray-stop alerts.
- **Ledger/NAV.** Consumed lot book value posted; crop value from persisted quality.
- **Exact source symbols.** `registry-work-orders.ts#createSprayWorkOrder:1337`; `crop-operations.ts#applySprayWorkOrder:965`, `#applySprayWorkOrderCore:532`; `work-order-label-checks.ts#applySprayLabelChecks:91`; `application-constraints.ts#resistanceFactorAfterSpray:1432`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS (real mutation). Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: disabled resistance increments.

## Stage verdict

**Partially functional** — application is source-verified real mutation; resistance branch partial.
