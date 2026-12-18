# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** — evidence class **source-verified**. No runtime probe was performed.

Persona: seed `1` (recorded, not executed), ruleset `standard`, opening `buildStartingState` (`home_place_40`, 10,000,000¢ cash, no worker, no pivot), horizon 365 days / 1,460 ticks.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one `buy_machine`/`lease_machine`/`get_machinery_status` registration each; catalog row loads once |
| Reachable | PARTIAL | tier-T2 gate plus financing/cash prerequisites; no opening worker (PV-04) |
| Executed | PASS | handler validates, posts ledger, mints machine via `buyMachine` |
| Effective | PASS | 12,000,000¢ price, 28-day lead, null used/lease prices persisted |
| Observable and recoverable | PARTIAL | status publishes `installedFieldId`, prices, `leadTimeDays`; used/lease codes exist but tier gate precedes them |
| Settled and durable | PASS | balanced equipment/cash posting once per order; basis recorded; invariants run post-invoke |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; financing prerequisites not exercised |

## Complete trace

- **Public tool/action and schema.** `buy_machine` (`machinery` domain, phases `M/A/E`), `lease_machine` (same), `get_machinery_status` (phase `*`). Args admitted via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`: `equipmentId`/`equipment_id`, `used`, `financed`, `options`/`optionIds`, `recommendationId`/`recommendation_id`, `machineId` (echoed ignored), `fieldId`. `get_machinery_status` is read-only with no required args.
- **Registration/availability.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` registers each name once (orders 43, 44, 68). `availableToolsForState` admits them by phase; no pivot-specific state prerequisite. `get_machinery_status` is provider-visible.
- **Handler.** `buy_machine` resolves the catalog row, checks `machineTierAllowedFor`, refuses used purchase when `used_price_cents === null` (`USED_UNAVAILABLE`), parses options, derives `costCents = 12,000,000 + options`, `leadTimeDays = equipmentLeadTimeDays(equipment) = 28`, checks `LEAD_TIME_EXCEEDS_HORIZON`, underwrites financing through `dealerFinancingTerms`, checks cash, stamps a machine with `condition 100`, `engineHours 0`, `fullConditionValueCents`, 28-day `availableYearIndex/availableDay`, and catalog fuel stamp (100 L), then posts equipment/cash and calls `buyMachine(..., cashAlreadyPosted:true)`. `lease_machine` checks `lease_cents_per_month === null` → `LEASE_UNAVAILABLE` before any pricing.
- **Engine mutation.** `src/farmbench/engine/equipment-acquisition.ts#buyMachine` appends the machine and records purchase basis; `recordPurchaseBasis` feeds the Night depreciation pass. `machineAvailableOrdinal`/`machineDelivered` enforce the 28-day delay at binding.
- **Scheduler/Night caller.** `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` emits a once-keyed `MACHINE_DELIVERED` notice when the machine's available ordinal equals the clock; `machineDelivered` gates `resolveFleetBinding`.
- **Persisted state/invariants.** `state.machinery.machines[]`, `state.ledger`, `state.finance.cashCents`, `programsState.applications` (order/replay markers), `finance.termLoans` when financed. `assertStateInvariants` runs post-invoke (`dispatcher.ts` ~1620) and validates unique machine ids, ledger/cash parity and machine `installedFieldId`.
- **Observation/alert.** `get_machinery_status` publishes `equipmentCatalog[]` with `leadTimeDays`, `purchasePriceCents`, `usedPriceCents: null`, `leaseCentsPerMonth: null`, `capabilities`, and per-machine `delivered`, `availableDay`, `installedFieldId`, `condition`, `engineHours`, `hoursUntilService`. `MACHINE_DELIVERED` notice maps to `get_machinery_status` in `observe-alerts.ts`.
- **Ledger/NAV settlement.** One balanced debit `equipment`/credit `cash` for `costCents`; `machineBookValueCents` caps basis by the equipment ledger balance; scoring's `machinery` bucket sums `resaleValueCents`. `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` and all validation refusals return the unchanged state.

## Entity-specific checks

- Catalog row is exactly `{id:'irrigation_pivot', name:'Irrigation pivot (installed per field)', kind:'irrigation', tier:'T2', purchase_price_cents:12000000, used_price_cents:null, lease_cents_per_month:null, lead_time_days:28, capabilities:['irrigate_run','winterise_irrigation'], fuel_l_per_hour:12, fuel_capacity_l:100}` (`catalog/data/equipment.json`). `parseEquipmentCatalog` loads it once; `validateMachine` admits it (no duplicate id, valid schema); `assertOperationCoverage` is satisfied.
- Used attempt → `USED_UNAVAILABLE` (machinery.ts ~870–876); lease attempt → `LEASE_UNAVAILABLE` (~1716–1723); neither silently prices at zero. Both codes are registered in `tools/tool-codes.ts`.
- 28-day lead delays installation: `availableDay = day + 28`; `machineDelivered` false until then; a late order past day 365 is refused with `LEAD_TIME_EXCEEDS_HORIZON`.
- Opening cash (10,000,000¢) is below the 12,000,000¢ price; `financed:true` underwrites through `equipment_loan` (catalog max 20,000,000¢, default rating B) or the agent borrows an operating line. This is a real prerequisite, not a minted asset.
- **PV-04:** `machineTierAllowedFor` refuses T2 from the opening state and the tier gate precedes the used/lease codes; the enabling tool hop needs `hire_worker` first.
- **Resolved since prior audit:** `recommendationId` schema admission (COMMON-06) verified in `input-schema-fallbacks.ts`.

## Findings

- PV-04 (Medium) — see `findings-and-fixes.md`. No Critical/High finding at this stage.

Back to the [pack index](README.md).
