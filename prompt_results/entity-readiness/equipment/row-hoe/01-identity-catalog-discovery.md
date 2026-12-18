# Stage 1 — Identity, catalog and discovery

**Stage verdict: Fully functional.** Evidence classes: `committed-artifact` (catalog literals), `source-verified` (loader, registry, availability). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Exactly one `row_hoe` registry/catalog entry; provider-visible `machinery` domain; no placeholder or shadow registration. |
| Reachable | PASS | `buy_machine`/`lease_machine` are phase `M/A/E`, domain `machinery`, admitted by `providerVisibleTools()`/`isAgentAdmitted`. |
| Executed | PASS | Handler resolves the catalog row and calls `buyMachine` → ledger post. |
| Effective | PASS | Asset identity, cash, equipment account and NAV all consume catalog literals. |
| Observable and recoverable | PASS | `get_machinery_status` publishes the full catalog row and prices. |
| Settled and durable | PASS | Balanced `equipment`/`cash` posting; post-call invariants; unique issued id. |
| Repeatable and economical | NOT RE-PROBED | No fixed-seed dispatcher run executed (static only). |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `buy_machine` (`action: 'buy'`, phase `M/A/E`) and `lease_machine` (`action: 'lease'`) at `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (orders 44 / 1681). |
| Schema | Generated closed schema via `fallbackInputSchema`; `recommendationId` admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and snake alias `recommendation_id → recommendationId` in `registry-types.ts#TOOL_ARG_ALIASES`. |
| Registration / availability | `providerVisibleTools()` filters `TOOL_REGISTRY` through `isAgentAdmitted`; `exportToolSchemas()` exports the same set. No second `row_hoe` registration found (grep: one catalog row + one tool-side string mapping in `registry-work-orders.ts`). |
| Handler | `buy_machine.invoke` finds `context.catalog.equipment.machines` by `id`, checks tier, used price, options, cash and lead time before minting. |
| Engine mutation | `buyMachine` (`equipment-acquisition.ts`) appends the machine, debits cash (when not pre-posted) and records the purchase basis; `applyEffects` posts the balanced ledger line. |
| Scheduler / Night | Not required at discovery; acquisition is a direct synchronous tool mutation. |
| Persisted state / invariants | `state.machinery.machines[]`, `state.finance.cashCents`, ledger; `assertStateInvariants` runs on post-invoke state from `dispatcher.ts#invokeToolCore`. |
| Observation / alert | `get_machinery_status.data.equipmentCatalog` publishes `equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `capabilities`, `powerRequirementHp`, `workingWidthM`. |
| Ledger / NAV settlement | `postLedgerEntry` balanced `equipment` debit / `cash` credit; `scoreFarmRun` counts `machine.resaleValueCents`. |

## Entity-specific checks (all source-verified)

`src/farmbench/catalog/data/equipment.json` line 690 publishes exactly:

```
id row_hoe, name "Row hoe", kind weeder, tier T1, mount tractor,
required_power_hp 75, working_width_m 6.1, purchase_price_cents 400000,
used_price_cents 210000, lease_cents_per_month 9000, capabilities ["weed"],
crop_scope [], lead_time_days 0, fuel_capacity_l null
```

- `parseEquipmentCatalog` (`catalog/equipment.ts`) validates with `MachineSchema`, rejects duplicate IDs (`TypeError Duplicate machine ID`), and `assertOperationCoverage` requires `weed` in `EQUIPMENT_OPERATIONS` (it is present, line 13).
- `machineWorkRateFactor`/`breakdownHazard` consume persisted condition, not a caller label; `weed` is a real `WORK_ORDER_OPERATIONS` entry (`scheduler/work-orders.ts` line 76).
- Distinct cheaper sibling: `mechanical_weeder` is 900,000¢ / 472,500¢ / 20,250¢ — `row_hoe` is 400,000¢ / 210,000¢ / 9,000¢. Not an alias: two catalog rows, distinct IDs, both `weeder`.
- Price triplet is consumed as price (`costCents` from `purchase_price_cents`), residual (`resaleValueCents` via `realisticResaleValueCents` from `fullConditionValueCents = purchase_price_cents`), and lease (`leaseMachineCostCents(monthlyCents, 1)` from `lease_cents_per_month`).
- Zero-day lead: `equipmentLeadTimeDays` returns catalog `lead_time_days = 0`, so `machineDelivered` is immediately true and the buy tool reports `delivered: true`.

## Resolved since prior audit

- **COMMON-06** (recommendationId absent from closed `buy_machine` schema): resolved in current source — `fallbackArgKeysFor('buy_machine')` admits `recommendationId`, alias `recommendation_id` is registered, and `TOOL_ARG_KEYS_BY_NAME`/validation surface honour it.
- Duplicate-ID / alias concern: no open finding; `parseEquipmentCatalog` enforces uniqueness and only one `row_hoe` row exists.

## Findings

None stage-specific. (RH-USED-NAV is booked against stage 2 and the findings-and-fixes ledger.)

Back to the [pack index](README.md).
