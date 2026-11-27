# Findings and fixes — cross-enterprise shared contractor crew-day pool

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe (unique `callId` per call) that produced the observed result. Probe setup and exact commands are in [README.md](README.md).

---

## F1 — Critical: immediate `hire_contractor` never records a booking, so same-week hires are unbounded

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#hire_contractor:1110-1342` (immediate branch — `bookContractor` at `:1112-1118`, ledger/cash at `:1235-1247`, `complete` work order at `:1287-1320`, reputation at `:1310-1324`). No `contractor_booking` scheduled item is written, so `#bookedCrewDaysForWeek:68-82` cannot see it.

**Live-caller chain:** `invokeTool(session,'hire_contractor',{service,field_id,acres})` → `hire_contractor` immediate branch → `bookContractor({seed,service,weekIndex,crewDays,...contractorContext(state,service,weekIndex)})` (`machinery.ts:1112`) → `contractorAdjustedRemainingPct` (`contractor-capacity.ts:327-340`) → `contractorContext` (`machinery.ts:84-94`) → `bookedCrewDaysForWeek` (`machinery.ts:68-82`) reads only `state.scheduled` — which this branch never updates.

**`--seed 1` probe:** probe 2 issued four immediate `combine_harvest` hires on `F-001` (40 acres → 4 crew days each, 16 crew days total) against a 21-day pool: all four `OK`, `effect: "recorded"`, `immediate.afterDrawn` stayed at 1 (the single spec'd booking), `afterMarketDrawn: 0`, `afterStatusAdjustedCurrentWeek: 100`. No rejection, no drawdown. Contrast the spec'd path in the same probe: three 1-crew-day bookings produced `remainingCapacityPct` 100 → 90.91 → 81.82 and a 4-day request was rejected at 3 remaining days.

**Impact:** The benchmark's headline guarantee — "repeated bookings in one week are bounded by the shared pool" — fails on the most direct contractor tool path. An agent can grant itself unlimited contractor capacity by omitting `startDay`/`bookOnly`.

**Fix:** On the immediate branch, append a `contractor_booking` scheduled item (`dueDay = state.clock.day`, `quantity = crewDays`, `productId = service`, `amountCents = costCents`) before returning, or debit an explicit shared-pool state record. Recompute `contractorContext` after the mutation. Add a `--seed 1` regression that fires N immediate hires in one week and asserts `CONTRACTOR_UNAVAILABLE` at the pool boundary.

---

## F2 — High: dedicated market/competitor tools publish NPC-only quotes and ignore the agent's own bookings

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#get_contractor_market:763-802` maps raw `contractorWeekQuote(...)` into `data.quotes` at `:775-786`; `src/farmbench/tools/registry/advanced-systems.ts#get_competitors:1682-1697` does the same at `:1695-1697`. Neither calls `contractorAdjustedRemainingPct` / `contractorContext`. `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote:229-256` sets `bookedCrewDays = pool × contractorBookedShare` (NPC demand only).

**Live-caller chain:** `invokeTool('get_contractor_market')` → `contractorWeekQuote:234` → `contractorPoolCrewDays:90` + `contractorBookedShare:115`; `invokeTool('get_competitors')` → `contractorWeekQuote:1696`. The booking engine instead uses `contractorAdjustedRemainingPct:327` ← `contractorContext` (`machinery.ts:1016`, `:1117`).

**`--seed 1` probe:** after B1–B3 drew 3 of the 11 tiling-W2 crew days, `marketAfterAll.tilingW2` still reported `bookedCrewDays: 0`, `remainingCapacityPct: 100`, and `nextWeekWithCapacity: 0`; `marketAfterB1` was identical despite `drawn: 1`. Probe 3 after exhaustion: `marketW2.remainingCapacityPct: 100`.

**Impact:** The tool the agent is told to use for capacity ("eight weeks of crew-day capacity... Does not book or spend cash") cannot reflect its own commitments, so a planned rebooking is priced against a fiction.

**Fix:** Introduce one `contractorWeekAvailability(state, seed, service, week)` combining seeded pool, NPC share, and `contractorContext` drawdown; call it from `get_contractor_market`, `get_competitors`, `get_machinery_status`, `bookContractor`, and `buildObservation`.

---

## F3 — High: future bookings hold no cash and are never settled at Night; the unused-booking penalty never fires

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#hire_contractor:934-1108` creates a `contractor_booking` with `amountCents` labelled "locked cost" (`:1067-1077`) but posts no ledger entry and does not debit cash. `src/farmbench/engine/finance/obligations-night.ts:46-50` lists `contractor_booking` only in `PAYABLE_SCHEDULED_KINDS` for the read-only payable wall; no Night subsystem settles it.

**Live-caller chain:** `hire_contractor` spec'd branch → `state.scheduled` append (`:1081`) → `bookedCrewDaysForWeek` counts it forever (`:74-81`); `upcomingObligationItems` (`obligations-night.ts:104-114`) only *lists* it. The tool description (`machinery.ts:811-812`) nevertheless promises "cancelling it (or leaving it unused) collects the documented 25% penalty via `cancel_contractor_booking`".

**`--seed 1` probe:** probe 4 booked `tiling` with `dueDay: 15` at day 1 — `ledger.postings.length` stayed 1 and `cashCents` stayed 10_000_000. After `end_phase {wake_in_days: 25}` (day 26): booking still in `state.scheduled` with `quantity: 4`, `cancellationLedgerEntries: []`, `contractorLedgerEntries: []`, pure adjusted availability still 63.64% of the 11-day pool.

**Impact:** A booked window is unbacked; an agent that never cancels pays nothing and permanently pins pool capacity. The documented unused penalty is false.

**Fix:** Add a Night settlement subsystem under `src/farmbench/engine/finance/` that, at `dueDay`/`endDay`, posts the 25% charge via `cancellationPenaltyFromCostCents` and removes/marks the booking; post a balanced `contractor_expense`/`cash` entry when the spec'd booking is created so cash and ledger agree.

---

## F4 — Medium: the observation view surfaces neither the pool/quote/penalty nor the enabling booking tool

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1150-1162` builds `contractor = { bookings: [{id,kind,dueDay,dueYearIndex,amountCents}], npcContractorCapacityPct }` (type at `:535-545`). `src/farmbench/engine/profit-opportunities.ts:297-299` defines a `hire_contractor` opportunity but it was not present at seed 1 day 1.

**Live-caller chain:** `buildObservation` ← dispatcher observation path (`invokeTool('get_observation')`); `visibleProfitOpportunities` → `Observation.opportunities`. Neither reads `contractorWeekQuote` or `CONTRACTOR_CANCELLATION_PCT`.

**`--seed 1` probe:** probe 3 `observationContractor = {bookings: [], npcContractorCapacityPct: 0}`; `observationOpportunities: []`, `observationAlertsContractor: []`. Probe 1's observation had 32 keys including `contractor`, but no pool/quote/penalty field.

**Impact:** An agent budgeting from its status view alone cannot see that capacity is bookable, what a week costs, or that cancellations carry a 25% term; it must discover the market tool out-of-band.

**Fix:** Extend `buildObservation`'s `contractor` view with current/next-week `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `cancellationPct`, and `enablingTool: 'hire_contractor'`; emit the existing hire_contractor opportunity whenever adjusted capacity is positive.

---

## F5 — Medium: a rejected booking reports the exhausted week as `nextAvailableWeek`

**File/symbol:** `src/farmbench/engine/contractor-capacity.ts#bookContractor:301-317` builds `remainingByWeek` from raw `contractorWeekQuote` candidates (`:305-309`) and passes them to `#nextWeekWithCapacity:177-188`, ignoring `options.bookedCrewDays` and `options.contractorScore`. `src/farmbench/tools/registry/machinery.ts#get_contractor_market:778-785` reports `nextWeekWithCapacity` from the same raw quotes.

**Live-caller chain:** `bookContractor` failure branch ← `hire_contractor` spec'd branch (`machinery.ts:1018-1027`) and immediate branch (`:1119-1128`); `get_contractor_market` ← `nextWeekWithCapacity:778`.

**`--seed 1` probe:** probe 2's exhausted week-2 tiling request returned `code: CONTRACTOR_UNAVAILABLE`, `nextAvailableWeek: 2` — the same week that rejected it, while only 3 of a requested 4 crew days were free. Probe 3 confirmed `nextAvailableWeek: 2` and `marketAfterExhaustion.nextWeekWithCapacity: 0` (week 0), neither pointing at a week with real room.

**Impact:** The agent is told to retry the exact week that just rejected it; a decision-affecting stale availability pointer survives on the failure path even though the success path is bounded.

**Fix:** Build failure-branch candidates from `contractorAdjustedRemainingPct(quote, {bookedCrewDays, contractorScore})`, using the same options passed to `bookContractor`; do the same in `get_contractor_market`.

---

## F6 — Medium: no shared pool across enterprises — each contractor service owns an independent weekly pool

**File/symbol:** `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS:55-65` (one base pool per `ContractorService`) and `src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek:74-81` (`productId === service` filter). There is no state object representing a cross-enterprise weekly pool.

**Live-caller chain:** `contractorContext` (`machinery.ts:84-94`) → both `bookContractor` call sites (`:1016`, `:1117`) → `contractorAdjustedRemainingPct` → `applyContractorBookings`. Every consumer inherits the per-service key.

**`--seed 1` probe:** probe 2 `baseline.purePool`: `tiling` W2 = 11, `combine_harvest` W2 = 21, `tiling` W4 = 13. After three tiling W2 bookings drew 3/11, B4 (`combine_harvest`, same W2) reported `remainingCapacityPct: 100` and drew only from its own 21-day pool (`afterAllBookings.drawn = {tilingW2:3, combineW2:1, tilingW4:1}`).

**Impact:** The prompt's central premise — "contractor bookings across enterprises respect a shared weekly crew-day pool" — is not implemented. Contention exists only between bookings of the same service; two enterprises using different services never compete.

**Fix:** Decide and document the scope. For genuine cross-enterprise sharing, key the pool and drawdown by `weekIndex` only (single weekly pool) and drop the `productId === service` filter; otherwise correct `lat.md/machinery-labor.md#Contractor capacity` and the audit prompt to say "per-service pool" and stop claiming a shared cross-enterprise pool.

---

## F7 — Medium: the 25% penalty is rate-uniform but its amount is enterprise-dependent and caller-inflatable

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#hire_contractor:1030-1046` accepts `rateCentsPerAcre`/`rate` provided it is ≥ the engine quote; `lockedCostCents = ratePerAcre * acres` (`:1048`). `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents:359-363` charges 25% of that amount. `BASE_RATE_CENTS:26-36` differs by service (tiling 12000 vs combine_harvest 3500).

**Live-caller chain:** `hire_contractor` spec'd branch → `lockedCostCents` → scheduled `contractor_booking.amountCents` (`:1072`) → `cancel_contractor_booking` (`machinery.ts:1368-1369`) → `cancellationPenaltyFromCostCents` → `cancellationPenaltyCents:343-354`.

**`--seed 1` probe:** probe 2 cancellations: tiling `lockedCostCents 12000 → penalty 3000, ratio 0.25`; combine_harvest `3500 → 875, ratio 0.25`. Rates match, amounts differ 3.4×. Caller override is validated at `:1033-1046` and would scale both proportionally.

**Impact:** "A cancelled booking forfeits the same penalty regardless of enterprise" holds only for the rate. Equal acreage across enterprises forfeits different absolute amounts, and an agent can voluntarily inflate its own forfeiture.

**Fix:** Derive `lockedCostCents` from the state quote only (remove the upward rate override), and either state explicitly that the penalty is "25% of state-derived locked cost" or normalise the amount across services if literal equality is intended.

---

## F8 — Low: published alias `contractorCancellationPenaltyCents` has no live production caller

**File/symbol:** `src/farmbench/engine/contractor-capacity.ts#contractorCancellationPenaltyCents:357` (alias of `cancellationPenaltyCents`). It is re-exported by `src/farmbench/public/engine.ts:391` and `src/farmbench/public/engine-operations.ts:32`; a full `grep` over `src/` and `scripts/` found no call site. `cancellationPenaltyCents` itself is live (`contractor-capacity.ts:296`, `:362`), so this is specifically the alias.

**Live-caller chain:** none in production; only barrel re-exports. Per the prompt rule ("a published function with no live caller is a defect"), record it.

**Fix:** Wire the alias into `cancel_contractor_booking` (`machinery.ts:1369`) or delete it and update `lat.md/machinery-labor.md#Contractor capacity` and `src/farmbench/public/engine*.ts` accordingly.

---

## F9 — Low: `ContractorBooking.cancellationPenaltyCents` is dead data

**File/symbol:** `src/farmbench/engine/contractor-capacity.ts#ContractorBooking:191-199` field set at `:296` (`cancellationPenaltyCents(rateCents, crewDays)`). No production caller reads it: `hire_contractor` uses only `rateCents` (`:1029`) and `quotedRateCents` (`:1339`), and charges `cancellationPenaltyFromCostCents(lockedCostCents)` instead (`:1105-1106`, `:1369`).

**Live-caller chain:** `bookContractor:296` → returned booking object → no reader. The charged value takes a separate path through `cancellationPenaltyFromCostCents`.

**`--seed 1` probe:** probe 2's booking results report `penaltyCents` from the tool (3000/875/3038/…), all equal to 25% of `lockedCostCents`, not to a value carried from the engine booking object; cancelling matched the tool-reported value.

**Impact:** A caller inspecting the engine-level result sees a penalty that is not the one ultimately charged — two published penalty numbers on one logical booking.

**Fix:** Either have `cancel_contractor_booking` charge the stored `ContractorBooking.cancellationPenaltyCents`, or remove the field so there is one penalty source of truth.

---

## F10 — Low: `get_contractor_rate` is a caller-seeded calculator, not a state-derived read

**File/symbol:** `src/farmbench/tools/registry/markets.ts#get_contractor_rate:718-739` passes `numberArg(input,'baseCents',0)` and `numberArg(input,'remainingCapacityPct',0)` directly to `contractorRate` and returns `{rateCents}`.

**Live-caller chain:** `invokeTool('get_contractor_rate', {...})` → `contractorRate` (`commercial-helpers.ts:8`), which is also live on the real path via `contractor-capacity.ts:157` and `machinery.ts:177`. The tool itself does not read `FarmState`, seed, or week.

**`--seed 1` probe:** probe 3 `get_contractor_rate {baseCents:3500, remainingCapacityPct:50}` → `OK`, `rateCents: 4813`, unrelated to any seed-1 week quote (e.g. combine W2 base 3500 at 100% remaining → quoted 3500 in probe 2).

**Impact:** An advisory-only read that cannot change a decision and can advertise a rate no real booking would pay.

**Fix:** Derive both arguments from `contractorWeekQuote(seed, service, week)` using state and the requested week, or mark the tool explicitly as a "what-if calculator" in its description and observation so agents do not treat its result as a quote.

---

## F11 — Low: no `lat.md` anchor states the shared-pool or uniform-penalty contract

**File/symbol:** `lat.md/machinery-labor.md#Contractor capacity:43-47` names the helpers but never states a cross-enterprise shared weekly pool or a uniform cancellation rule. `lat.md/compliance-trade.md#Specialty contracts and identity preservation:43-47` (the prompt's third anchor) documents IP/malting lot discounts and refuge compliance, not contractor commitments or penalties. `lat.md/scheduler.md#Capacity:25-29` covers crew/machines/trucks, not contractor crew days.

**Live-caller chain:** documentation only; the 25% term is published solely through the source doc-comment at `contractor-capacity.ts:70-71` and tool descriptions at `machinery.ts:811-812`, `:1354`.

**Impact:** There is no authoritative written invariant for an agent or auditor to check, which is why F1/F5/F6 can diverge from intent without any doc failing validation.

**Fix:** Add the pool scope, the "one 25% rate on state-derived locked cost" rule, and the authoritative availability helper to `lat.md/machinery-labor.md#Contractor capacity`, and cross-link it from `lat.md/scheduler.md#Capacity` and `lat.md/tool-domains.md#Result codes`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Immediate `hire_contractor` writes no booking; 4×4 crew days accepted on a 21-day pool with drawdown unchanged |
| F2 | High | `get_contractor_market` / `get_competitors` publish NPC-only quotes; 3/11 crew days drawn still shows 100% free |
| F3 | High | Unused bookings post no cash/ledger and never settle; sleeping past dueDay leaves capacity pinned and no 25% penalty |
| F4 | Medium | Observation exposes only booking ids + `npcContractorCapacityPct`; no pool, quote, penalty, or hiring hint |
| F5 | Medium | Rejected week-2 booking reports `nextAvailableWeek: 2` (the same exhausted week) |
| F6 | Medium | Pools are per service (tiling 11 vs combine 21 in W2); no cross-enterprise shared pool |
| F7 | Medium | Penalty rate uniform (25%) but amount differs by service and is caller-inflatable via rate override |
| F8 | Low | `contractorCancellationPenaltyCents` alias has no production caller |
| F9 | Low | `ContractorBooking.cancellationPenaltyCents` is computed but never charged |
| F10 | Low | `get_contractor_rate` returns a caller-seeded rate, not a state quote |
| F11 | Low | No `lat.md` anchor states the shared-pool invariant or uniform penalty rule |
