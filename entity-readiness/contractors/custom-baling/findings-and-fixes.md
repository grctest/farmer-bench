# Findings and fixes — custom baling

Evidence class for every finding: **source-verified** (current `src/`). None were runtime-probed. Fix symbols are exact current source locations.

---

## CB-01 — Critical: fractional `acres` reaches a safe-integer ledger posting

**Where.** `src/farmbench/tools/registry/machinery.ts:1001-1009` (handler accepts any positive `number ≤ field.acres`); `machinery.ts:1130` (`lockedCostCents = ratePerAcre * acres` stored as `amountCents`); `machinery.ts:1212-1213,1317-1329` (immediate posting); `src/farmbench/tools/input-schema-fallbacks.ts:918` (`acres` typed `number`, not `integer`); `src/farmbench/engine/ledger.ts:389-408` (`validateEntries` rejects non-safe-integer at 402); `src/farmbench/engine/coop-system.ts:480-492` (Night posting with no guard); `src/farmbench/engine/tick.ts:99-104` (no catch around systems).

**Impact.** `hire_contractor` with `acres: 10.5` produces a fractional cost. Immediate path: `postLedgerEntry` throws `TypeError` → dispatcher `classifyToolError` → `HARNESS_ERROR` (`src/farmbench/tools/tool-codes.ts:667-681`). Future-booking path: fractional `amountCents` persists (no invariant checks it — `src/farmbench/engine/state/invariants.ts:831-832`); at its due Night, `postLedgerEntry` throws inside `settleDueContractorBookings`, propagating through `runTick` and aborting the tick. Caller-reachable harness fault / state corruption.

**Fix.** In `machinery.ts` after the `acres` derivation (line 1002), require `Number.isSafeInteger(acres)` in both the future-path check (`1003-1009`) and the immediate path (`1001-1009` is shared — add the check there); change `acres`'s entry in `toolArgSchema` (`input-schema-fallbacks.ts:904-919`) to `{type:'integer', minimum:1}` for `acres`; optionally add a defensive integer check on `item.amountCents` in `coop-system.ts:settleDueContractorBookings` (before line 419) and an invariant in `invariants.ts` for `scheduled[].amountCents`.

- **Positive regression:** `hire_contractor{service:'baling',fieldId:F1,acres:10,startDay:...}` books successfully, `amountCents` is an integer, Night settles with a balanced posting.
- **Negative regression:** the same call with `acres:10.5` is rejected at the boundary with `VALIDATION_ERROR` (no state mutation, no ledger throw, no Night crash).

---

## CB-02 — High: +2 honouring is never applied to a settled future booking

**Where.** `src/farmbench/engine/coop-system.ts:402-515` (`settleDueContractorBookings`) posts cost and removes the booking but never calls `adjustReputation`; contrast `src/farmbench/tools/registry/machinery.ts:1392-1406` (immediate path applies `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor job honoured')`).

**Impact.** The documented booking path (`startDay`/`bookOnly` + 25% cancellation term) can only *lose* standing (−3 on cancel, `machinery.ts:1477-1492`); honouring it gives nothing. `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts:385-400`) therefore never benefits a reliable baling client on that path, materially misleading the reputation mechanic.

**Fix.** In `coop-system.ts:settleDueContractorBookings`, after the ledger/cash update at lines 493-512, wrap the returned `next` with `adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` (import from `reputation.ts`), once per settled booking and only at the successful settlement branch (not the defer/expiry branches).

- **Positive regression:** book a future baling week, advance to its due Night, assert `getCounterpartyReputation(state,'contractor').score` rises by exactly 2 once and the next booking sees the higher capacity factor.
- **Negative regression:** cancel the same booking; score drops by exactly 3 and honoured settlement does not run for a cancelled/expired item (no double credit).

---

## CB-03 — High: hired baling charges the farm's own machine wear and fuel

**Where.** `src/farmbench/tools/registry/machinery.ts:1330-1368`: `workMachine` is the first serviceable owned machine; `applyMachineWear` at 1344 and `machineFuelBurnL`/`fuel` posting at 1351-1367 run for **every** contractor hire including `baling` (`opMap.baling='bale_straw'` at 1229, effect `'recorded'` at 1238).

**Impact.** A hired crew is supposed to substitute for an unavailable owned baler/operator without double-counting labour or assets (`lat.md` stage-8 intent). Instead the farm's tractor is worn and an extra fuel expense is posted, so the recorded-only hire is over-charged and machine condition silently degrades. Contractor equipment should not consume the farm's machine.

**Fix.** In `machinery.ts`, scope the owned-machine block (`1330-1368`) to services that actually use farm equipment, or remove it for `baling`/`bookOnly` recorded hires; e.g. gate with `if (operation === 'harvest' || operation === 'till')` (and only when a real field effect was applied), leaving `workMachine` undefined and `fuelCents=0` for `bale_straw`.

- **Positive regression:** a contractor harvest/till order still posts wear and fuel as today.
- **Negative regression:** `hire_contractor{service:'baling',...}` leaves `machinery[].condition`, `engineHours` and the `fuel` ledger balance unchanged; only `contractor_expense` is debited.

---

## CB-04 — Medium: observation/alerts omit recorded-only semantics, curing window and next action

**Where.** `src/farmbench/engine/observe.ts:1749` (only `allowExternalLabor`); `src/farmbench/engine/observe-views.ts:2372-2384` (booking shows id/dueDay/dueYearIndex/amountCents, no `productId`/`supplierId`, no recorded-only flag); `src/farmbench/engine/observe-alerts.ts` has no contractor/bale alerts; tool description `machinery.ts:893` is the only disclosure.

**Impact.** The agent cannot see, in its normal observation, that a paid bale booking does not cure hay, whether a curing window exists, or what the next enabling action is (wait/rebook/meet quote/accept recorded-only cost/cancel). This defeats the "observable and recoverable" gate even though the underlying state exists in tools.

**Fix.** Extend `observe-views.ts:2372-2384` to include `service: item.productId`, `fieldId: item.supplierId`, `crewDays: item.quantity`, `recordedOnly: item.productId === 'baling'` and `cancellationPenaltyCents`; add a contractor alert helper in `observe-alerts.ts` wired from `observe.ts` that names the next action and calls out "bale hire records cost only; curing/moisture risk stays with you" when a `baling` booking exists.

- **Positive regression:** with an active baling booking, observation shows `recordedOnly:true`, the field and crew-days, and an alert naming rebook/cancel/next enabling tool.
- **Negative regression:** with no booking, no contractor alert is emitted and observations are byte-identical for non-contractor runs (standard hash stability).

---

## CB-05 — Medium: `get_contractor_market` publishes unadjusted capacity

**Where.** `src/farmbench/tools/registry/machinery.ts:854-863` uses `weeks.map(q => q.remainingCapacityPct)` (raw seeded share) for `nextWeekWithCapacity`, whereas `get_machinery_status` at `214-217` uses `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))` (own bookings + reputation). `get_shared_market` (`advanced-systems.ts:1805-1807`) also uses raw `contractorWeekQuote`.

**Impact.** After a booking or a reputation change, two public tools disagree on remaining crew-days and `nextAvailableWeek`. An agent planning a second bale hire from `get_contractor_market` can attempt a week that is already exhausted and get `CONTRACTOR_UNAVAILABLE`.

**Fix.** In `machinery.ts:857-863`, map each week through `contractorAdjustedRemainingPct(week, contractorContext(state, service, firstWeek + offset))` before computing `next`; mirror the same adjustment in `advanced-systems.ts:1805-1807` so `get_shared_market` agrees.

- **Positive regression:** with zero bookings and score 50, both tools report identical remaining pct and `nextAvailableWeek` for every service/week.
- **Negative regression:** after a full-capacity booking in week W, both tools report week W as unavailable and name the same next available week.

---

## CB-06 — Medium: expired/deferred bookings are dropped without the 25% penalty

**Where.** `src/farmbench/engine/coop-system.ts:425-447` (expiry after 7 days or 3 deferrals removes the item and emits `CONTRACTOR_BOOKING_EXPIRED` with no `postLedgerEntry` and no reputation change); contrast explicit cancel `machinery.ts:1451-1502`.

**Impact.** A client who simply ignores a booking avoids both the locked cost and the 25% forfeiture, undermining the published cancellation term and letting capacity be reserved at no cost. No feed is minted, but the economic guard is bypassable.

**Fix.** In `coop-system.ts:425-447`, before removing an expired booking, post the 25% penalty using `cancellationPenaltyFromCostCents(item.amountCents ?? 0)` (same account pair as lines 484-490), debit cash via `accountBalanceCents`, and call `adjustReputation(next, COUNTERPARTY.contractor, -3, 'contractor booking expired', clock)`; ensure the penalty is charged at most once (notice-id guard already exists at 418).

- **Positive regression:** an expired booking posts exactly one 25% penalty, cash drops, score drops 3, and a `CONTRACTOR_BOOKING_EXPIRED` notice remains.
- **Negative regression:** an explicitly cancelled booking is not penalised twice (it is removed from `scheduled` before Night settlement).

---

## CB-07 — Low: dead/misleading booking seams

**Where.** `src/farmbench/engine/contractor-capacity.ts:191-199` (`ContractorBooking.cancellationPenaltyCents` computed at `296` as `cancellationPenaltyCents(rateCents, crewDays)` — a per-crew-day value, not 25% of locked cost); `contractor-capacity.ts:270` (`offeredRateCents` accepted and documented at `261-263` but never read); `machinery.ts:1419-1422` echoes `quotedRateCents` only.

**Impact.** No runtime effect today (handlers recompute penalty from `lockedCostCents` at `machinery.ts:1187-1188,1451`), but the unused field/argument invites a future caller to charge the wrong penalty or assume price affects capacity.

**Fix.** Remove `offeredRateCents` from `bookContractor`'s options and the `cancellationPenaltyCents` field from `ContractorBooking`, or recompute that field from `rateCents * crewDays * CONTRACTOR_CANCELLATION_PCT` with a comment that handlers derive the authoritative value from locked cost; keep the documented "price cannot buy capacity" note on `availableCrewDays` (`contractor-capacity.ts:280-283`).

- **Positive regression:** all callers compile with the simplified type and settlement still charges 25% of locked cost.
- **Negative regression:** passing a high `offeredRateCents` (legacy callers) cannot change `crewDays`, rate or capacity.

---

## CB-08 — Low: booking capacity context ignores `dueYearIndex`

**Where.** `src/farmbench/tools/registry/machinery.ts:104-118` computes week from `Math.floor(((item.dueDay ?? 1)-1)/7)` only; `contractorContext` (`120-130`) feeds that to `bookContractor`; `contractorPoolCrewDays` (`contractor-capacity.ts:90-107`) is keyed only by `weekIndex` (no year term).

**Impact.** In a multi-year run, a booking due in week 24 of year 2 draws down week 24 of year 1's capacity, and the seeded pool repeats identically each year rather than reseeding. Can cause spurious `CONTRACTOR_UNAVAILABLE` or double-counted capacity across the year boundary.

**Fix.** Extend `bookedCrewDaysForWeek` to match `item.dueYearIndex` against `state.clock.yearIndex` (or compute an absolute-week index `(dueYearIndex*365 + dueDay-1)/7`), and add the absolute week to the `uniform(...)` coordinate in `contractorPoolCrewDays`/`contractorBookedShare` so capacity genuinely reseeds per year.

- **Positive regression:** a week-24 booking in year 1 does not reduce available capacity for week 24 in year 2.
- **Negative regression:** within one 365-day year, quoted pools/bookings are unchanged (standard hash comparability preserved for the scored horizon).
