# Stage 2 — What the `till` hire actually does versus what it only records

Stage verdict: **Partially functional**. The immediate hire performs a real `till` field operation through `applyFieldOperationCompletion` and persists residue/compaction/last-tillage state; but the same path does not consult the no-till policy or trafficability gates, and maps `tiling` drainage to the same `till` operation.

Persona: fixed seed fallback `farmbench`, `standard`, a conventional field with residue and a cash balance, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Immediate hire builds a synthetic `complete` `till` work order | `src/farmbench/tools/registry/machinery.ts#hire_contractor` :1283-1307 | source-verified |
| It calls `applyFieldOperationCompletion` | `machinery.ts` :1308 | source-verified |
| Real field state changes: residue retention, compaction relief, soil organic matter, failed-stand clearing, lime incorporation, `lastTillageYearIndex`/`lastTillageDay` | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1091-1180 (`no_till`/policy use :1103-1105; residue :1125/:1164; soil :1109-1120; stamps :1131-1132/:1169-1170) | source-verified |
| Effect uses field's full acres, not the requested `acres` argument | `machinery.ts` :1290-1291 vs :1001-1009 | source-verified |
| No-till/strip-till refusal is NOT called on this path | `machinery.ts` :1283-1309 (no `tillageSystemForbids` import :4-77); compare `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` :203-213 | source-verified |
| `applyFieldOperationCompletion` still applies a pass under `no_till` policy (retention 0.9, compactionFactor 0.7) | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` :46-52; `#tillagePolicyFor` :68-72 | source-verified |
| Work-order invariant only checks tillage policy for *pending* orders; the contractor order is `complete` | `src/farmbench/engine/state/invariants-extra.ts#assertTillageState` :1432-1445; `machinery.ts` :1380 | source-verified |
| `tiling` (drainage) is mapped to `till` and gets the same field effect | `machinery.ts` opMap :1224-1235 (`tiling: 'till'`); `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` :287-295 | source-verified |
| Ledger posts once for the hire | `machinery.ts` :1317-1329 | source-verified |
| Design intent: a till order on no-till is refused and residue/compaction ride the completion handler | `lat.md/crops.md#Tillage strategy and field plans` :43-47 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor`, domain `machinery`, action `hire_contractor`, phase `M/A/E`, generated closed schema keys `service|operation`, `fieldId|field_id`, `acres`, `rate|rateCentsPerAcre`, `bookOnly|book_only`, `startDay|start_day`, `endDay|end_day`, `boundaryId`, `grade`, `cancellationPct` (`machinery.ts` :887-894; `input-schema-fallbacks.json#tools.hire_contractor`; `registry.ts#TOOL_REGISTRY` :389-428). No required service/field alternative is declared (`registry.ts#REQUIRED_TOOL_ARGS` :259-313). **Evidence: source-verified.**
- **Registration/availability predicate.** Single entry `machinery.ts#machineryToolEntries` order 72; `availableToolsForState` phase + external-labour filter (`registry.ts` :498-517), dispatcher gate (`dispatcher.ts` :968-979, :1106-1135). **Evidence: source-verified.**
- **Handler.** `machinery.ts#hire_contractor.invoke` :894-1425: parses service/field :896-899; validates service in `validServices` :953-970; resolves field :994-1000; acres :1001-1009; immediate branch from :1192; `bookContractor` capacity check :1194-1211; rate/cash check :1212-1223; operation mapping :1224-1235; `applyFieldOperationCompletion` :1283-1309; ledger :1317-1329; machine wear/fuel :1330-1368; completed order :1369-1390; `adjustReputation(+2)` :1392-1406. **Evidence: source-verified.**
- **Engine mutation.** `crop-operations.ts#applyFieldOperationCompletion` :1091-1180 writes `fields[fieldIndex]` with `residueKgHa × policy.residueRetention`, `withOrganicMatter(...)`, compaction relief/uplift, `weedSeedbank`, `phosphorusStratification`, optional failed-stand clearing and lime incorporation, `lastTillageYearIndex`/`lastTillageDay`; `state.machinery.machines` wear via `applyMachineWear` :1344-1350; `state.workOrders` appended :1401; `state.reputation` via `adjustReputation` :1392. **Evidence: source-verified.**
- **Scheduler/Night caller.** Immediate path executes synchronously in the tool handler; it does **not** go through `src/farmbench/engine/scheduler/index.ts#runScheduler` or any trafficability/qualification gate (the synthetic order is already `complete`, :1297). The future-window variant settles at Night via `coop-system.ts#settleDueContractorBookings` called by `src/farmbench/engine/labor-system.ts#runNightDomainPasses` :606-611, which runs at `clock.phase === 'night'` for both hired-crew and owner-only farms (`#createLaborSystem` :629-672). **Evidence: source-verified.**
- **Persisted state + invariants.** Mutated `fields`, `ledger`, `machinery`, `workOrders`, `reputation`, `finance.cashCents` are all part of `FarmState`; `tick.ts#runTick` calls `assertStateInvariants` :102-104. `invariants.ts#assertWorkOrders` :443-479 enforces operation/effectData coupling for plant/harvest/fertilize only, so the completed `till` order passes; `invariants-extra.ts#assertTillageState` :1432-1445 ignores completed orders, so a `till` on a no-till field is not caught by the next tick. **Evidence: source-verified.**
- **Observation/alert.** Result data includes `effect: 'tilled'` (`machinery.ts :1415`) and `booking`, plus `costCents`, `ratePerAcre`, `fieldId`, `acres`. `buildObservation` afterwards shows the completed work-order id and `contractor.bookings[]` (`observe.ts#Observation.contractor` :1503-1513). No alert names a no-till or trafficability refusal because no refusal code exists here. **Evidence: source-verified.**
- **Ledger/NAV settlement.** `postLedgerEntry` debits `contractor_expense` and credits `cash` once at `ratePerAcre × acres` (`machinery.ts` :1317-1329); optional second `fuel` posting :1355-1367; `finance.cashCents` set from `accountBalanceCents(chargedLedger,'cash')` :1397. `scoreFarmRun` reads ledger accounts through `defaultPricers.accountBalance` (`src/farmbench/engine/scoring.ts` :153-155) and prices soil compaction in `environmentalQualityBreakdown` (:287, :347). **Evidence: source-verified.**
- **Exact source symbols.** `machinery.ts#hire_contractor`, `crop-operations.ts#applyFieldOperationCompletion`, `tillage-policy.ts#TILLAGE_POLICIES#tillagePolicyFor#TILLAGE_FORBIDDEN_OPERATIONS#tillageSystemForbids`, `registry-work-orders.ts#createOperationWorkOrder`, `invariants-extra.ts#assertTillageState`, `coop-system.ts#contractorBookingWorkOrder#contractorBookingFieldEffect`, `labor-system.ts#runNightDomainPasses`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | One live tool entry; handler action admitted by schema. |
| Reachable | Pass | Field/acres validated; capacity and funds checked. |
| Executed | Pass | Synchronous `applyFieldOperationCompletion` call is present. |
| Effective | Partial | Real residue/soil change, but on no-till/frozen fields when it should refuse (CT-01, CT-03). |
| Observable/recoverable | Partial | `effect: 'tilled'` returned; no refusal/recovery code for no-till. |
| Settled/durable | Pass | Ledger + field state + work order + standing persist across ticks. |
| Repeatable/economical | Not verifiable | No authorized fixed-seed probe; economic margin not established. |

Findings: CT-01, CT-03, CT-04, CT-14 (see [findings-and-fixes.md](findings-and-fixes.md)).
