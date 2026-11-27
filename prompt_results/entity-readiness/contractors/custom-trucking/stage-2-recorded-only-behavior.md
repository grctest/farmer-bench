# Stage 2 — What the hire does versus what it only records

**Claim scope.** A `trucking` hire must change only crew-day bookings and the expense ledger: no bin stock, inventory, receivable or field state, no hidden grain mover, and an observation that points to the real delivery path. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| `trucking` maps to `haul` operation but has no field-effect branch | `machinery.ts#opMap` `:1224–1235` (`:1230`); effect branches `:1240–1316` (harvest `:1240–1280`, spray `:1281–1282`, till `:1283–1309`, plant `:1310–1315`); `effectNote` initialized `'recorded'` at `:1238` | source-verified | pass (no grain/field move) |
| Night settlement applies no field effect for `trucking` | `coop-system.ts#contractorBookingFieldEffect` `:320–399` — only spraying `:333–363`, plant/drill `:364–388`, till/tiling `:389–397`; `trucking` falls through to `return state` (`:398`) | source-verified | pass |
| No caller of `bookContractor` moves inventory on a trucking booking | Callers: `machinery.ts:1093`, `:1194` (booking only); `custom-job-market.ts:158–197` maps only `custom_tillage|custom_harvest|custom_spraying` (`:103–107`) and never `trucking`; `advanced-systems.ts:1806` is a read | source-verified | pass |
| The hire posts a real expense and cash debit | `machinery.ts:1317–1329` (immediate), `coop-system.ts:480–492` (Night) | source-verified | pass |
| Hidden machine wear + extra fuel cash charge on a recorded-only hire | `machinery.ts#workMachine` `:1330–1337`, wear `:1343–1350`, fuel posting `:1351–1367` — unconditional for every service | source-verified | **fail (CT-05)** |
| Recorded-only semantics / next enabling tool disclosed | `hire_contractor` description `:892–893`, response `:1166–1189`/`:1407–1423`; `observe-views.ts:2372–2384`; `coop-system.ts:501–511`; `profit-opportunities.ts:296–301` | source-verified | **fail (CT-06, CT-12)** |
| Legacy no-service path posts expense without capacity/field/reputation | `machinery.ts:900–951` | source-verified | **fail (CT-02)** |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (action `hire_contractor`, `phase 'M/A/E'`, `machinery` domain, generated closed schema with `service`, `fieldId`, `acres`, `bookOnly`, `startDay`, `rateCentsPerAcre` aliases — `machinery.ts:888–893`, `input-schema-fallbacks.json#hire_contractor`). `cancel_contractor_booking` (`:1431–1436`) is the recovery tool. `get_contractor_market` (`:845–850`) is the read tool.
- **Registration/availability predicate.** Single registration in `machineryToolEntries`; external-labor gate at `registry.ts:510–512` and `dispatcher.ts:966–979`; phase `M/A/E` at `machinery.ts:891` (dispatch phase gap CT-11).
- **Handler.** `hire_contractor` `invoke` (`machinery.ts:894–1425`): service normalization `:896–897`, field resolution `:994–997`, future booking branch `:1016–1191`, immediate branch `:1192–1425`. The immediate path derives `operation` from `opMap` (`:1224–1235`); for `trucking` it is `'haul'` with no effect branch, so `effectNote === 'recorded'` (`:1238`, `:1415`).
- **Engine mutation.** Future: `state.scheduled` append only (`:1160–1165`), no cash debit until Night. Immediate: `contractor_expense`/`cash` posting (`:1317–1329`), owned-machine wear and `fuel`/`cash` posting (`:1330–1368`), `workOrders` append (`:1369–1401`), reputation `+2` (`:1391–1406`). No `state.inventory`, `state.fields` crop/soil or `state.receivables` write on the trucking path.
- **Scheduler/Night caller.** `coop-system.ts#settleDueContractorBookings:402–515` runs from `labor-system.ts#runNightDomainPasses:606–611`; for `productId === 'trucking'` it writes no field effect (`:398` returns unchanged state) and posts the single expense (`:480–492`).
- **Persisted state + invariants.** `scheduled[]` item fields `:1149–1159` (`productId: 'trucking'`, `supplierId: fieldId`, `quantity: crewDays`, `amountCents: lockedCostCents`, `unit: 'crew-days'`). Unique ids `invariants.ts:831–832`; ledger integer guard `ledger.ts#validateEntries:389–407`; no recorded-only marker persisted (CT-12).
- **Observation/alert.** Tool response `effect: 'recorded'` (`:1415`) but no `recordedOnly` or `nextEnablingTool` (CT-06); observation `contractor.bookings` has no service/field/crew-days (`observe-views.ts:2372–2384`); Night notice `CONTRACTOR_BOOKING_SETTLED` carries only cost (`coop-system.ts:501–511`).
- **Ledger/NAV settlement.** Immediate expense posted synchronously; future expense posted once at Night (guarded by notice id `coop-system.ts:417–418`). `contractor_expense` is a real account (`ledger.ts#CHART_OF_ACCOUNTS:90`), so the expense reduces cash read by `scoring.ts#computeNav:635`. The extra `fuel` debit (CT-05) is an unadvertised second cash reduction.
- **Evidence class:** source-verified throughout; no runtime probe.

## Gates

- **Exposed:** pass (subject to CT-02 shadow path).
- **Reachable:** pass.
- **Executed:** partial — the recorded-only path executes, but an unintended owned-machine mutation runs with it (CT-05).
- **Effective:** **fail** for the purity requirement — the hire changes machine condition and fuel cash beyond cost/crew-days (CT-05); CT-02 bypasses even those semantics.
- **Observable+recoverable:** **fail** — the agent is never told the hire is recorded only or that `schedule_delivery`/`haul_load` is the next enabling tool (CT-06, CT-12).
- **Settled+durable:** partial — ledger posts once, but no persisted recorded-only marker (CT-12).
- **Repeatable+economical:** not verifiable; source shows repeatable routing but a hidden extra cost each cycle (CT-05).

Findings: CT-02, CT-05, CT-06, CT-11, CT-12.
