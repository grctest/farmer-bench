# Findings and fixes — shared-resource contention farmer

Severity-ranked. Each finding cites a live-caller chain or a fixed-seed (`--seed 1`)
probe. Probe outputs are under `probes/`.

---

## F1 — HIGH — Settled bookings release their crew-days from the same week's pool

**What.** The weekly crew-day cap is enforced against *open* bookings, not against *worked*
crew-days. When a `contractor_booking` settles, `settleDueContractorBookings` removes the
item from `state.scheduled`, and `bookedCrewDaysForWeek` counts only `state.scheduled` items
plus immediate-hire markers. The crew-days the crew actually worked stop counting for the
rest of the week, so sequential same-week bookings can exceed the published weekly pool.

**Live chain.**
`advance_one_day`/`end_phase` → `createLaborSystem` (`src/farmbench/engine/labor-system.ts:601`)
→ `runNightDomainPasses` (`labor-system.ts:551`, call at `:582`) →
`settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:1208`), which settles and
filters the scheduled row; `bookedCrewDaysForWeek`
(`src/farmbench/tools/registry/machinery/hire-contractor.ts:119`) reads only
`state.scheduled` + `programsState.funds` markers; the immediate path writes a marker at
`hire-contractor.ts:1483` but the scheduled/settled path writes none.

**Evidence.** `probes/probe-03-cancellation-and-settlement.seed1.out`:
booking `CONTRACTOR-till-0-F-001-3-2` (4 crew-days) settled on day-3 Night; the next morning
week 0 went from `bookedCrewDays: 8`, `availableCrewDays: 7` to `bookedCrewDays: 4`,
`availableCrewDays: 9`; a new day-5 `till` booking for 4 crew-days then returned `OK`.
`probes/probe-02-shared-pool-contention.seed1.out` shows the open-booking path does bound
(`availableCrewDays: 4`, 8-crew-day request refused).

**Fix.**
- In `settleDueContractorBookings` (`coop-system.ts:1208`) at the successful-settlement
  branch (after the field effect and charge), write the per-week share into the durable
  weekly marker keyed exactly as the immediate path:
  `hire_contractor_crew:${item.dueYearIndex ?? clock.yearIndex}:${week}:${item.productId}`,
  summed across the window's weeks.
- In `bookedCrewDaysForWeek` (`hire-contractor.ts:119`), the existing `markerDays` reader
  already picks this key up (`hire-contractor.ts:155-161`) — no new read path needed.
- Do **not** write the marker on `settleBookingForfeiture` (cancellation/lapse) — unused
  capacity should be released.
- Add a regression test with the `probe-03` shape: book day 3, advance to day 4, assert the
  worked crew-days still reduce week 0's `availableCrewDays` and a second same-week booking
  is refused when the pool is exhausted.

---

## F2 — HIGH — `bookContractor` silently drops the `npcBookedSharePct` it is given

**What.** `contractorContext` (`hire-contractor.ts:166`) supplies `npcBookedSharePct`; the
live call sites spread it into `bookContractor` (`hire-contractor.ts:642` and `:840`), but
`bookContractor`'s options type (`src/farmbench/engine/contractor-capacity.ts:382-392`) does
not declare the field and its `contextForWeek` (`:408-413`) copies only `bookedCrewDays` and
`contractorScore`. The pure booking authority therefore ignores the shared competitor-arena
allocation that the published `availableCrewDays` reflects. The `hire_contractor` per-week
pre-check masks this on the hire path; direct callers do not.

**Live chain.**
`hire_contractor` pre-check (`hire-contractor.ts:590-631`) →
`bookContractor` (`contractor-capacity.ts:382`) →
`contractorAvailableCrewDays` (`contractor-capacity.ts:504`) with a context missing
`npcBookedSharePct`. Direct caller that bypasses the pre-check:
`customJobFieldEffect` (`src/farmbench/engine/custom-job-market.ts:237`).

**Evidence.** `probes/probe-01-orientation-surfaces.seed1.out`:
`publishedAvailabilityVsGate.tilingMarketBefore.availableCrewDays = 6` (pool 14, NPC share
54.55%), the tool refused the 8-crew-day request (`neededCrewDays: 8`, `availableCrewDays: 6`),
but a direct `bookContractor({ service: 'tiling', weekIndex: 0, crewDays: 8,
npcBookedSharePct: 54.55 })` returned `pureBookOk: true` with `availableWithNpc: 6`.

**Fix.**
- Add `readonly npcBookedSharePct?: number;` to the `bookContractor` options type and carry
  it into `contextForWeek` (`contractor-capacity.ts:408`):
  `...(options.npcBookedSharePct === undefined ? {} : { npcBookedSharePct: options.npcBookedSharePct })`.
- In `customJobFieldEffect` (`custom-job-market.ts:237`), import
  `npcContractorSharePct` and pass the arena share (or reuse `contractorContext`).
- Add a unit test that `bookContractor` refuses when the NPC share reduces
  `contractorAvailableCrewDays` below the requested crew-days.

---

## F3 — MEDIUM-HIGH — Morning briefing overstates pool availability and understates price

**What.** `get_observation`'s contractor quote strips omit the NPC arena share and
immediate-hire markers and attribute a multi-week window's full crew-days to its first week.
For seed 1 `till` week 0 the briefing reports `availableCrewDays: 22`,
`remainingCapacityPct: 84.62`, `quotedRateCents: 2590` while `get_contractor_market` reports
`9`, `38.46`, `3930`. After an immediate 4-crew-day hire the briefing is still `22` while the
market is `8`.

**Live chain.**
`buildObservation` → `contractorBlock` (`src/farmbench/engine/observe-views.ts:8091`
`contractorBookings`, `:8201` `quoteWeeksFor`, copies at `:8241`, `:8269`, `:8307`, `:8343`,
`:8379`) → `contractorAdjustedRemainingPct` with `{ bookedCrewDays, contractorScore }` only
(no `npcBookedSharePct`, no `bookedCrewDaysForWeek` markers).

**Evidence.** `probes/probe-01-orientation-surfaces.seed1.out` →
`baseline.observation` vs `baseline.market`; `afterImmediateHire.observation` vs
`afterImmediateHire.market`.

**Fix.**
- Replace the local `contractorBookings` filter in the observation quote strips with
  `contractorContext(state, service, weekIndex, clock.yearIndex)` (which includes the marker
  drawdown and NPC share), and compute `availableCrewDays` through
  `contractorAvailableCrewDays`.
- Pass `clock.yearIndex` into every `contractorWeekQuote` call in `observe-views.ts`
  (including the booking-row quote at `:8124`).
- Publish `cancellationPct: CONTRACTOR_CANCELLATION_PCT` in the contractor block.
- Add a test asserting observation and `get_contractor_market` agree on
  `remainingCapacityPct` / `availableCrewDays` / `quotedRateCents` before and after an
  immediate hire.

---

## F4 — MEDIUM — Market quote price is not the rate `hire_contractor` charges

**What.** `get_contractor_market`, `get_machinery_status` and `get_shared_market` publish
`quotedRateCents` derived from the adjusted remaining capacity (NPC share + own bookings +
standing), while `bookContractor` charges `contractorQuotedRateCents(quote.baseRateCents,
quote.remainingCapacityPct)` — the seeded-only quote (`contractor-capacity.ts:429-432`).
`tiling` is the exception: `tilingRatePerAcre` (`hire-contractor.ts:186`) charges the
adjusted rate. For non-tiling services the published quote and the charge differ by ~1.5×.

**Live chain.**
`get_contractor_market` → `contractorMarketView` (`machinery.ts:446`) →
`publishedRatePerAcreCents` with `adjusted`; `hire_contractor` → `bookContractor`
(`contractor-capacity.ts:429`). `tilingRatePerAcre` (`hire-contractor.ts:186`).

**Evidence.** `probe-01`: market `till` week 0 `quotedRateCents: 3930`; immediate hire
`ratePerAcre: 2590`; after hire market `quotedRateCents: 4250`. `probe-02`: market
`quotedRateCents: 5050` after bookings while the bookings were locked at 2590c/acre
(103,600 / 40acres; 103,250 / 35acres ≡ 2950c/acre in week 1).

**Fix.**
- Pick one pricing authority. Preferred: pass the adjusted quote (or a resolved `rateCents`)
  into `bookContractor` so the rate it charges matches the published `quotedRateCents`; then
  remove the `tiling` rate special-case unless the multiplier is intended and documented.
- Otherwise, stop displaying the adjusted rate as `quotedRateCents` in the read surfaces
  and keep `adjustedRemainingCapacityPct` purely for capacity display.
- Add a test asserting `hire_contractor`'s `ratePerAcre` equals the market's
  `quotedRateCentsPerAcre` for every service, including after the NPC share and own
  bookings have moved.

---

## F5 — MEDIUM — `cancellationPenaltyCents` is a published helper with no live caller

**What.** `cancellationPenaltyCents` (`src/farmbench/engine/contractor-capacity.ts:522`) and
`contractorCancellationPenaltyCents` (`:533`) are exported and re-exported on the public
engine surface, but no production caller uses them. The live path uses
`cancellationPenaltyFromCostCents` (`:535`) / `contractorBookingCancellationCents`
(`coop-system.ts:811`) which delegate to `contractorForfeitureCents`
(`contractor-terms.ts:20`). Tests import `cancellationPenaltyCents` only for parity.
This is the "published helper with no live caller" defect class.

**Live chain (what actually settles).**
`cancel_contractor_booking` (`machinery.ts:2118`) → `cancellationPenaltyFromCostCents`
(`machinery.ts:2138`) → `settleBookingForfeiture` (`coop-system.ts:808`) →
`contractorBookingCancellationCents` (`coop-system.ts:811`) → `contractorForfeitureCents`
(`contractor-terms.ts:20`).

**Fix.**
- Either delete `cancellationPenaltyCents` and `contractorCancellationPenaltyCents` (and
  their public exports) or make them the single authority and update
  `machinery.ts:2138`, `hire-contractor.ts:815` and `coop-system.ts:811` to call it.
- Keep `CONTRACTOR_CANCELLATION_PCT` in `contractor-terms.ts` as the single published rate.

---

## F6 — LOW — Single-week refusals use the multi-week refusal reason

**What.** The per-week capacity loop in the `bookOnly` path unconditionally returns
`reason: 'multi-week booking window exceeds capacity in a later week'` even when the window
covers one week (`weekCount === 1`).

**Live chain.** `hire_contractor` future-window path, `hire-contractor.ts:590-631` (return
at `:628`).

**Evidence.** `probe-01` `publishedAvailabilityVsGate.result.data` (week 0 single-week window,
`reason` names a "later week"); `probe-02` `contendedBooking.data`.

**Fix.** Branch the message on `weekCount`: for one week, report
`Contractor ${service} week ${week} has ${weekAvailable} crew-day(s) free but the booking
needs ${neededCrewDays}`; reserve the "later week" text for `weekCount > 1`.

---

## F7 — LOW — `crewPoolStatus` (only via `get_worker_exposure`) reports seeded-only capacity

**What.** `crewPoolStatus` (`src/farmbench/engine/workforce.ts:1391`) builds its current-week
per-service rows from `contractorWeekQuote` only — no own-booking drawdown, no NPC share, no
rate, no cancellation term. It is exposed only inside `get_worker_exposure`
(`src/farmbench/tools/registry/labor.ts:2195`). Seed 1 reports `remainingCapacityPct:
84.615` for `till` while the gate reports 38.46.

**Live chain.** `get_worker_exposure` (`labor.ts:2158`) → `crewPoolStatus`
(`workforce.ts:1391`); no other production caller (`rg "crewPool"` finds only this one).

**Evidence.** `probe-01` `baseline.workerExposureCrewPool`.

**Fix.** Compute `crewPoolStatus` from `contractorContext` (or delete it and surface the
market view); if kept, add `availableCrewDays`, `quotedRateCents` and `cancellationPct` and
call it from the Morning briefing or `get_action_capacity`.

---

## F8 — LOW — `get_shared_market` ignores immediate-hire markers and misattributes windows

**What.** `sharedMarketReport` (`src/farmbench/tools/registry/foundation.ts:970`) sums
`contractor_booking` rows where `item.weekIndex === weekIndex` (`:1005-1016`) rather than
calling `bookedCrewDaysForWeek`. It therefore misses `hire_contractor_crew` and
`custom_job_crew` markers and counts a multi-week window's whole crew-days in its first
week.

**Evidence.** `probe-01` `afterImmediateHire.sharedMarket` (booked 4) vs market (booked 8).

**Fix.** Replace the local filter with
`bookedCrewDaysForWeek(state, requestedService, weekIndex, state.clock.yearIndex)` and use
`contractorAvailableCrewDays` for the published availability.

---

## F9 — LOW — Observation booking rows use a year-0 quote and only their own crew-days

**What.** `observe-views.ts:8124` calls `contractorWeekQuote(seed, service, weekIndex)`
without a year argument, and `:8142` computes the row's `remainingCapacityPct` from
`bookedCrewDays: item.quantity` alone. In a multi-booking or next-year state the booking row
quotes a different pool/availability than the gate.

**Fix.** Pass `clock.yearIndex` and use the accumulated `bookedCrewDaysForWeek` for the
week; or drop the row's `remainingCapacityPct` in favour of the shared week quote.

---

## F10 — LOW — Multi-week windows pass the window total to `bookContractor` for week 1

**What.** The tool's pre-check splits a window's crew-days across weeks
(`hire-contractor.ts:595-631`), but then calls `bookContractor` with the full `crewDays` for
`startWeek` (`:633-645`). The mismatch is masked today by F2 (NPC share dropped); once F2
is fixed, multi-week bookings can be falsely refused because the total is compared with the
first week's availability.

**Fix.** When F2 is fixed, call `bookContractor` per week with the per-week
`neededCrewDays`, or pass a `bookedCrewDaysForWeek`/availability resolver that knows the
window is split. Add a test with a window whose per-week shares fit but whose total exceeds
one week's pool.

---

## F11 — INFO — Year-scale evidence is limited

**What.** The committed `docs/reference/scripted-year-baseline.json` seed-1 attempt has no
contractor fields (only outcome/NAV/profit/hash). A 365-day live dispatcher year is
impractical here (~16 s per simulated day in this environment). Year-scale confidence rests
on the source trace plus the fixed-seed short probes; see `verification.md`.

**Fix (optional).** Extend the reference artifact with per-service contractor pool/booked/
available metrics, booking counts, and forfeiture totals so the annual behaviour is pinned
without re-running a live year per audit.

---

## Implementation status (2026-12-31)

All originally flagged defects are now enforced in the current tree. F11 (extending the
committed 365-day reference artifact with contractor metrics) is the only Blocked item and is
blocked by the task's prohibition on regenerating golden/reference artifacts and the
year-long compute cost, not by missing code. Probe re-runs are stored beside the originals
as `*.postfix.out`; the original audit evidence is left intact.

| Finding | Severity | Status | Files / symbols changed or verified | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | **Implemented and verified** | `src/farmbench/engine/coop-system.ts` `settleDueContractorBookings` (writes `hire_contractor_crew` markers per week via `accumulateContractorCrewMarker`; no marker on `settleBookingForfeiture`); `src/farmbench/engine/contractor-capacity.ts` `bookedCrewDaysForWeek` reads them. | `probe-03-cancellation-and-settlement.seed1.postfix.out` (`bookedCrewDays` stays 8 after settlement); `tests/contractor-quote.test.ts` "a settled booking keeps its crew-days drawn for the rest of the week". |
| F2 | High | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts` `bookContractor` options + `contextForWeek` carry `npcBookedSharePct`; `src/farmbench/engine/custom-job-market.ts` `customJobFieldEffect` passes `npcContractorSharePct` and `bookedCrewDaysForWeek`. | `probe-01-orientation-surfaces.seed1.postfix.out` (`pureBookOk: false`, `CONTRACTOR_UNAVAILABLE`); `tests/contractor-quote.test.ts` "bookContractor enforces the NPC arena share it is handed"; `tests/unit/engine/custom-job-market-delivery.test.ts` (14 pass). |
| F3 | Medium-High | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` `contractor` block now publishes `cancellationPct`; quote strips use `contractorContext`/`contractorAvailableCrewDays`; `src/farmbench/tools/registry/machinery.ts` `get_machinery_status` contractor block publishes `cancellationPct`; `src/farmbench/tools/registry/foundation.ts` `sharedMarketReport` uses `contractorContext` and accumulated `bookedCrewDays`. | `probe-01...postfix.out` (observation = market = machinery = shared = worker pool: 38.46 / 9 / 2590 before; 31.72 / 8 / 2860 after immediate hire); `tests/contractor-quote.test.ts` "observation, market and shared market match after an immediate hire". |
| F4 | Medium | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts` `contractorPriceRateCents` is the single pricing basis used by market, observation, foundation and `hire_contractor`; `tilingRatePerAcre` uses the same `contractorPriceRemainingPct` basis. | `probe-01...postfix.out` (market `quotedRateCents: 2590`, immediate charge `ratePerAcre: 2590`, post-hire 2860); `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` 51 pass (CCH-M2/M3). |
| F5 | Medium | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts` `cancellationPenaltyCents` delegates to `contractorForfeitureCents`; `cancellationPenaltyFromCostCents` delegates to `cancellationPenaltyCents`; `src/farmbench/engine/coop-system.ts` `contractorBookingCancellationCents` delegates to `cancellationPenaltyCents`, so the published helper is on the live forfeiture path. | `probe-03...postfix.out` (25% penalties: 25,900c / 25,025c; cash delta equals penalty sum); `tests/contractor-quote.test.ts` cancellation-parity test; `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` CCH-M10. |
| F6 | Low | **Implemented and verified** | `src/farmbench/tools/registry/machinery/hire-contractor.ts` per-week refusal branches `reason` and notice on `weekCount === 1` vs multi-week. | `probe-01...postfix.out` ("Contractor tiling week 0 has 6 crew-day(s) free but the booking needs 8"); `probe-02...postfix.out` (single-week week 0 / week 1 refusals name the week); `tests/contractor-quote.test.ts` "a single-week refusal names the week instead of a later week". |
| F7 | Low | **Implemented and verified** | `src/farmbench/engine/workforce.ts` `crewPoolStatus` now derives `remainingCapacityPct`, `bookedCrewDays`, `availableCrewDays` and `quotedRateCents` through `contractorContext`/`contractorAvailableCrewDays`/`contractorPriceRateCents` and publishes `cancellationPct`. | `probe-01...postfix.out` (`workerExposureCrewPool` matches market before and after the hire); `tests/contractor-quote.test.ts` parity test; `tests/unit/engine/enh-crew-pools.test.ts` (6 pass, updated fixture). |
| F8 | Low | **Implemented and verified** | `src/farmbench/tools/registry/foundation.ts` `sharedMarketReport` replaces the local booking filter with `contractorContext` (which calls `bookedCrewDaysForWeek`), adds own drawdown to `bookedCrewDays`, and uses `contractorAvailableCrewDays`/`contractorPriceRateCents`; year index threaded through both week blocks. | `probe-01...postfix.out` `afterImmediateHire.sharedMarket.bookedCrewDays: 8`; `tests/contractor-quote.test.ts` parity test. |
| F9 | Low | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` booking rows pass `bookingYearIndex` into `contractorWeekQuote`, use `contractorContext` for accumulated drawdown, and spread multi-week windows into `crewDaysByWeek`. | `probe-01...postfix.out` parity; `ts` test `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` CH-03 booking-year test (51 pass). |
| F10 | Low | **Implemented and verified** | `src/farmbench/tools/registry/machinery/hire-contractor.ts` passes only `startWeekCrewDays` (per-week share) to `bookContractor` after the all-week pre-check. | `probe-02...postfix.out` multi-week split; `tests/contractor-quote.test.ts` "a multi-week window is checked per week, not against its total in week 0". |
| F11 | Info | **Blocked (environment/scope constraint)** | No code change. `scripts/reference-year-common.ts` builds attempts from a 365-day run and the task prohibits running `bun run reference:year` / golden regeneration; the committed `docs/reference/scripted-year-baseline.json` has only outcome/NAV/profit/hash and cannot be extended without that run. | Source inspection: `scripts/reference-year-common.ts:44-100`; committed artifact attempts keys; prohibition in task brief §4. Live fixed-seed probes provide the annual-contract evidence without regenerating the artifact. |

### Additional report items closed in the same scope

- Stage 04 item 3 (`bookOnly` response reported pre-booking capacity): `hire-contractor.ts`
  now computes `remainingCapacityPct` from the post-booking state and also publishes
  `availableCrewDaysAfter`. Verified by `tests/contractor-quote.test.ts` "a booking response
  publishes the post-booking capacity".
- Stage 01 item 4 (cancellation term missing from the briefing): observation contractor block
  now publishes `cancellationPct: 0.25`; verified in the parity test and probe-01.
- Stage 01 item 5 (`get_action_capacity` omitted contractor capacity): already surfaced under
  `data.contractor` (`contractorWeekCapacityForState`), verified by inspection of
  `src/farmbench/tools/registry/scheduler.ts`.

### Verification commands run

| Command | Result |
|---|---|
| `bun test tests/contractor-quote.test.ts` | **pass** — 18/18 |
| `bun test tests/unit/engine/enh-crew-pools.test.ts` | **pass** — 6/6 |
| `bun test tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` | **pass** — 51/51 |
| `bun test tests/unit/engine/custom-job-market-delivery.test.ts` | **pass** — 14/14 |
| `bun test tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` | 18 pass / 2 pre-existing fail (`weekCount` fixture expects 9 while current contract is 8; unrelated to this scope) |
| `bun prompt_results/.../probes/probe-01-orientation-surfaces.seed1.ts` | **pass** — all five surfaces agree; refusal reason names week; pure NPC gate refuses |
| `bun prompt_results/.../probes/probe-02-shared-pool-contention.seed1.ts` | **pass** — weeks independent, refusal reason names week, multi-week split |
| `bun prompt_results/.../probes/probe-03-cancellation-and-settlement.seed1.ts` | **pass** — penalties 25%/25%, settlement retains 4 worked crew-days (booked stays 8) |
| `bunx biome check` on changed files | pass for the files whose own formatting changed (`tests/contractor-quote.test.ts`, `src/.../custom-job-market.ts`, `src/.../foundation.ts`); remaining warnings in pre-existing large files are unrelated |

### Intended behavior changes

- The booking response's `remainingCapacityPct` now reflects post-booking capacity (plus
  `availableCrewDaysAfter`).
- `get_shared_market` and `crewPoolStatus` now publish the same adjusted booked/available/rate
  figures as `get_contractor_market` (previously seeded-only).
- `bookContractor` now rejects requests beyond the NPC-arena-adjusted availability, and
  `custom_job` acceptances draw the same arena share.
- Single-week capacity refusals use a single-week reason instead of the multi-week reason.
