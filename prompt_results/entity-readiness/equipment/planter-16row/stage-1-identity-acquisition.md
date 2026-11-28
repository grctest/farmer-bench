# Stage 1: Identity, catalog and acquisition — Planter (16-row)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `planter_16row`, planter, tier T2, operation(s) `plant`, 150 hp tractor, 12.2 m, 9 ac/h (published acres_per_hour), 21 days lead, 6,500,000¢ new / 3,412,500¢ used / 146,250¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `buy_machine`/`lease_machine` one registry entry each; catalog row `planter_16row` resolves once (catalog loader rejects duplicate ids). `get_machinery_status` publishes 6,500,000¢ new / 3,412,500¢ used / 146,250¢ lease, tier T2, lead 21 days. | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog:177-210; src/farmbench/tools/registry/machinery.ts#machineryToolEntries:702` | committed-artifact + source-verified |
| Reachable | Tier gate `machineTierAllowedFor` admits a certified operator for T2; `buyMachine` checks cash once; lead-time arrival stamped as `availableYearIndex`/`availableDay` (21 days); used unit arrives condition 58 / 2,000 h. | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor:38-50,#buyMachine:53-80; src/farmbench/tools/registry/machinery.ts:1196-1234` | source-verified |
| Executed | Handler posts one `equipment`/`cash` ledger pair through `applyEffects`; `recordPurchaseBasis` stamps cost; `machineDelivered` gates binding until the stamped ordinal. | `src/farmbench/tools/registry/machinery.ts:1296-1314; src/farmbench/engine/machinery.ts#machineDelivered:567-575` | source-verified |
| Effective | Asset enters `state.machinery.machines` with a stable `fullConditionValueCents` basis; lease holds no equity and `repossessExpiredLeases` removes it at expiry. Starting fleet: no starting-fleet row (order new/used). | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases:1325-1363` | source-verified |
| Observable/recoverable | Delivery notice `MACHINE_DELIVERED` on the Night tick; `INSUFFICIENT_CASH`/`DUPLICATE_MACHINE` are specific, non-destructive refusals. | `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices:1371-1388` | source-verified |
| Settled/durable | `assertStateInvariants` and `postLedgerEntry` hold at commit; no double cash debit on retry. | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Dispatch | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`+`normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:325`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts:835`) → handler. No second/shadow registration for the operations. | `src/farmbench/tools/registry.ts; src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

- **PLANTER-S1 (Medium, open):** Advertised working width and field capacity are not published to the agent — see `findings-and-fixes.md`.
- **PLANTER-S2 (Medium, open):** Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- PLANTER-OVERDUE-STAND: current `applyPlantCompletion` reads the bound implement's `calibrationDays.planter` and multiplies population and seed quality (`src/farmbench/engine/crop-completion.ts:814-855`); the `PLANTER_UNCALIBRATED` notice is no longer the only consequence.
- PLANTER-FUEL-UPLIFT: overdue planter draft is charged through `calibrationFuelUpliftPct` in `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:801-837`), not merely disclosed.
