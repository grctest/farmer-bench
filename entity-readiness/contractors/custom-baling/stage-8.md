# Stage 8 — Interaction with fields, herds, machines and staff

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | field id consumed by `hire_contractor` |
| Reachable | Pass | field must exist, not energy site, acres ≤ field.acres |
| Executed | Pass (source) | work order created with `fieldId`, no crop/soil write for baling |
| Effective | Fail | hired crew still wears the farm's first serviceable machine and charges fuel (CB-03) |
| Observable + recoverable | Partial | no alert about substitution/double-count |
| Settled + durable | Pass | expense and fuel postings durable |
| Repeatable + economical | Partial | double-count persists each hire |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Booking consumes real `fieldId` | `machinery.ts:898-899,994-997,1158,1373` | source-verified | Pass |
| No crop/soil state change from baling hire | effect chain has no bale branch (`machinery.ts:1239-1316`); night effect ignores baling (`coop-system.ts:321-399`) | source-verified | Pass |
| Hired crew substitutes for owned baler/operator | work order uses `machineId:'CONTRACTOR', operatorId:'CONTRACTOR'` (`machinery.ts:1375-1376`) | source-verified | Pass (labour not double-counted) |
| **Owned machine wear/fuel charged on a contractor job** | `machinery.ts:1330-1368` (`workMachine` = first serviceable owned machine; `applyMachineWear` at 1344; `machineFuelBurnL` fuel posting at 1351-1367) | source-verified | **Fail (CB-03)** |
| Feed quality/FCR affected only by farmer curing/storage | `forage.ts:448-522`; `livestock-nutrition.ts` ration paths consume farmer-created lots; contractor path creates none | source-verified | Pass |
| Distinct from hauling/trucking/combine_harvest/till | `opMap` (`machinery.ts:1224-1235`) and `CONTRACTOR_SERVICES` (`machinery.ts:92-102`) keep separate service ids; only harvest/till have field effects | source-verified | Pass |
| Owned `bale_straw` work order → straw bedding | `crop-operations.ts:1041,1278-1311` — a **different** path (owned work order), not invoked by hire | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `hire_contractor {service:'baling', fieldId, acres, ...}`.
- **Registration/availability predicate:** `registry.ts:498-517`, phase `M/A/E`.
- **Handler:** `machinery.ts:894-1425`; field validation `994-1009`; op map `1224-1235`; effect chain `1239-1316`; **machine wear/fuel `1330-1368`**; work order `1369-1390`.
- **Engine mutation:** `scheduled` booking; `workOrders` completed `bale_straw` order; **owned machine condition reduced and fuel ledger posted** (CB-03); reputation +2 (`1392-1406`).
- **Scheduler/Night caller:** the appended order is already `status:'complete'` and is not re-progressed by `scheduler/index.ts:1549-1550` (which only records orders it progressed), so no second field effect. Night contractor settlement ignores baling (`coop-system.ts:321-399`).
- **Persisted state + invariants:** machine condition/engineHours persisted (`machinery.ts:1344-1350`); `invariants.ts` guards machine condition bounds; no invariant forbids contractor-job wear (CB-03).
- **Observation/alert:** `get_machinery_status` reports machine wear/fuel regime (`machinery.ts:239-300`); no alert distinguishes contractor wear from owned work.
- **Ledger/NAV settlement:** contractor expense (`1317-1329`) **plus** fuel expense (`1355-1367`) — both reduce cash/NAV; no feed asset created.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**.

## Stage verdict

Field/herd isolation is **source-verified**, but the hired-crew substitution is **not economically honest**: the farm's own machine is worn and fuel billed (CB-03, High).
