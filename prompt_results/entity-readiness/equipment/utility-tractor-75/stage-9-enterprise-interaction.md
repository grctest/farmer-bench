# Stage 9 — Interaction with the enterprise it serves

**Stage verdict:** Partially functional. The tractor is real work-order capacity (serviceable fleet) and `transport_machine` is a schedulable operation, and grounded machines fail work safely. But `storageCapacityAvailable` is bin-only, the contractor fallback charges wear/fuel to an arbitrary owned machine, and a laid-up tractor still counts as capacity. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Tractor counts as scheduler capacity | `engine/scheduler/capacity.ts#capacityResourcesForState:80-110` (serviceable filter `:87-93`: `condition>0 && !outOfService && !machineGrounded && machineDelivered`) | `source-verified` | Reachable | Pass — with documented `base.machines` floor of 1 |
| `transport_machine` is schedulable | `engine/scheduler/index.ts:218,293,310-313` (`isHaulOperation` includes `transport_machine`); `engine/scheduler/work-orders.ts:31`; `tools/registry-work-order-activation.ts:269-...` (CDL/skill gate) | `source-verified` | Executed | Pass (requires a truck slot; tractor is not `kind: truck`) |
| `storageCapacityAvailable` sees the tractor as capacity | `engine/storage-logistics.ts#storageCapacityAvailable:229-234` | `source-verified` | Effective | **Fail** — pure `capacity - used` over a structure; no machinery input. Out-of-scope-by-design, but the prompt's stated predicate is not present |
| `hire_contractor` genuine out-of-service fallback | `tools/registry/machinery.ts#hire_contractor:888-1426` (booking `:1016-1190`, immediate effect `:1192-1368`) | `source-verified` | Reachable / Effective | Pass as capacity substitute, but wears an arbitrary machine at fixed 6 L/h (`:1330-1367`) (`UT75-009`) |
| Tractor-dependent job fails safe when grounded | `engine/machinery-system.ts:262-290` (pause bound orders on breakdown/dry); `engine/scheduler/machine-capability.ts:74-92` (grounded verdict); `tools/registry-work-order-activation.ts:113-128` | `source-verified` | Executed / Effective | Pass |
| Laid-up tractor excluded from capacity | grep shows `laidUp` absent from `capacity.ts`/`machine-capability.ts` | `source-verified` | Effective | **Fail** (`UT75-007`) |

## Full end-to-end trace

- **Public tool / exact schema:** `hire_contractor` (`action: hire_contractor`, `phase M/A/E`, schema admits `service`/`operation`, `fieldId`/`field_id`, `acres`, `bookOnly`/`book_only`, `startDay`/`start_day`, `endDay`/`end_day`, `rateCentsPerAcre`/`rate`, `cancellationPct`, `boundaryId`, `grade`); `get_contractor_market` (read-only); `get_action_capacity`; work-order tools.
- **Registration / availability:** `hire_contractor` gated by `externalLaborAllowed(state)` in `availableToolsForState` (`tools/registry.ts:510-512`); otherwise single entries.
- **Handler:** `hire_contractor` at `tools/registry/machinery.ts:894-1425`; real field effect via `applyCropWorkOrderCompletion` for harvest (`:1240-1280`) and `applyFieldOperationCompletion` for till (`:1283-1309`); immediate plant/drill are `recorded` only (`:1310-1316`).
- **Engine mutation:** contractor cost ledger (`:1317-1329`), arbitrary machine wear + fuel debit (`:1330-1368`), synthetic completed work order (`:1369-1390`), reputation delta (`:1392-1406`).
- **Scheduler / Night caller:** `settleDueContractorBookings` runs in the shared Night labour pass (`engine/labor-system.ts#runNightDomainPasses`, per `lat.md/v6-remediation`); immediate contractor path is synchronous; capacity derived at dispatch via `capacityResourcesForState` (`runner/dispatcher.ts:1369-1372`).
- **Persisted state + invariants:** `scheduled` contractor bookings, `workOrders` synthetic contractor order, machine condition/fuel (arbitrary), ledger, reputation; `assertHarvestLogisticsState`/`assertCoverageInvariants` where relevant.
- **Observation / alert:** `get_contractor_market` publishes 8-week capacity/rates; `get_machinery_status` includes contractor quotes (`tools/registry/machinery.ts:206-238`); `CONTRACTOR_UNAVAILABLE`, `ENABLING_TOOL_REQUIRED` results.
- **Ledger / NAV settlement:** `contractor_expense` debit / `cash` credit (`:1317-1329`); `fuel` debit / `cash` credit (`:1355-1367`); cancellation penalty 25% (`cancel_contractor_booking:1437-1503`); field effects settle crop/lot via work-order completion.
- **Callers / rollback / duplicates / units:** no caller-controlled capacity; rates floor at engine quote (`:1111-1129,1212-1213`); acreage bounded by field acres (`:1001-1009`); booking ids unique (`:1135-1143`); failures return unchanged state.

## Finding references

- `UT75-009` — contractor fallback wear/fuel charged to arbitrary machine at hardcoded 6 L/h (Medium).
- `UT75-007` — laid-up tractor still counts as capacity (Medium).
- `UT75-001` — no per-machine capability/power gate for dependent jobs (High).
