# Stage 1: Identity, catalog and discovery

**Stage verdict: Fully functional.** Evidence class: **source-verified** (catalog row is also **committed-artifact**). Persona seed `mulcher-audit-seed-1`, ruleset `realism`, horizon 365 days; no dispatcher probe was run.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | exactly one `mulcher` catalog entry; both operations in `EQUIPMENT_OPERATIONS`; machinery tools provider-visible |
| Reachable | PASS | buy/configure/work-order tools are phase `M/A/E` and admitted by `availableToolsForState` |
| Executed | PASS | handlers route to engine writers through `invokeToolCore` → `validateToolArgs` → handler |
| Effective | PASS | prices/capabilities/lead are consumed by buy/lease/configure/work-order math, not decoration |
| Observable and recoverable | PASS | catalog discovery tools and closed schemas; unknown-impl/unknown-equipment codes |
| Settled and durable | PASS | registry uniqueness asserted; invariants run post-invoke |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day run executed |

## Complete trace

- **Catalog row (committed-artifact):** `src/farmbench/catalog/data/equipment.json` `id:"mulcher"`, `name:"Mulcher"`, `kind:"mulcher"`, `tier:"T1"`, `mount:"tractor"`, `required_power_hp:75`, `working_width_m:4.6`, `acres_per_hour:8`, `purchase_price_cents:1200000`, `used_price_cents:630000`, `lease_cents_per_month:27000`, `capabilities:["mulch","terminate_cover"]`, `lead_time_days:0`, `crop_scope:[]`.
- **Loader/validation:** `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` validates via `EquipmentCatalogSchema`, rejects duplicate IDs (`byId` map), calls `assertNoOrphanImplements` (a ≥75 hp tractor exists) and `assertOperationCoverage`.
- **Operation surface:** `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` contains both `terminate_cover` (line 14) and `mulch` (line 20) as distinct literals; `mow_forage` is a separate literal (line 23). `EquipmentKindSchema` includes `'mulcher'`.
- **Provider surface:** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` publishes buy/lease/configure/refuel/sell/auction etc.; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` asserts unique tool names (lines 908–917); `providerVisibleTools` filters `isAgentAdmitted`; `exportToolSchemas` emits closed schemas from the same set (lines 1157–1183); `availableToolsForState` applies phase/`available`/prerequisite gates (lines 1054–1088).
- **Schema parity:** `buy_machine` uses generated schemas; `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` supplies handler keys; `tool-schema-parity` is an internal invariant, not re-probed here.
- **Invariants:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` called from `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1620) on post-invoke state.
- **Evidence class:** catalog row = committed-artifact; all wiring = source-verified.

## Entity-specific checks

- `mulcher` appears exactly once; no duplicate registration and no placeholder/shadow tool for `mulch`/`terminate_cover`.
- Neither `mulch` nor `terminate_cover` is an alias of `mow_forage`: they are separate enum values and are gated separately in `scheduler/machine-capability.ts` (line 307 checks `mulch || terminate_cover`).
- `terminate_cover` is reachable in morning/afternoon/evening: `terminate_intercrop` tool has `phase:'M/A/E'` (`tools/registry/intercropping.ts` line 92) and `terminate_cover` work orders are created via `createOperationWorkOrder` (registry-work-orders.ts lines 322–327); not restricted to a single phase.
- All three price figures are live: `purchase_price_cents` and `used_price_cents` are read in `buy_machine` (machinery.ts tool lines 890–892); `lease_cents_per_month` in `lease_machine` (line 1742); capacity `acres_per_hour:8` is the published work-order rate authority.

## Findings

- No stage-specific defect. Economic caveat MULCHER-M-02 is booked in stage 11; see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
