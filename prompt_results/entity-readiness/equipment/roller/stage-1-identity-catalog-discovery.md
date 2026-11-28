# Stage 1: Identity, catalog and discovery — Roller

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `roller`, roller, tier T1, operation(s) `roll`, 75 hp tractor, 6.1 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 700,000¢ new / 367,500¢ used / 15,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `buy_machine`/`lease_machine` one registry entry each; catalog row `roller` resolves once (catalog loader rejects duplicate ids). `get_machinery_status` publishes 700,000¢ new / 367,500¢ used / 15,750¢ lease, tier T1, lead 0 days (yard-immediate). | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog:177-210; src/farmbench/tools/registry/machinery.ts#machineryToolEntries:702` | committed-artifact + source-verified |
| Reachable | Tier gate `machineTierAllowedFor` admits T1 without certification; `buyMachine` checks cash once; lead-time arrival stamped as `availableYearIndex`/`availableDay` (0 days (yard-immediate)); used unit arrives condition 58 / 2,000 h. | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor:38-50,#buyMachine:53-80; src/farmbench/tools/registry/machinery.ts:1196-1234` | source-verified |
| Executed | Handler posts one `equipment`/`cash` ledger pair through `applyEffects`; `recordPurchaseBasis` stamps cost; `machineDelivered` gates binding until the stamped ordinal. | `src/farmbench/tools/registry/machinery.ts:1296-1314; src/farmbench/engine/machinery.ts#machineDelivered:567-575` | source-verified |
| Effective | Asset enters `state.machinery.machines` with a stable `fullConditionValueCents` basis; lease holds no equity and `repossessExpiredLeases` removes it at expiry. Starting fleet: no starting-fleet row. | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases:1325-1363` | source-verified |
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

- **ROLLER-S1 (Medium, open):** Advertised working width and field capacity are not published to the agent — see `findings-and-fixes.md`.
- **ROLLER-S2 (Medium, open):** Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount — see `findings-and-fixes.md`.
- **ROLLER-R-01 (Medium, open):** Buying a second roller is allowed; no per-equipment duplicate guard — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- ROLL-CRUST-LOOP — FIXED/live: a fit in-window post-sowing roll halves `crustRain48hMm`/`crustLossPct` and earns a single +2.5% yield leg; a wet roll adds 5% loss, and `ROLL_PRE_PLANT`/`ROLL_WINDOW_CLOSED` notices disclose the window (`src/farmbench/engine/crop-operations.ts:1640-1776`).
- ROLL-NO-CALIBRATION — FIXED/live: `calibrationKindsForMachine` maps `roller` (an unknown kind in the tables) to `[]`, so the roller accrues no fake planter/sprayer/combine/tyre overdue `src/farmbench/tools/registry/machinery-logistics.ts:83-102`.
