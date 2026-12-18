# Stage 5 — Pivot C: exit or re-scope

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Not functional.** This is the breaking stage. Two exit tools
leave state that the invariant hub rejects at the next Night close (AS-01,
AS-04, AS-05), one stops rent while keeping the land (AS-06), one abandons value
without settlement (AS-02), one removes the only outlet for product lots
(AS-03), and the crop-exit tool refuses a healthy stand (AS-11). Only
`cancel_work_order` and `sell_machine` pass cleanly.

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed / Executed | `cancel_work_order` | `schedulerToolEntries` order 14, scheduler, `M/A/E`; hand-written `WORK_ORDER_ID_ANY_OF` | `schedulerToolEntries` handler → `cancelWorkOrder` | Releases machine and operator bindings; restores an abandoned transplant batch | `assertWorkOrders`; terminal order keeps `fieldId` | `UNKNOWN_WORK_ORDER` on bad id | No refund of spent seed/inputs (by design) | source-verified | Functional |
| Exposed / Executed | `sell_machine` | `machineryToolEntries` order 45, machinery, `M/A/E` | `machineryToolEntries` handler → `sellMachine` | Removes the machine, posts engine resale quote net of 3% commission + transport | Refuses leased kit (`LEASED_MACHINE`), lien (`SALE_REQUIRES_LIEN_RELEASE`) and a machine held by a live order (`MACHINE_IN_USE`, enabling `cancel_work_order`) | Gain/loss reported | Balanced `cash`/`equipment`/`other_income`/`equipment_disposal_loss` | source-verified | Functional |
| Exposed | `retire_enterprise target=apiary` | `diversificationToolEntries` order 137, markets domain, `M/A/E`; hand-written schema accepts `target`, `enterpriseId`, `enterprise`, `id`, `dry_run` | `diversification.ts` handler | Sets `apiary: []`, `apiarySeams: []`, and maps **every** contract to `{status:'settled', fulfilledColonies:0}` | `assertApiaryContracts` (`invariants-livestock.ts`, called by `assertStateInvariants`) requires a settled contract to carry `settlementKind`, safe-integer `fulfilledColonies`, and `settlementCents` equal to the recomputed amount | `OK` with `retired: <count>` | **No settlement or deposit refund is posted** | source-verified | **Critical (AS-01)** |
| Exposed | `retire_enterprise target=livestock` | Same entry | Same handler | Sets `livestock: []` with no sale, write-off, or obligation cleanup | `assertHousingInvariants` passes (it only checks herd→housing); no settlement of product lots, scheduled pickups or care records | `OK` with `retired` count | **No ledger entry**; herd book value simply disappears from NAV | source-verified | **High (AS-02, known F15-02)** |
| Effective | `sell_product` / `send_to_processing` after livestock removal | `LIVESTOCK_ONLY_TOOLS` in `tools/registry.ts`; `sell_product` is also allowed when processed inventory or value-added lines/batches exist | `sellLivestockProduct` / processing handlers | `availableToolsForState` hides both once `hasDomain(state,'livestock')` is false and no value-added inventory exists | Raw milk/egg/wool lots are not `processed_*` and have no market-channel entry (markets.json lists no milk/eggs) | Tool disappears with no alert | Unsold inventory remains on the books but has no outlet | source-verified | **High (AS-03)** |
| Exposed | `sell_land` | `leasesToolEntries` order 29.2, hand-written schema | `leasesToolEntries` handler | Removes the parcel row and **all fields** on it; posts sale cash, closing costs, mortgage payoff, capital gain | `assertWorkOrders` requires every work order's `fieldId` to exist (all statuses); `assertLandEnterpriseState` requires each enrollment's field to exist | Refuses only a growing annual crop stand | Sale proceeds; removes land from NAV | source-verified | **Critical (AS-04)** |
| Exposed | `fire_worker` | `laborToolEntries` order 49, labor, `M/A/E` | `laborToolEntries` handler | Sets `employed:false`; converts accrued pay to a final payable; does **not** touch work orders, tasks or duties | `assertWorkOrders` requires a non-owner `operatorId` to be an **employed** worker. The scheduler's pause for "operator no longer qualified" keeps `operatorId` (operator pause), so the invalid reference persists into the Night close | `OK` with `finalPayCents` | Final paycheck payable | source-verified | **Critical (AS-05)** |
| Exposed | `terminate_lease` | `leasesToolEntries` order 29.8, hand-written schema with `leaseId` | `leasesToolEntries` handler | Marks the agreement terminated; removes `lease_notice:*` markers and `productId === leaseId` scheduled items | Does **not** remove the field or the `land.parcels` row; `assertLand` has no lease-liveness check | `LEASE_TERMINATED` notice; advisory settlement only | `leaseRentNight` skips terminated agreements → **no rent**, but the land stays farmable | source-verified | **High (AS-06)** |
| Exposed | `terminate_land_enterprise` | `landEnterpriseToolEntries` order 159, operations, `M/A/E` | `terminateLandEnterprise` | Removes enrollment, frees `enterpriseUse`, posts clawback (cash then payable) | `assertLandEnterpriseState` expects one cycle per field-year with `clawedBack <= paid` | Returns `clawbackPreviews` | Ledger clawback | source-verified | Functional |
| Exposed | `terminate_intercrop` | `intercroppingToolEntries` order 153, field_work, `M/A/E` | `terminateIntercrop` | Banks the catalog N credit, adds residue, stamps `terminatedYearIndex` | Requires age ≥ 30 days; a terminated companion is refused `PRECONDITION_FAILED` in the engine, but the tool first reports `ENABLING_TOOL_REQUIRED` | Misleading code for an already-terminated companion | No cash | source-verified | **Low (AS-12)** |
| Exposed | `terminate_crop` | `fieldWorkToolEntries` order 15.2, field_work, `M/A/E` | `createTerminateWorkOrder` → `createOperationWorkOrder('terminate_cover')` | Creates a terminate-cover work order; on zoned fields fans out per zone | `terminationAllowedForStand` refuses a healthy non-cover stand (`NOT_A_COVER`) on both paths | Names `NOT_A_COVER` with reason | Work order costs | source-verified | **Medium (AS-11)** |
| Observable / Recoverable | exit rejections | Envelopes | Handlers | Rejections leave state unchanged | Codes are specific | e.g. `MACHINE_IN_USE` names `cancel_work_order` | None | source-verified | Functional |

## Trace

### Clean exits

- **`cancel_work_order`.** The order must exist; `cancelWorkOrder` asserts a
  legal transition, releases both bindings, and the handler restores an
  abandoned planting batch. Spent inputs are not refunded, which is the honest
  sunk-cost behaviour. The cancelled order remains in `state.workOrders` with its
  `fieldId`, so the field must survive.
- **`sell_machine`.** Guarded in the right order: leased refusal, lien guard,
  then live-order hold. Only then does it post the engine quote. This is the
  model the other exits should follow.

### Broken exits

1. **AS-01, apiary retirement.** The apiary branch marks every contract
   settled and zeroes `fulfilledColonies`. An accepted contract has no
   settlement data by invariant, and a previously settled contract has real
   `settlementCents`. In both cases the next `assertApiaryContracts` recomputes
   a different expected amount (or sees `settlementCents === undefined`) and
   throws a `TypeError`, which the dispatcher classifies as `HARNESS_ERROR`.
   The booking deposit is also never refunded or settled. This fires on the
   first Night close after any contract exists.
2. **AS-04, land sale.** `sell_land` removes fields but not the records that
   point at them. `assertWorkOrders` checks field existence for every order,
   including completed ones, and `assertLandEnterpriseState` checks every
   enrollment's field. A single past work order or an active conservation
   easement on the parcel is enough to corrupt the run at the next Night close.
3. **AS-05, firing a hand.** The fired worker stays in `state.labour.workers`
   with `employed:false`. If any live order still names them, the Night
   scheduler pauses the order as an operator pause and keeps the id; the
   invariant then rejects the order's operator. The agent is not told to
   reassign before firing.
4. **AS-06, lease termination.** Rent stops because `leaseRentNight` skips
   terminated agreements, but the field and parcel remain. The land is still
   plantable, and `create_lease` will refuse the same parcel forever as
   `ALREADY_HELD`. That is both a free-land exploit and a permanent lock.
5. **AS-02/AS-03, livestock retirement.** Clearing the herd array removes book
   value from NAV without a sale or write-off, leaves scheduled pickups and care
   records, and deactivates the livestock domain. Because `sell_product` and
   `send_to_processing` are livestock-gated, raw product lots lose their only
   outlet; the market-channel catalog has no milk or egg channel.
6. **AS-11, crop abandonment.** An adaptive farmer who decides a healthy crop
   is no longer worth finishing has no exit: `terminate_crop` refuses it, and
   simply not harvesting writes unharvested history that penalizes the next
   season. Only failed stands and bankable covers can be terminated.

## Stage findings

AS-01 Critical, AS-02 High, AS-03 High, AS-04 Critical, AS-05 Critical, AS-06
High, AS-11 Medium, AS-12 Low.
