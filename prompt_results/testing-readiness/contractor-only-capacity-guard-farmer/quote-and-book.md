# Quote and book

**Verdict: PARTIAL.** Contractor quotes and bookings are real, seeded, and now state-derived, but the read-only quote tool is still a caller-fed calculator, three services cannot be hired in immediate-use mode, and nothing rejects overlapping booking windows.

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` says custom work is capacity-bounded and priced: `bookContractor` reserves crew days against the seeded pool, `contractorQuotedRateCents` prices the job, `applyContractorBookings` posts bookings, and `cancellationPenaltyCents` prices late cancellation ([[lat.md/machinery-labor.md#Contractor capacity]]). `lat.md/tool-catalog.md#Machinery and labor` places `hire_contractor` in the machinery tool group. `lat.md/scheduler.md#Carry-over and resume` describes booked windows as carrying sunk-cost terms.

## Source trace

- `bookContractor` — `src/farmbench/engine/contractor-capacity.ts:265`. It calls `contractorWeekQuote` (`:229`), then `contractorAdjustedRemainingPct` (`:327`) which applies `applyContractorBookings` (`:360`) and `reputationAdjustedContractorCapacityPct` (`:379`). Rate is `contractorRate` through `contractorQuotedRateCents` (`:153`); `commercial-helpers.ts:8` uses `base * (1 + 1.5 * booked^2)` capped at `2.5×` base. The pool is seeded per `(seed, service, week)` by `contractorPoolCrewDays` (`:90`, `BASE_POOL_CREW_DAYS` `:55`).
- `hire_contractor` — `src/farmbench/tools/registry/machinery.ts:760`. It validates service and field, builds `contractorContext` (`:82`) from `state.scheduled` bookings and the `contractor` reputation score, calls `bookContractor` for future (`:965`) and immediate (`:1066`) use, and writes `state.scheduled` `contractor_booking` items (`:1021`) or a completed work order plus `contractor_expense`/`cash` posting (`:1084+`). A new guard at `:846-865` rejects immediate `spraying`/`plant`/`drill` with `ENABLING_TOOL_REQUIRED`.
- `cancel_contractor_booking` — `src/farmbench/tools/registry/machinery.ts:1298`.
- `get_contractor_rate` — `src/farmbench/tools/registry/markets.ts:718`; it calls `contractorRate` on **caller-supplied** `baseCents`/`remainingCapacityPct` only.
- `get_machinery_status` — `src/farmbench/tools/registry/machinery.ts:145`; it now publishes a `contractor` block with 9 service quotes (pool, booked crew-days, remaining%, rate, index, `nextAvailableWeek`).
- Booking arguments are expressible through fallback schemas: `src/farmbench/tools/input-schema-fallbacks.ts:145` merges `COMMON_TOOL_ARG_KEYS` (`:24`) with per-tool keys; `input-schema-fallbacks.json` lists `service`, `fieldId`, `bookOnly`, `startDay`, `endDay`, `cancellationPct`, `acres`, `rateCentsPerAcre` for `hire_contractor` and `bookingId` for cancellation.
- `availableToolsForState` is defined in `src/farmbench/tools/registry.ts:449` (re-exported/imported by `src/farmbench/runner/dispatcher.ts:52`), not in `dispatcher.ts` itself as the prompt states. Booking tools have no `available` predicate, so they are always registered in M/A/E.

## Observed (seed 1)

| Probe | Result |
|---|---|
| `get_contractor_rate({baseCents:3500, remainingCapacityPct:50})` | `OK`, `rateCents: 4813` — caller-fed; `{0}` → `CONTRACTOR_UNAVAILABLE`; `{99999,100}` → `99999` (no state check). |
| `get_machinery_status` contractor block | `weekIndex: 0`, 9 quotes. `till`: pool 26, booked 4, remaining **84.62%**, base 2500, quoted **2589**, index 0.08. `combine_harvest`: pool 25, booked 0, remaining 100%, quoted 3500. |
| Immediate `hire_contractor({service:'till', fieldId:'F-001'})` | `OK`, `costCents: 10360`, `ratePerAcre: 259`, `crewDays: 4`, `quotedRateCents: 2589`, `effect: 'tilled'`, `fuelCents: 4800`, `wearHours: 8`, `machineId: 'utility_tractor_75'`; cash −15,160c total. |
| Immediate `hire_contractor({service:'spraying'})` | **`HARNESS_ERROR`**: "tool hire_contractor returned unregistered result code ENABLING_TOOL_REQUIRED". |
| Future booking `combine_harvest`, day 220, 20 ac | `OK`, `bookingId: CONTRACTOR-combine_harvest-220-1`, `quotedRatePerAcre: 736`, `lockedCostCents: 14720`, `crewDays: 2`, `remainingCapacityPct: 14.29`, `cancellationPct: 0.25`, `penalty: 3680`. |
| Second booking, same service/week | `CONTRACTOR_UNAVAILABLE`, `nextAvailableWeek: 31` (the *same* week already booked — see cancellation doc). |
| Overlapping windows 220–227 and 222–229 (`till`, 10 ac each) | Both `OK` (`CONTRACTOR-till-220-1`, `CONTRACTOR-till-222-1`). No overlap check. |
| Zero-machine farm, immediate `till` | `OK` but `fuelCents: 0`, `wearHours: 0`, `machineId: null` — contractor work posts no fuel/wear when the farm owns no machine. |

## Relevance to agent-readiness-v2

The v2 custom-hire audit recorded **F5** ("real contractor quotes/capacity not visible", `agent-readiness-v2/custom-hire-operator-farmer/stage-1-orientation.md#What is broken or missing now`) and **F6** (stateless pool). The current tree partially closes F5 — `get_machinery_status` exposes a quote block — but the dedicated `get_contractor_market` tool the v2 fix asked for is still absent, and the block carries only one week of quotes despite the "next eight weeks" description. **F11** (plant/drill/spray notice-only but charged) was "fixed" by returning a code that the dispatcher does not register, converting a domain rejection into a harness fault. **F8** (no fuel/wear) is now fixed only when the farm owns a machine; the zero-machine persona still sees zero fuel/wear.

## Assessment

- **Guarded:** seeded rate curve and ceiling; real booking mutation; capacity rejection; unique booking ids; fuel/wear attribution when a machine exists.
- **Unguarded:** non-overlapping windows (no check, only `endDay` validation); read-only quote discovery of the real market; clean rejection of plant/drill/spray.
