# Findings and fixes - the custom-hire farmer

Severity: **Critical / High / Medium / Low**. Every finding cites a file/symbol pair and its live-caller chain (or states explicitly that no caller exists). Evidence is source-verified; no dispatcher probe was executed in this run because the operator forbids running the test suite for compute reasons. Committed fixed-seed evidence is cited from `docs/reference/scripted-year-baseline.json` where it exists.

Summary: 2 critical, 7 high, 9 medium, 6 low.

---

## Critical

### F57-01 - `accept_custom_job` charges late liability to cash twice

- **Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (`netCents` at :420, entries at :428-457, ledger at :494-517).
- **Caller chain:** `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` -> `accept_custom_job` -> `acceptCustomJob` -> `postLedgerEntry`.
- **Observed:** `netCents = max(0, revenueCents - liabilityCents)`, but the entries post `cash` debit `netCents`, `custom_work` credit `netCents`, `losses` debit `liabilityCents` and `cash` credit `liabilityCents`. Cash delta is `net - liability`, not `net`. With 4,000c x 2 units, a 6,000c morning cap and one day late (liability 2,800c, net 3,200c) cash moves +400c instead of +3,200c; at ten days late (liability 6,000c, net 0) cash moves -6,000c.
- **Why it matters:** late work is punished twice in cash while `custom_work` income is understated by the liability; a solvent farm is pushed toward the bankruptcy gate for a mechanic that claims to be a buffer.
- **Fix:** post `cash` debit `netCents`, `losses` debit `liabilityCents`, `custom_work` credit `revenueCents` (balanced, cash delta = net), matching the record path's ledger shape at `src/farmbench/tools/registry/finance.ts:3078-3150`.

### F57-02 - Two independent ancillary cap ledgers double the phase and season ceilings

- **Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (:388-411) vs `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (:2995-3025, :3192-3201).
- **Caller chain:** `marketChannelsToolEntries` -> `accept_custom_job` reads `extendedSystems.customJobMarket.settled`; `financeToolEntries` -> `record_ancillary_income` reads `extendedSystems.ancillary`. Neither reads the other.
- **Observed:** both use `SEASON_ANCILLARY_CAP_CENTS` (4,000,000) and `cappedAncillaryIncomeCents`, but the accept path applies the phase cap per job (no `recordedThisPhaseCents`) and its own season sum, while the record path is cumulative in `extendedSystems.ancillary`. Two 9,000c jobs in one afternoon pay 18,000c; a season can collect 4,000,000c from each path (8,000,000c total). The observation `capCents` (`src/farmbench/engine/observe-views.ts:1846-1851`) reports only the record ledger.
- **Why it matters:** the published anti-dominance guarantee is doubled, and the agent sees a cap readout that disagrees with half of its income.
- **Fix:** one persisted ledger (`extendedSystems.ancillary`); both tools reserve through a shared `reserveAncillaryIncome(state, gross, phase)` helper, and the accept path records `recordedThisPhaseCents` keyed by year/day/phase.

---

## High

### F57-03 - The offer gate is circular: the agent authors rate/units and grants its own licence

- **Where:** `src/farmbench/tools/registry/finance.ts#post_custom_offer` (:2702-2754; rate/units :2714-2715; key :2730; licence :2735-2740); settlement reads it at :2779-2868.
- **Caller chain:** `financeToolEntries` -> `post_custom_offer` -> `programsState.applications` -> `record_ancillary_income` and `publishedCustomWorkOffers` (`src/farmbench/engine/finance.ts:52-74`; observation `observe-views.ts:1833-1854`).
- **Observed:** `rateCents` and `units` are arbitrary positive safe integers chosen by the caller; `licenceGranted: true` appends `custom_work_licence`. There is no engine price, no neighbour binding, no expiry. The caller-supplied rate/units to `record_ancillary_income` are ignored, but the same caller set them one call earlier.
- **Why it matters:** "engine-derived quote" is really "agent-issued invoice"; the margin is whatever the agent declares, bounded only by the phase/season caps. The licence gate can never bind.
- **Fix:** make offers engine-authored (reuse the neighbour formula in `custom-job-market.ts:220-237` or `contractor-capacity.ts#contractorBaseRateCents`), derive units from a real field/work order, persist issued/expiry days, and move `custom_work_licence` to a paid certification path.

### F57-04 - Late liability is caller-controlled, capped by income, and vanishes at the cap

- **Where:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (`daysLate`/`completed` :2912-2916; liability :3043-3046; zero-income early return :3056-3077; standing :3203-3212); `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (:361-362, :412-420); `src/farmbench/engine/finance.ts#postCustomWorkLateLiability` (:143-195).
- **Caller chain:** `financeToolEntries` -> `record_ancillary_income` -> `customWorkLateLiabilityCents`; `marketChannelsToolEntries` -> `accept_custom_job` -> `customWorkLateLiabilityCents`. `postCustomWorkLateLiability` has no production caller (only `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:459-464`).
- **Observed:** lateness is a caller argument; `CustomJobOffer.deadlineDay`/`deadlineYearIndex` (`custom-job-market.ts:232-233`, :265-266) are never consumed by settlement, expiry or deadline logic (they only travel inside the quoted offer payload). Liability is `min(income, claim)` on both paths, so it is zero when caps are exhausted; with zero declared costs the record handler returns `OK` before applying any standing hit. On the accept path `net` is floored at zero, so a job is never net negative - contradicting `customWorkLateLiabilityCents`' own doc (`ancillary-income.ts:141-147`) and `tests/unit/engine/waste-ancillary-income.test.ts:180-189`.
- **Why it matters:** the advertised downside (accepting more jobs than you can finish is net negative) does not exist; a late job at the cap is free.
- **Fix:** derive lateness from the persisted deadline and settlement clock; settle the full claim through `postCustomWorkLateLiability` (cash then `accounts_payable`) regardless of the income cap; apply standing outside the early return; remove the `max(0, ...)` floor.

### F57-05 - Record-path standing bypasses the canonical custom-work authorities

- **Where:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (:3203-3212) calls `adjustReputation` directly; canonical writers `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit` (:202-220) and `src/farmbench/engine/community.ts#postCustomWorkStanding` (:749-765).
- **Caller chain:** `financeToolEntries` -> `record_ancillary_income` -> `adjustReputation` (`src/farmbench/engine/reputation.ts:196-249`). `applyCustomWorkStandingHit` is called only from `custom-job-market.ts:123`.
- **Observed:** no `neighbours[].standing` write (the NAV-priced bucket, `src/farmbench/engine/scoring.ts:629-655`) and no `COUNTERPARTY.contractor` reputation write (the key `quote_custom_job` and the observation's `buyerStanding` read through `src/farmbench/engine/buyer-standing.ts:153-214`). The hit lands on the caller's raw `clientId` spelling, so a bare `neighbour-hansen` writes a different reputation row than the canonical `neighbour:neighbour-hansen`.
- **Why it matters:** the agent sees a buyer-standing number that late settlement never moves, and the neighbour standing that prices NAV is untouched.
- **Fix:** call one canonical function that adjusts `COUNTERPARTY.contractor` reputation and the resolved neighbour standing once; reject client ids that are not exact `neighbours[].id` values.

### F57-06 - Neighbour standing is double-docked on late/failed market jobs

- **Where:** `src/farmbench/engine/custom-job-market.ts#customJobStanding` (:106-130).
- **Caller chain:** `marketChannelsToolEntries` -> `accept_custom_job` -> `acceptCustomJob` -> `customJobStanding` -> `postCustomWorkStanding` (`community.ts:749-765`) then `applyCustomWorkStandingHit` (`finance.ts:202-220`).
- **Observed:** for a late/failed job both helpers call `adjustNeighbourStanding` on the same neighbour with a negative delta: `-max(1, hit)` then `-hit`. With the inline hit 30 a failure docks 60 standing points; NAV and reputation are written twice.
- **Why it matters:** one failure is double-priced, and the two helper docs each claim to be the single authority.
- **Fix:** `postCustomWorkStanding` owns the neighbour store; `applyCustomWorkStandingHit` adjusts only `COUNTERPARTY.contractor`, or pass `hit = 0` for the duplicate leg.

### F57-07 - The documented contractor-capacity/work-order field effect is unreachable

- **Where:** `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` (:133-198; field match :145-151; hard-coded seed :155); `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (:218-272).
- **Caller chain:** `marketChannelsToolEntries` -> `accept_custom_job` -> `acceptCustomJob` -> `customJobFieldEffect`.
- **Observed:** every offer's `clientId` is `neighbour:<id or offerKey>` (:225, :259), while the lookup compares it with `field.id` (`F-###`) and `field.parcelId` (`P-###`), so `field` is always `undefined` and the function returns `{workOrderId: null}`. `lat.md/enterprise-economics.md` (Ancillary income) states that a clean on-time field job "also books real contractor capacity and a work order ... so cash and field effect settle together".
- **Why it matters:** the only documented link from custom hire to machinery/labour capacity and field operations never executes; custom work consumes no capacity and performs no field work. Even if reached, `bookContractor` is seeded with the literal `'farmbench'` instead of the run seed.
- **Fix:** resolve the client's field through a real neighbour-to-field link (or accept a field id argument validated against the offer), pass `systemSeed` to `bookContractor`, and add an assertion/test that a clean job produces a work order.

### F57-08 - `accept_custom_job` pays on acceptance with no work evidence

- **Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (:325-543).
- **Caller chain:** `marketChannelsToolEntries` -> `accept_custom_job` -> `acceptCustomJob` -> `postLedgerEntry`.
- **Observed:** the only prerequisites are a published offer, a licence when flagged, a neighbour id for late/failed claims and a per-job owner-hour check. No completed harvest order, machine hours or work order is required - unlike `record_ancillary_income`, which enforces `NO_WORK_EVIDENCE` (`src/farmbench/tools/registry/finance.ts:2884-2897`). The field effect that would create work is unreachable (F57-07).
- **Why it matters:** accepting an offer is free money bounded only by the caps and the offer count; the mechanic is a claim, not work.
- **Fix:** bind an actual work order (or the same harvest-evidence gate) before settlement, and consume the offer only after the work is recorded.

### F57-09 - `ALREADY_ACCEPTED` is unregistered and becomes a harness error

- **Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (:343-349) returns `ALREADY_ACCEPTED`; `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` does not contain it (`ALREADY_SETTLED` is at :152).
- **Caller chain:** `marketChannelsToolEntries` -> `accept_custom_job` -> `acceptCustomJob` -> `src/farmbench/runner/dispatcher.ts:1575-1588`, which converts an unregistered code into `HARNESS_ERROR` and pushes it to `session.harnessErrors`.
- **Observed:** a second accept in a later round returns `HARNESS_ERROR` with `harness: true` instead of the benign `ALREADY_ACCEPTED` that `tests/unit/w4-inputs.test.ts:303-307` asserts at the function level.
- **Why it matters:** a normal retry is classified as a harness fault, violating the error model's separation of agent mistakes from harness faults and tainting attempt evidence.
- **Fix:** add `ALREADY_ACCEPTED` to `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES`, or return the already-registered `ALREADY_SETTLED`.

---

## Medium

### F57-10 - Owner hours are checked per job and never charged to the shared budget

- **Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (:375-387, constant :31); `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (:2900-2911).
- **Caller chain:** both tools -> `ownerHourConflict` only. The shared authorities `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` and `src/farmbench/engine/labor.ts#recordOperatorHoursWorked` (:596) are not called.
- **Observed:** each call is checked against a 12-hour constant but nothing persists hours used, so ten 12-hour jobs pass in one day. The record path skips the check entirely unless `ownerHours` or `offFarmHours` is supplied, and treats `units` as hours in its default. Off-farm hours are not added to `wellbeing.workedHoursToday` either.
- **Fix:** persist daily custom-work hours and check the remainder; convert units through `hoursPerUnit`; route hours through `recordOperatorHoursWorked`.

### F57-11 - Costs and wage are caller-supplied; the calibrated wage authority is unused

- **Where:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (costs :3026-3042; wage :2988); `src/farmbench/engine/calibrated-livestock.ts#loadedWageCentsPerHour` (:676-685); `src/farmbench/validity/calibration.ts` `average-farm-wage` band (:1193-1204).
- **Observed:** zero declared costs pay full capped income even though the scheduler already charged the bound order's fuel/wear; the wage is whatever the caller sends (scripted driver 8,500 c/h at `scripted-day-loop.ts:18`, lens 57 at 10,000/1,000 c/h at `lifecycle-drivers-environmental.ts:1496-1512`, versus the 1,900-1,920 band). A wage supplied alongside an offer is added to the offer gross (`finance.ts:2988-2994`).
- **Fix:** derive costs from the work order and payroll; price wages at `loadedWageCentsPerHour()`; ignore wage on offer-backed calls.

### F57-12 - Work evidence is generic and can settle the same order once per phase

- **Where:** `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` (:196-224); completion-marker logic (:2940-2987).
- **Observed:** any completed harvest order with a machine qualifies - it is not tied to the offer, client or machine hours. The persisted marker is a day marker, so a second settlement in another phase of the same day passes (`priorCompletionMarker === settlementMarker`, `postingOnceKey` undefined) and can pay up to three times per evidence per day.
- **Fix:** key evidence to the offer and the order's machine hours; make the marker a true once-key per evidence id.

### F57-13 - The observation slice is partial and prunable

- **Where:** `src/farmbench/engine/observe-views.ts` (:1833-1854, bounded at :2038); `src/farmbench/engine/observe-views-slices.ts` (:48, :51-69); `src/farmbench/engine/observe.ts` (:2424-2436, :4353).
- **Observed:** only posted offers (no neighbour offers), only when they exist; no phase cap, deadline, margin or liability; `capCents` is null until the first settlement; the slice is 10th in the prune order under a 900-character budget and can be dropped entirely.
- **Fix:** always publish a compact block with both offer sources, phase/season caps, next deadline and expected liability; give it a guaranteed budget.

### F57-14 - Documented settlement helpers have no production caller

- **Where:** `src/farmbench/engine/finance.ts#resolvePublishedCustomWorkRates` (:81-136) and `#postCustomWorkLateLiability` (:143-195).
- **Caller chain:** none in `src/`; only `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:428-476`. Neither is in `src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES`.
- **Observed:** the live handler re-implements the resolver and already diverges (helper returns `NO_OFFER` + `custom_work_licence_required`; tool returns `LICENCE_REQUIRED`). `lat.md/finance.md` still describes both as the custom-work money seams.
- **Fix:** call them from `record_ancillary_income` (or remove them and correct the doc).

### F57-15 - `customWorkMarginCents` is called with rate 1 and units = cents

- **Where:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (:3047-3054) -> `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` (:128-139).
- **Observed:** the helper's contract is `rate x units - cost`; the call uses `rateCents: 1, units: recordedCents`, so it computes `recorded - cost` and can never express the real offer margin. The result is echoed as `netCents`, not posted as a margin basis.
- **Fix:** pass the real rate/units and the capped revenue separately, or replace with an explicit `netCustomWorkCents`.

### F57-16 - Standing-hit formulas diverge between live paths

- **Where:** `src/farmbench/engine/ancillary-income.ts#customWorkStandingHit` (:165-175), used at `src/farmbench/tools/registry/finance.ts:3205`; inline at `src/farmbench/engine/custom-job-market.ts:422`.
- **Observed:** a failed job docks 30 points on the record path but `max(1, round(0 + 2)) = 2` on the market path.
- **Fix:** use `customWorkStandingHit` on both paths.

### F57-17 - The market path records net (not gross) revenue and hides the season cap

- **Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (:392-411, settled record :500-507, result :524-541).
- **Observed:** `SettledCustomJob.revenueCents` is `netCents`, so the season ledger tracks net rather than gross; the result publishes phase-capped `grossCents` and `netCents` but not the season-capped `revenueCents`, so an agent at the season ceiling sees `netCents: 0` with no reason.
- **Fix:** record gross separately and publish `revenueCents` plus `remainingSeasonCapCents`.

### F57-24 - No fixed-seed 365-day evidence covers the custom-work offer loop

- **Where:** `docs/reference/scripted-year-baseline.json`; `src/farmbench/runner/scripted.ts:904-912`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1496-1512`; `src/farmbench/validity/exploits.ts` (:166, :263, :419-422, :531-532, :752-755).
- **Observed:** the committed `custom_hire` mechanic scenario (seed 1) is a wage-only call: profit 5,988c, target account cash, target value flow 6,000c, one tool code `record_ancillary_income: OK`. Lens 57 (seed 3) also varies only the wage (cash delta 5,000c). The static `ancillary_ghost` bot is caller arithmetic (300,000c revenue - 320,000c debit) and the executed probe is a single `accept_custom_job` for a nonexistent offer.
- **Why it matters:** the 365-day artifact proves the wage/cap path, not the custom-hire market, margin, late-liability or standing loop; no probe would catch F57-01/F57-02.
- **Fix:** add a `custom_hire_offer` mechanic scenario and a lens arm, regenerate the reference artifact, and extend the executed exploit probe to cover a self-posted offer, a repeat accept and a late settlement.

---

## Low

### F57-18 - The dominance guard is a notice, not a block

- **Where:** `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` (:183-193) -> `src/farmbench/tools/registry/finance.ts` (:3001-3018, notice :3165-3182).
- **Observed:** the handler still posts capped income and returns `OK`; `dominanceBlocked` is reported but never rejects. `lat.md/enterprise-economics.md` says the guard "stops ancillary income from dominating the score"; `tests/unit/engine/waste-rumour-ancillary.test.ts:197-232` pins the notice-only behaviour.
- **Fix:** either reject further postings when tripped or correct the doc to "advisory tripwire; caps bound income".

### F57-19 - Posted offers have no expiry, dedupe, or neighbour binding; duplicate ids resolve differently

- **Where:** `src/farmbench/tools/registry/finance.ts#post_custom_offer` (:2713-2733); readers `src/farmbench/engine/finance.ts:52-74` and `src/farmbench/engine/custom-job-market.ts:275-282` (record handler loops and keeps the last match at `finance.ts:2806-2822`).
- **Observed:** an offer posted on day 1 settles on day 365; the same `offerId` can be posted at several rates; the market reader keeps the first and the finance handler keeps the last. An `offerId` containing `:` creates an entry both readers skip while the tool returns `OK`.
- **Fix:** validate `^[A-Za-z0-9_-]+$`, reject a duplicate id, and store an issued/expiry day.

### F57-20 - `quote_custom_job` advertises arguments it ignores

- **Where:** `src/farmbench/tools/registry/market-channels.ts#quote_custom_job` (:1387-1401); `src/farmbench/tools/input-schema-fallbacks.json` lists `hours`, `completed` and `daysLate` for it.
- **Observed:** the handler reads only `offerId`; the other keys are silently ignored, and the ignored-argument policy treats them as honoured because the fallback table declares them.
- **Fix:** remove those keys from the quote surface or echo them in `ignoredArgs`.

### F57-21 - Caps and wage have no calibration authority; the night cap is unreachable

- **Where:** `src/farmbench/engine/ancillary-income.ts` (:17-22, :29); `src/farmbench/validity/calibration.ts` (:1193-1204).
- **Observed:** the phase/season caps are bare constants with no calibration band or provisional-register row; the `average-farm-wage` band exists but is not read by `record_ancillary_income`; `PHASE_CAP_CENTS.night` can never be used because both tools are `M/A/E` and coerce night to evening.
- **Fix:** register the caps in `CALIBRATION_BANDS`/`PROVISIONAL_REGISTER`, price wages from the band, and drop or document the night entry.

### F57-22 - Ancillary year rollover is lazy, so the observation cap can be stale

- **Where:** `src/farmbench/engine/state/types.ts` (`ancillary` seam :219-225); `src/farmbench/tools/registry/finance.ts` (:2998-3000); `src/farmbench/engine/observe-views.ts` (:1846-1851).
- **Observed:** `incomeCents` is only reset when the first settlement of a new year compares `capYearIndex`; there is no Night reset. Before that call the observation reports the previous year's remaining cap.
- **Fix:** reset the counter in a Night pass (or key the read by `capYearIndex === clock.yearIndex`).

### F57-23 - The docs named by the lens are silent on custom hire; the one that covers it overstates the field effect

- **Where:** `lat.md/marketing-channels.md`, `lat.md/community-welfare.md` (no `custom`/`hire`/`ancillary` matches); `lat.md/enterprise-economics.md` (Ancillary income) claims the unreachable field effect.
- **Fix:** move the custom-hire contract into `marketing-channels.md` (offers/booking) and `community-welfare.md` (standing), and correct the field-effect claim or implement F57-07.

---

## Passing checks (no finding)

- All four tools are registered and reachable in `M/A/E`: `post_custom_offer`, `record_ancillary_income` (`finance.ts:2702-3236`), `quote_custom_job`, `accept_custom_job` (`market-channels.ts:1387-1428`).
- Caller `rateCents`/`units` to `record_ancillary_income` never reach the arithmetic and are echoed in `ignoredArgs` (`finance.ts:2856-2858`, :2989-2994).
- `record_ancillary_income` refuses custom work without completed machine-bound harvest evidence with the registered `NO_WORK_EVIDENCE` code (`finance.ts:2884-2897`; `tool-codes.ts:611`, :856).
- The record path enforces cumulative phase and season caps and persists them (`finance.ts:2995-3025`, :3192-3201), backed by `invariants-extra.ts:2789-2835`.
- Both settlement paths post balanced ledger entries and recompute `finance.cashCents` from the journal (`finance.ts:3151-3163`; `custom-job-market.ts:494-516`).
- Every result code on the record path is registered.
- The committed `custom_hire` seed-1 scenario shows wage income landing in cash (+6,000c, NAV +5,988c) - the wage/cap path is not cosmetic.
