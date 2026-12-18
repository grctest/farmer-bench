# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** - all wiring is source-verified; a dead qualification seam and an over-discounted used-NAV basis remain open. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | exactly one tool entry per action in `TOOL_REGISTRY`; provider-visible |
| Reachable | PARTIAL | T2 buy/lease gated on `equipment_training`/dead `operatorQualifiedTiers` (RT1-TIER-QUAL) |
| Executed | PASS | handler → `buyMachine`/`sellMachine`/`leaseMachineCostCents` → ledger |
| Effective | PARTIAL | used NAV basis 1,522,500¢ on a 3,675,000¢ price (RT1-USED-NAV) |
| Observable and recoverable | PASS | `get_machinery_status` exposes condition/hours/NAV; specific codes |
| Settled and durable | PASS | one balanced `equipment`/`cash` posting; invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; used-basis defect open |

## Trace

`parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts:191`) validates the single `row_crop_tractor_150` row via `MachineSchema`; `validateMachine` (`:227`) checks positive hp/speed; `EQUIPMENT_OPERATIONS` (`:8`) includes `transport_machine`. Catalog row (committed-artifact): name `Row-crop tractor (150 hp)`, kind tractor, tier T2, power 150, speed 30 kph, 14 L/h, 250 L tank, 7-day lead, prices 7,000,000/3,675,000/157,500¢, capability `transport_machine`. Starting fleet: condition 55, 5,800 h, 3,800,000¢ resale.

`get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:638`) publishes condition, engine hours, grounded/delivered, hours-until-service, odometer/km, fuel/cold regime, full-condition value, sale quote and catalog prices. `buy_machine` (`:831`) resolves the catalog row, applies `machineTierAllowedFor` (`src/farmbench/engine/equipment-acquisition.ts:33`), charges 7,000,000¢ new / 3,675,000¢ used, mints used at `USED_MACHINE_CONDITION = 58` and 2,000 h (`machinery.ts:654`, tool `:1169-1171`), applies the catalog 7-day lead to new/lease (used delivers immediately), refuses a lead past the horizon (`:970-985`), posts one ledger pair and appends via `buyMachine` (equipment-acquisition.ts:48). `recommendationId` is read at tool `:999` (COMMON-06 resolved). `lease_machine` (`:1681`) charges 157,500¢/month for 12 months with the 7-day lead and a stored expiry. `sell_machine` (`:1460`) uses `machineSaleQuoteCents`, `auctionSettlement` and the lien guard. Idempotency keys, purchase sequence and ignored caller ids are persisted on `programsState.funds/applications`. Evidence class: source-verified (catalog facts committed-artifact).

## Entity-specific checks

- The unit is above the 40 grounding floor at opening (condition 55).
- New and lease orders carry the 7-day lead; used is immediate; an arrival beyond day 365 is refused before cash moves.
- Used mint condition 58 / 2,000 h is engine-owned, not caller-supplied.
- Cash, machine inventory and NAV post once per accepted order; a replay marker returns the same machine with `idempotentReplay: true`.

## Findings

- RT1-TIER-QUAL (Medium), RT1-USED-NAV (Medium) - see `findings-and-fixes.md`. COMMON-06 is resolved in current source.

Back to the [pack index](README.md).
