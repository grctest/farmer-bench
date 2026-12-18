# Findings and fixes — shared-resource contention farmer

**Verdict: READY-WITH-CRITICAL-GAPS.** Future/`bookOnly` bookings are genuinely bounded and the 25% cancellation penalty is one uniform rule on locked cost, but immediate `hire_contractor` bookings never record a crew-day drawdown (so repeated same-week bookings can oversubscribe the pool) and next-year bookings mix two years' pool contexts.

Evidence basis: **source-verified only.** No tests, no scoring run, no live model/provider call, no subagents. The fixed-seed `--seed 1` dispatcher probe was **skipped** per operator instruction; runtime behaviour was **not re-probed**. Every finding cites a current file/symbol pair and its live-caller chain (including the caller).

## Severity summary

| Severity | Count | Findings |
|---|---:|---|
| High | 2 | F1, F2 |
| Medium | 3 | F3, F4, F5 |
| Low | 3 | F6, F7, F8 |

---

## High

### F1 — Immediate `hire_contractor` bookings never record crew-day drawdown; repeated same-week bookings oversubscribe the shared pool

- **Symbols:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek` (113–140), `#contractorContext` (144–153), `hireContractorToolEntry.invoke` immediate branch (714–1316); `src/farmbench/engine/contractor-capacity.ts#bookContractor` (363–436), `#contractorAvailableCrewDays` (464–477).
- **Live-caller chain:** `hire_contractor` tool (`tools/registry.ts:189` → `machineryToolEntries` `machinery.ts:634–2042` → `hireContractorToolEntry` `hire-contractor.ts:199`) → immediate `bookContractor` call (`hire-contractor.ts:716–725`) → `contractorContext` (`hire-contractor.ts:144`) → `bookedCrewDaysForWeek` (`hire-contractor.ts:113`) → `state.scheduled` rows of kind `contractor_booking`.
- **Observed gap:** the *only* writer of `kind: 'contractor_booking'` in `src/` is the future branch at `hire-contractor.ts:641–673` (`kind` at 645). The immediate branch's success path (ledger at 1211–1223, `contractorOrder` at 1227–1272, reputation at 1262–1276) appends only a work order — never a booking row. Thus a second immediate hire of the same service/week on another field/enterprise reads the same NPC-only availability as the first, and both return `OK`; `crewDays = ceil(acres/10)` (501, 715) is never accumulated. The observation readout's `bookedCrewDays` (`observe-views.ts:5518–5523`, `foundation.ts:940–949`) also omits immediate hires, hiding the overbooking.
- **Impact:** the benchmark's central promise — repeated bookings in one week bounded by the remaining shared pool — fails for the most direct booking path. Two "enterprises" (fields) hiring the same service in one week can consume more crew days than the pool holds.
- **Fix (exact):** in the immediate branch, persist a drawdown record that counts in `bookedCrewDaysForWeek` but is not re-charged at Night. Concretely, after the ledger/work-order success path at `hire-contractor.ts:1211–1276`, append to `state.scheduled` a row with a unique `id` (`CONTRACTOR-<service>-<day>-<n>`, reusing the sequence logic at 616–621), `kind: 'contractor_booking'`, `productId: service`, `weekIndex: Math.floor((clock.day-1)/7)`, `quantity: crewDays`, `unit: 'crew-days'`, `dueDay: state.clock.day`, `amountCents: 0`, `effectKind: 'immediate'`, and a `contractorSpec` with start/end day. `bookedCrewDaysForWeek` (113) and both readouts (`observe-views.ts:5431`, `foundation.ts:940`) will then count it; `settleDueContractorBookings` filters `amountCents > 0` (`coop-system.ts:1145–1151`) so it is not charged twice. Alternatively add a dedicated `(yearIndex, weekIndex, service)` crew-day drawdown seam written by both branches and read at `hire-contractor.ts:113`. Also apply to `engine/custom-job-market.ts#customJobFieldEffect` (`154–161`), which calls `bookContractor` with a hardcoded seed and no drawdown context at all.

### F2 — Next-year bookings are capacity-checked against this year's booked share and remaining readout

- **Symbols:** `hire-contractor.ts#bookedCrewDaysForWeek` (113–140; year filter at 123), `#contractorContext` (144–153), `bookingYearIndex` computation (497–500), future `bookContractor` call (546–557), `remainingCapacityPct` response (704–707), `#nextAvailableWeekForService` (172–197); `contractor-capacity.ts#contractorPoolCrewDays` (142–163), `#contractorBookedShare` (171–196).
- **Live-caller chain:** `hire_contractor(bookOnly:true, startDay < clock.day)` → `bookingYearIndex = clock.yearIndex + 1` (`hire-contractor.ts:497–500`) → `bookContractor({ yearIndex: bookingYearIndex, bookedCrewDaysForWeek, ...contractorContext(state, service, startWeek) })` (546–557) → `contractorWeekQuote(seed, service, startWeek, bookingYearIndex)` (`contractor-capacity.ts:389`) with drawdown from `contractorContext` (current year).
- **Observed gap:** the pool quote correctly uses `bookingYearIndex` (553), but `contractorContext` and `bookedCrewDaysForWeek` filter to `state.clock.yearIndex` (123, 144–153) and take no year argument. `bookedCrewDaysForWeek` excludes rows whose `dueYearIndex !== clock.yearIndex`, so repeated next-year bookings never accumulate. The response `remainingCapacityPct` (704–707) and `nextAvailableWeekForService` (172–197) use the same current-year context.
- **Impact:** a late-season booking for an early next-year window is admitted using next year's seeded pool but this year's (typically zero) drawdown; it can overbook next year's pool or report a misleading remaining percentage and next-available week.
- **Fix (exact):** add `yearIndex: number = state.clock.yearIndex` parameters to `contractorContext` and `bookedCrewDaysForWeek` (`hire-contractor.ts:113,144`), use that year in the `dueYearIndex` filter (123) and pass it through at every call site: future `bookContractor` (546–557), `tilingRatePerAcre` (155–170), `nextAvailableWeekForService` (172–197), horizon quotes (503–520), and the response `remainingCapacityPct` (704–707). Stamp the created `contractor_booking` row's `weekIndex`/`dueYearIndex` from `bookingYearIndex` (641–673) and have `observe-views.ts:5435` derive `weekIndex` from `contractorSpec.weekIndex`/`dueYearIndex` rather than `dueDay` alone.
- **Resolved partially since prior audit:** the prior report's F1 claimed the pool quote used the wrong year. Current source now passes `yearIndex: bookingYearIndex` to `bookContractor` (553), so that specific sub-claim is fixed; the context/drawdown year mismatch remains (this finding).

---

## Medium

### F3 — Published `contractorPoolCrewDays` is raw seeded supply, not the authoritative available pool

- **Symbols:** `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` (142–163), `#contractorAvailableCrewDays` (464–477), `#contractorAdjustedRemainingPct` (445–458); public re-exports `src/farmbench/public/engine.ts:391` and `api-manifest.json:436`.
- **Live-caller chain:** only live caller of `contractorPoolCrewDays` is `contractorWeekQuote` (`contractor-capacity.ts:329`); authoritative availability chain is `get_contractor_market` (`machinery.ts:1949`) → `contractorMarketView` (`machinery.ts:448`) → `contractorAdjustedRemainingPct` (`contractor-capacity.ts:445`) / `contractorAvailableCrewDays` (`contractor-capacity.ts:464`).
- **Observed gap:** the helper returns `base * (0.85 + 0.3*draw)` with no knowledge of bookings; the true available figure is the min of reputation-adjusted and physically-free floors (`contractor-capacity.ts:473–476`). `contractorAvailableCrewDays` is **not** exported through `public/engine.ts` / `api-manifest.json`, while the raw pool helper is. An agent calling the published helper directly sees stale availability.
- **Impact:** stage-2 question "does `contractorPoolCrewDays` reflect the true currently available shared pool?" — **no**. A tool-using agent that trusts the public helper can overbook.
- **Fix:** export a state-aware wrapper (e.g. `contractorAvailableCrewDays(state, service, week)` delegating to the engine helper with `contractorContext`) in `public/engine.ts` and `api-manifest.json`, or rename the raw helper and document that live capacity comes only from `get_contractor_market` / observation.

### F4 — "Shared weekly crew-day pool" is nine independent per-service pools; cross-enterprise bookings on different services never contend

- **Symbols:** `contractor-capacity.ts#BASE_POOL_CREW_DAYS` (110–120), `#contractorPoolCrewDays` service key (158), `src/farmbench/engine/workforce.ts#crewPoolStatus` (1239–1273; `configuration: 'split'` at 1258–1264).
- **Live-caller chain:** `get_labor_status` (`labor.ts:2122`) → `crewPoolStatus` (`workforce.ts:1239`) → `contractorWeekQuote` per service (`contractor-capacity.ts:323`) → `contractorPoolCrewDays(seed, service, ...)` (`contractor-capacity.ts:142`).
- **Observed gap:** the docs (`lat.md/machinery-labor.md:83`) explicitly design per-service pools; there is also no enterprise identity on a booking, only `fieldId`/`supplierId` (`hire-contractor.ts:641–673`). The prompt's premise of one pool shared across enterprises is not the implemented contract.
- **Impact:** "two enterprises in the same week" only contend when they use the **same service**. Combining and spraying draw from separate pools, so no cross-service contention exists. This is a design/scope mismatch that should be stated explicitly rather than left as an implicit assumption.
- **Fix:** either correct the benchmark/design wording to "one seeded weekly crew-day pool per service" (matching the deliberate design and `crewPoolStatus.configuration === 'split'`) or add a farm-wide `(year, week)` ceiling all services draw from and make `crewPoolStatus` report `shared`.

### F5 — `crewPoolStatus` labour readout shows NPC booked share only, omitting this farm's bookings

- **Symbols:** `src/farmbench/engine/workforce.ts#crewPoolStatus` (1239–1273), `src/farmbench/tools/registry/labor.ts:2122` (`get_labor_status` `crewPool`).
- **Live-caller chain:** `get_labor_status` → `crewPoolStatus` (`workforce.ts:1239`) → bare `contractorWeekQuote(seed, service, weekIndex, yearIndex)` (`workforce.ts:1243`) → `contractorPoolCrewDays` (`contractor-capacity.ts:142`). Contrast `get_contractor_market` → `contractorMarketView` (`machinery.ts:463–466`), which applies `contractorContext`.
- **Observed gap:** `crewPoolStatus` never calls `contractorContext`, so its `bookedCrewDays`/`remainingCapacityPct` are seeded NPC values only; an agent orienting from the labour readout sees stale availability while the same data in `get_contractor_market` is correct.
- **Fix:** in `crewPoolStatus` (`workforce.ts:1243`), call `contractorAdjustedRemainingPct(quote, contractorContext(state, service, weekIndex))` and publish `availableCrewDays` and the farm's booked crew days alongside `seededBookedCrewDays`.

---

## Low

### F6 — Crew-day demand is derived from acres only, identically for every service

- **Symbols:** `hire-contractor.ts:501` and `:715` (`crewDays = Math.max(1, Math.ceil(acres / 10))`); `RECORDED_ONLY_CONTRACTOR_SERVICES` (68–72).
- **Live-caller chain:** `hire_contractor` handler → `crewDays` (501/715) → `bookContractor` (546/716) → drawdown record `quantity` (641–673) → `bookedCrewDaysForWeek` (113).
- **Observed gap:** service intensity is ignored; a 100-acre combining job and a 100-acre trucking/baling job both draw 10 crew days even though the latter is recorded-only.
- **Fix:** publish a per-service crew-days-per-acre table beside `BASE_RATE_CENTS` (`contractor-capacity.ts:80–90`) and use it in both branches.

### F7 — Two published cancellation-penalty bases disagree

- **Symbols:** `contractor-capacity.ts#cancellationPenaltyCents` (480–491), `#cancellationPenaltyFromCostCents` (496–500); public export `public/engine.ts:347`, `api-manifest.json:367`; live settlement `machinery.ts:2006`, `coop-system.ts:729–746`.
- **Live-caller chain:** public helper `cancellationPenaltyCents(rate, days)` is exported but the live chain is `cancel_contractor_booking` (`machinery.ts:1986`) → `cancellationPenaltyFromCostCents` (`contractor-capacity.ts:496`) → `cancellationPenaltyCents(rate=lockedCost, days=1)`, with `lockedCost = ratePerAcre * acres` (`hire-contractor.ts:613,777`) and `crewDays = ceil(acres/10)`.
- **Observed gap:** `rate * crewDays * 0.25` ≠ `lockedCost * 0.25` in general. An agent computing expected forfeiture from the public helper gets a different number than settlement returns. The *rate* is still uniformly 25% across enterprises.
- **Fix:** expose `contractorBookingCancellationCents(lockedCostCents)` (`coop-system.ts:729`) as the canonical agent-facing helper; deprecate or precisely document the `(rateCents, crewDays)` signature in `public/engine.ts` and `api-manifest.json`.

### F8 — Docs overstate pure helpers as mutating/settling

- **Symbols:** `lat.md/machinery-labor.md:81` ("bookContractor reserves crew days … `applyContractorBookings` posts the bookings"); `contractor-capacity.ts#bookContractor` (363–436, returns a result object, no state write), `#applyContractorBookings` (503–515, returns a percentage).
- **Live-caller chain:** actual mutation is `hire_contractor` handler → `state.scheduled` append (`hire-contractor.ts:674–678`) and `postLedgerEntry` (`machinery.ts` ledger import, posted at `hire-contractor.ts:1211–1223`), not the engine helpers.
- **Observed gap:** a doc-reading agent may expect the helper itself to persist a reservation or charge cash.
- **Fix:** reword `lat.md/machinery-labor.md:81` to "`contractorWeekQuote`/`contractorAvailableCrewDays` compute remaining capacity after bookings; the tool handler persists the reservation and the ledger posts cost".

---

## Resolved since prior audit

- **Prior F1 (next-year bookings checked against this year's pool):** **partially resolved.** Current source passes `yearIndex: bookingYearIndex` into `bookContractor` (`hire-contractor.ts:553`), so the *pool quote* now uses the correct year. The *context/drawdown/remaining* still use the current year — retained as current F2.
- **Prior F3 (booked crew-days not disclosed in the market readout):** **resolved in the primary readout.** `contractorMarketView` (`machinery.ts:472–488`) and `get_contractor_market` (`machinery.ts:1976`) now publish `poolCrewDays`, `bookedCrewDays` (including farm drawdown), `seededBookedCrewDays`, `availableCrewDays`, `remainingCapacityPct`, and `cancellationPct`; observation publishes the same (`observe-views.ts:5518–5539`) plus per-booking `cancellationPenaltyCents` (5493). Residual: the secondary `crewPoolStatus` readout still omits the farm's drawdown — current F5.
- **Prior F2 (no farm-wide shared pool):** **confirmed as deliberate design, reclassified** as current F4 (scope mismatch), not a code regression.
- **Prior F4 (crew-days derived only from acres):** **still open** — current F6.
- **Prior F5 (no committed contention probe):** **not re-verified** — the prompt's fixed-seed probe was skipped per operator instruction; static evidence only. See `08-evidence-and-settlement.md`.

## New since prior audit

- **F1** (High): immediate bookings write no crew-day drawdown — the prior audit stated "repeated bookings are bounded" via `contractorAvailableCrewDays` and did not notice that the immediate path never persists a `contractor_booking` row. This is the most consequential current finding.
- **F7** and **F8** (Low): public penalty-basis split and doc/helper overstatement.

## Verified working (not findings)

- `bookContractor` rejects a request larger than available crew days and returns a **bookable** `nextAvailableWeek` via `nextWeekWithCapacityFor` (`contractor-capacity.ts:401–435`, `254–280`).
- Reputation cannot create crews: `contractorAvailableCrewDays` takes the min of reputation-adjusted and physically-free floors (`contractor-capacity.ts:464–477`); `reputationAdjustedContractorCapacityPct` capped at 100 (535–547).
- Future bookings accumulate drawdown per week and are bounded; multi-week bookings apportion quantity across weeks (`hire-contractor.ts:113–140`).
- Same-field future window overlap refused (`WINDOW_OVERLAP`, `hire-contractor.ts:438–469`); whole acres enforced (349–372); caller `cancellationPct` must equal 0.25 (470–485); term count capped (486–495); 8-week horizon published and enforced (503–538).
- Over-market offers cannot buy capacity; under-quote offers refused (`hire-contractor.ts:580–612`, `748–776`).
- One uniform 25% penalty rule on locked cost across explicit cancellation, Night lapse/expiry/missed-window, and notices (`contractor-capacity.ts:123,480–500`; `machinery.ts:2006,1976`; `coop-system.ts:729–746,1166,1194,1274,1364`; `observe-views.ts:5493`; `observe-alerts.ts:2909–2970`).
- Real field effects and cash settlement for harvest/spray/till/tiling immediate hires (`hire-contractor.ts:861–1210`); not notice-only.
- Tools are registered and phase-admitted (`tools/registry.ts:189`; `tool-codes.ts:96–97`); `hire_contractor` is reachable in standard runs (`labour-management.ts:148–150`; gate at `registry.ts:1071–1073` only when `allowExternalLabor === false`).
- Recorded-only bookings are disclosed (`workforce.ts:1326–1344`; `labor.ts:2126`), and Night settlement dedupes notices and guards obligations with once-keys (`coop-system.ts:1154–1155,780`).
