# Stage 12 — Contractor fallback when capacity is short

**Gate result: Exposed PASS · Reachable PARTIAL · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

The contractor market is real: seeded capacity pools, a seasonal price curve, reputation adjustment, cancellation terms, an 8-week public quote tool and ledger settlement. But the scheduler does **not** route a capacity-shortfall order to a contractor — it leaves the order queued with a resume path, and the agent must call `hire_contractor` explicitly. Worse, the immediate contractor harvest/till path creates a pre-completed synthetic order with `operatorId: 'CONTRACTOR'` that bypasses operator qualification, header crop scope and combine-setting losses, and a legacy no-service branch accepts a caller-declared rate. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `get_contractor_market` (`tools/registry/machinery.ts:845`) | `machinery`, phase `*` | `machineryToolEntries` at `registry.ts:169` | no args used; returns 8 weeks × services of `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `baseRateCents`, `quotedRateCents`, `index`, `nextWeekWithCapacity`, `contractorScore`, `cancellationPct` |
| `hire_contractor` (`machinery.ts:888`) | `machinery`, `M/A/E` | machinery group; special availability: `hire_contractor` hidden when `!externalLaborAllowed(state)` (`registry.ts:510-512`) | fallback keys `service`/`operation`, `fieldId`/`field_id`, `acres`, `rateCentsPerAcre`/`rate`, `startDay`, `endDay`, `bookOnly`, `boundaryId`, `grade`, `cancellationPct` |
| `cancel_contractor_booking` (`machinery.ts:1431`) | `machinery` | machinery group | `bookingId` |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Seeded weekly crew-day pool and seasonal demand curve; price rises as capacity tightens | `engine/contractor-capacity.ts:90-136,152-174,229-256` | source-verified |
| `bookContractor` refuses booking when capacity is exhausted and reports next available week; offered price cannot create crews | `engine/contractor-capacity.ts:265-318` (`offeredRateCents` unused for capacity) | source-verified |
| Reputation scales available capacity; cancellation penalty is 25% | `engine/contractor-capacity.ts:342-399`; `machinery.ts:1065-1079` | source-verified |
| Market/cost/capacity visible through public tool | `tools/registry/machinery.ts:845-883` | source-verified |
| No scheduler auto-route on capacity shortfall; order stays queued | `engine/scheduler/index.ts:469-472,780-839` | source-verified |
| Immediate contractor harvest/till uses synthetic `status: 'complete'` orders with `operatorId: 'CONTRACTOR'` | `tools/registry/machinery.ts:1240-1316` | source-verified |
| Contractor path bypasses `operatorQualifiedForOperation`, header crop scope and combine settings | `machinery.ts:1246-1278` (effectData has only `cropId`); no gate calls in branch | source-verified |
| Legacy no-service branch accepts any positive caller `rateCentsPerAcre` | `tools/registry/machinery.ts:900-951` | source-verified |
| Contractor cost posts `contractor_expense`/`cash`; bookOnly settles at Night | `machinery.ts:1317-1329`; `engine/labor-system.ts:606` → `engine/coop-system.ts:402` (`settleDueContractorBookings`) | source-verified |
| Contractor capacity seam has no code/setting gate parity | grep: `custom_hire` exempt from fleet capability check at `machine-capability.ts:112`; no header gate for synthetic orders | source-verified |

## Full trace

1. **Public action:** `get_contractor_market` → `hire_contractor(service, fieldId, acres)` or `hire_contractor(startDay, bookOnly:true)`; `cancel_contractor_booking`.
2. **Registration/availability:** non-placeholder; `hire_contractor` has an explicit availability predicate tied to external labor (`registry.ts:510`).
3. **Validation/normalization:** generated closed schema with service/field/acres/rate/date keys; service must be in `validServices` (`machinery.ts:953-964`); cancellation term must equal published 25%.
4. **Handler:** `bookContractor` (`:1093-1100` future booking or `:1194-1200` immediate) derives rate from `contractorWeekQuote`; legacy branch at `:900-951` uses caller rate.
5. **Engine mutation:** `scheduled` gains a `contractor_booking` item with `amountCents`, `crewDays`, `dueYearIndex`; immediate branch applies `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` with a synthetic complete order; costs posted to ledger.
6. **Scheduler / Night caller:** scheduler never books contractors; Night `settleDueContractorBookings` (`labor-system.ts:606`) settles bookOnly costs and may apply field effects through `contractorBookingEffectInput` (`coop-system.ts`).
7. **Persisted state + invariants:** `scheduled[]` unique ids (`invariants.ts:840`), `FOUNDATION_BOUNDS.maxContractorTerms` cap (`machinery.ts:1084-1089`); `contractor_booking` amount and crew-days bounded.
8. **Observation / alert:** `get_contractor_market` publishes capacity/rate/next week; `CONTRACTOR_UNAVAILABLE` result carries `nextAvailableWeek`; queued work orders surface `activate_work_order` enabling tool, not a contractor hint.
9. **Ledger / NAV settlement:** `contractor_expense`/`cash` posting (`machinery.ts:1317-1329`) feeds `finance.cashCents` and `scoreFarmRun`; `buildSettlementTicket` is used by elevator grain sales, not the contractor path — the contractor settles through the ledger posting above.

## Gaps carried to `findings-and-fixes.md`

- `F-03` — **High.** Route contractor synthetic orders through `machineCapabilityVerdict` with a contractor header/crop scope and `combineLossFromSettings` (default or supplied settings); emit a `CAPACITY_SHORTFALL` alert naming `hire_contractor` when a work order stays queued for lack of operator/machine.
- `F-04` — **High.** Remove or state-derive the legacy `hire_contractor(acres, rateCentsPerAcre)` branch; quote from `contractorWeekQuote` and echo caller rates in `ignoredArgs`.
