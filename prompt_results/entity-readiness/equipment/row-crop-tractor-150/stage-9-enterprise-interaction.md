# Stage 9 — Interaction with the enterprise it serves

**Stage verdict:** Partially functional. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Work-order binding sees the tractor as real capacity | `engine/scheduler/capacity.ts#capacityResourcesForState:80-109` (serviceable filter `:87-93`); `scheduler/index.ts#machineCapabilityVerdict` call sites `:703,994` | `source-verified` | Reachable | Pass — condition/outOfService/delivered gates are live |
| `storageCapacityAvailable` sees the tractor as capacity | `engine/storage-logistics.ts#storageCapacityAvailable:229-234` is a bin-capacity helper (`capacity − used`), **not** a tractor-capacity gate | `source-verified` | Effective | N/A — the tractor-capacity gate is `capacityResourcesForState`, not this helper (documented scope note) |
| `hire_contractor` is a genuine fallback when the tractor is out of service | `tools/registry/machinery.ts#hire_contractor:888-1427` — capacity check `bookContractor:1194-1211`, real field effect for harvest/spray/till `:1239-1316` | `source-verified` | Reachable | Pass as capacity substitute |
| Tractor-dependent job fails safe when grounded | `machineCapabilityVerdict:machine-capability.ts:81-92` returns `MACHINE_OUT_OF_SERVICE`; `capacityResourcesForState` excludes grounded; `machinery-system.ts:262-290` pauses bound orders | `source-verified` | Executed | Pass |
| A laid-up tractor is excluded from capacity | `capacity.ts:87-93` and `machine-capability.ts:74-104` omit `laidUp` | `source-verified` | Reachable | **Fail** — laid-up tractor still bindable (`RC150-006`) |
| Contractor fallback charges wear/fuel to an arbitrary owned machine at fixed 6 L/h | `machinery.ts:1330-1367` (first serviceable machine, `wearFactor: 0.5`, `machineFuelBurnL(wearHours, 6)`), ignoring the 150-hp tractor's 14 L/h catalog rate | `source-verified` | Effective | **Fail** (`RC150-008`) |
| Plant/drill contractor "immediate use" records no field effect | `machinery.ts:1310-1316` (`planted_recorded`/`drilled_recorded`) plus `ENABLING_TOOL_REQUIRED` guard at `:974-993` | `source-verified` | Effective | Pass — guarded, not free |
| `get_action_capacity` exposes machine slots | `observe-views.ts:1043` (`machineSlots`); `observe.ts:1305` | `source-verified` | Observable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `hire_contractor` (`action: hire_contractor`, phase `M/A/E`, closed schema admits `service`/`operation`, `fieldId`/`field_id`, `acres`, `startDay`/`start_day`, `bookOnly`/`book_only`, `rateCentsPerAcre`/`rate`, `workerId` — `input-schema-fallbacks.json#tools.hire_contractor`); `activate_work_order`, `get_action_capacity`, `get_work_order_resume`.
- **Registration / availability predicate:** `hire_contractor` once at `tools/registry/machinery.ts:885-1427`; `availableToolsForState` special-cases it with `externalLaborAllowed(state)` (`registry.ts:510-512`) — the only machinery availability predicate; all other machinery tools ungated.
- **Handler:** `hire_contractor` invoke `machinery.ts:894-1425`; legacy cash-sink path `:900-952`; future booking `:1016-1191`; immediate path `:1192-1424`.
- **Engine mutation:** posts `contractor_expense`/`cash`; on immediate path may call `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion`; wears an arbitrary serviceable machine and posts phantom fuel (`:1330-1367`); appends a `complete` contractor work order (`:1369-1390`); adjusts reputation.
- **Scheduler / Night caller:** `capacityResourcesForState` feeds `get_action_capacity` and scheduler dispatch (`scheduler/index.ts:691-709`); `applyDeliveryNotices`/`completeReadyRepairs` run Night; contractor bookings settle via obligation night.
- **Persisted state + invariants:** `scheduled` contractor bookings, `workOrders`, `machinery` condition, `inventory` spare parts; `assertStateInvariants` requires bound orders to name machine+operator (`invariants.ts:462-465`), unique ids (`:795`), unique bound machines (`:842`).
- **Observation / alert:** `get_machinery_status` quotes 8 weeks of contractor capacity/rates (`machinery.ts:205-233`); `get_contractor_market` (`machinery.ts:845-883`); `OVERDUE_ORDER → get_work_order_resume` (`observe-alerts.ts:1497`).
- **Ledger / NAV settlement:** contractor cost posted once (`machinery.ts:1317-1329,1392-1402`); phantom fuel posted separately (`:1355-1367`); wear changes machine NAV via `withRecomputedResale`.
- **Callers / rollback / duplicates / units:** `CONTRACTOR_UNAVAILABLE`, `INSUFFICIENT_FUNDS`, `UNKNOWN_SERVICE`, `UNKNOWN_FIELD`, `CAPACITY_EXCEEDED`, `ENABLING_TOOL_REQUIRED`, `BOOKING_LIMIT_EXCEEDED`, `VALIDATION_ERROR` leave state unchanged; booking ids deduped via sequence scan (`:1135-1143`); rate cannot be under the quoted rate (`:1115-1129`).

## Finding references

- `RC150-006` — laid-up tractor remains bindable capacity (Medium).
- `RC150-008` — contractor fallback misattributed wear/fuel at fixed 6 L/h (Medium).
- `RC150-001` — power/capability bypass also affects these tractor-dependent work orders (High).
