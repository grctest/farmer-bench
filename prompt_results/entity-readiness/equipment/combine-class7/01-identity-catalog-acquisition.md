# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | one catalog row `combine_class7`, one `buy_machine`/`get_machinery_status` registration |
| Reachable | PASS | `availableToolsForState` admits phase `M/A/E` (`get_machinery_status` is `*`); cash/tier gates are state-derived |
| Executed | PASS | `buy_machine` handler → `buyMachine`/ledger; idempotent replay by persisted order marker |
| Effective | PASS | cash, fleet inventory, NAV and `fullConditionValueCents` all mutate from catalog values |
| Observable and recoverable | **PARTIAL** | status shows condition/hours/resale quote but **not** the 350 bu tank (C7-TANK-OBS); resale anchor 5,500,000¢ disagrees with marked 825,000¢ (C7-OPEN-RESALE) |
| Settled and durable | PASS | `postLedgerEntry`/`applyEffects` once per order; `assertStateInvariants` post-invoke |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json#machines[combine_class7]`: name "Combine (used class 7)", kind `combine`, tier `T1`, `acres_per_hour` 4, `fuel_l_per_hour` 32, `fuel_capacity_l` 500, `grain_tank_bu` 350, `purchase_price_cents` 9,500,000, `used_price_cents` 4,987,500, `lease_cents_per_month` 213,750, `capabilities` `[harvest, unload_grain, transport_machine]`, `lead_time_days` 14 (committed-artifact read; parsed by source) | source-verified |
| Load/validate | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` throws on duplicate IDs; `#validateMachine` checks header mount/crop scope and power/speed; `#assertOperationCoverage` requires every op in `EQUIPMENT_OPERATIONS` to have a chain | source-verified |
| Operations list | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` contains `harvest`, `unload_grain`, `transport_machine` | source-verified |
| Opening instance | `src/farmbench/engine/scenario.ts#createFarm` maps `starting_fleet`: condition 60, hours 4,100, derives `fullConditionValueCents = round(5,500,000×100/60) = 9,166,667` and stamps `resaleValueCents` with `withRecomputedResale` → ≈825,000; an invariant at lines 625–640 asserts the basis equals the anchor with condition divided out and resale never exceeds the anchor | source-verified |
| Status read | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` → `get_machinery_status` (phase `*`) returns condition, engineHours, grounded, fuel/cold regime, `catalogResaleAnchorCents`, `resaleValueCents`, `saleQuoteCents`, `fullConditionValueCents`, `pumpRateLPerHour` (32) — but **no** `grainTankBu`/`grainTankCapacityBu` | source-verified |
| Buy handler | `buy_machine`: catalog lookup, tier gate, `used` flag, options, `costCents` (9,500,000 new / 4,987,500 used + options), `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` = 14 for new, `LEAD_TIME_EXCEEDS_HORIZON` guard, `recommendationId` validated against persisted advice, caller `machineId` ignored | source-verified |
| New/used mint | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines 1162–1196: new condition 100/hours 0/resale = cost; used `condition = USED_MACHINE_CONDITION` 58, `engineHours = 2000`, `fullConditionValueCents = purchase_price_cents`, `resaleValueCents = realisticResaleValueCents(...)` ≈ 2,066,250 (distinct from opening instance 60/4,100/825,000) | source-verified |
| Lease | `lease_machine` uses `lease_cents_per_month` 213,750, `leaseMachineCostCents`, expiry stamps, `resaleValueCents: 0`; Night `repossessExpiredLeases` removes expired kit | source-verified |
| Ledger/NAV | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` adds fleet and debits cash (or honors `cashAlreadyPosted`), `recordPurchaseBasis`; `src/farmbench/engine/scoring.ts#rawNavSums` sums `machine.resaleValueCents`; `assertStateInvariants` runs post-invoke in `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |

## Entity-specific checks

- `combine_class7` appears exactly once in the catalog; `parseEquipmentCatalog` rejects duplicate IDs; `TOOL_BY_NAME` construction rejects duplicate tool names (`tools/registry.ts#TOOL_BY_NAME`).
- The 5,500,000¢ value is **consumed as the derivation basis** for NAV (`scenario.ts`) and disclosed as `catalogResaleAnchorCents`; it is not hard-coded into a notice. It is not, however, the value NAV carries (C7-OPEN-RESALE).
- Used mint (58/2,000 h) is distinct from the opening instance (60/4,100 h) and is not a copy of the catalog anchor.
- `recommendationId` on `buy_machine` is admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved).

## Findings

- `C7-OPEN-RESALE` — **High** (catalog anchor 5,500,000¢ vs ≈825,000¢ NAV/sale quote). See findings-and-fixes.md.
- `C7-USED-NAV` — **Medium** (used price 4,987,500¢ vs ≈2,066,250¢ minted NAV). See findings-and-fixes.md.
- `C7-TANK-OBS` — **Medium** (350 bu tank absent from status). See findings-and-fixes.md.

## Resolved since prior audit

- COMMON-06 (`recommendationId` absent from closed buy schema) is resolved in current source.

Back to the [index](README.md).
