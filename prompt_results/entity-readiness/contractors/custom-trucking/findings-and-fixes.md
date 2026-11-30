# Findings and fixes — `trucking` custom hire (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Service exposed once, capacity-gated; test-weight authority published for received payloads. Economic result: No profitability claim; the per-load distance charge can double-charge with two trucks.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`.

## Open findings

## TR-01 — High: immediate trucking hire moves grain and bypasses CDL/axle and receiving gates

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** hire-contractor.ts:711-755 accepts lotId+bushels; :1082-1113 calls applyHaulWorkOrder (crop-haul.ts:139-227) which debits the lot and posts a handling fee. haulLoadGate (GVW/axle/payload, crop-haul.ts:59-127) is not called by the hire handler; the tool description (:160) explicitly advertises grain movement. Booked hires remain recorded-only (coop-system.ts:1141-1146,1190).

**Impact.** Paying 900-2250c/acre can move grain and waive the spring axle limit, GVW/payload cap, CDL distance rule and receiving-slot capacity that bind the real delivery path. The recorded-only contract and the 'CDL/axle remain with the operator' requirement are both broken on the immediate path.

**Fix (exact file/symbol).** Make every trucking hire recorded-only (remove the immediate applyHaulWorkOrder branch and require the real delivery path), or route the immediate branch through haulLoadGate and the receiving-slot authority and stop describing it as recorded-only.

- **Positive regression:** Every hire posts cost and crew-days only; grain moves solely through the CDL/axle-checked delivery path.
- **Negative regression:** An immediate hire with a lot cannot move inventory without passing haulLoadGate and receiving-slot checks; a cancelled hire leaves no phantom receivable.

---

## TR-Q9 — Low: published quote surface is nine weeks, not the documented eight

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** machinery.ts#contractorMarketView is called with weekCount 9 (machinery.ts:630,1899-1900); the get_machinery_status description says 'next nine weeks' (:614); booking horizon is currentWeek+8 (hire-contractor.ts:454). The prompt and compact observation (observe-views.ts:3052,3083,3114) specify eight.

**Impact.** A provider reading the status/market tools sees nine weeks while the published contract and observation publish eight; the ninth week is real and bookable but under-documented.

**Fix (exact file/symbol).** Make weekCount and the booking horizon consistent with the published contract, or correct docs to nine weeks.

- **Positive regression:** Both read tools and the observation publish the same documented count.
- **Negative regression:** A start day beyond the published horizon still returns CONTRACTOR_UNAVAILABLE with horizonEndWeek.

---

## TR-BELOW — Medium: below-quote offered rate is rejected only on future bookings

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** hire-contractor.ts:528-543 enforces integer offeredRate >= quotedRatePerAcre in the bookOnly branch; the immediate branch at :682-687 merely echoes a discarded lower offer and prices from the state quote.

**Impact.** Economics are safe (no cash mint; quote is authoritative) but the validation asymmetry is material agent friction and contradicts the guard expectations for both paths.

**Fix (exact file/symbol).** Apply the same integer/>=quote validation to offeredImmediateRate before the immediate booking is priced, while still ignoring above-quote offers.

- **Positive regression:** A hire at or above the quote succeeds on both the booked and immediate paths.
- **Negative regression:** A below-quote offer on either path returns VALIDATION_ERROR with unchanged state, cash and crew-days.

---

## TR-ROUND — Low: per-acre quote rounds to whole cents, not the documented ceil(rateCents/10)

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** commercial-helpers.ts#contractorRate:16-29 uses Math.round; contractorWeekQuote and the floor check both consume that helper (contractor-capacity.ts:309-342; hire-contractor.ts:522-543).

**Impact.** Quote and floor check share one authority but differ from the published dime-rounding contract by up to 5c/acre.

**Fix (exact file/symbol).** Implement the advertised dime rounding once in contractorRate (or correct the documentation); keep quote and floor on that single helper.

- **Positive regression:** Quote and floor check agree on a single published rounding rule.
- **Negative regression:** An offer one cent below the published quote is rejected.

---

## TR-PENALTY — Low: ContractorBooking.cancellationPenaltyCents is per crew-day and has no live reader

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** contractor-capacity.ts:277,393 computes cancellationPenaltyCents(rateCents, crewDays); live handlers use cancellationPenaltyFromCostCents(lockedCost) (hire-contractor.ts:647; coop-system.ts:490; observe-alerts.ts:1630-1691).

**Impact.** The field can disagree with the authoritative 25%-of-locked-cost forfeiture if a future caller starts reading it; today it is inert.

**Fix (exact file/symbol).** Drop the field from ContractorBooking or recompute it from rateCents * acres to match cancellationPenaltyFromCostCents.

- **Positive regression:** Every penalty path reads one value derived from locked cost.
- **Negative regression:** A high caller offer cannot change the forfeiture on any path.

---

## TR-OBSSEED — Medium: compact-observation booking capacity uses hardcoded seed 'farmbench'

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** observe-views.ts:2942-2952 calls contractorWeekQuote('farmbench', ...) for remainingCapacityPct while the neighbouring quotedRatePerAcre uses options.seed ?? 'farmbench' (:2966-2973); tool surfaces use the run seed (machinery.ts:616,630).

**Impact.** For any non-farmbench seed the observation's remainingCapacityPct/bookingsRemainingCapacityPct can disagree with get_contractor_market and the quote actually booked against, so a recovery decision is made on wrong numbers.

**Fix (exact file/symbol).** Pass options.seed (falling back to farmbench) into the contractorWeekQuote call at observe-views.ts:2947, identical to the neighbouring quote at :2970.

- **Positive regression:** Observation and get_contractor_market report identical remaining capacity for the same service/week/seed.
- **Negative regression:** With a non-default seed the old hardcoded value is absent from every observation field.

---


### TR-DIST — Medium — Full one-way distance charged per load; two trucks double-charge
- **Where / finding:** `hire-contractor.ts` trucking distance charge is applied per load without a per-booking cap. **source-verified.**
- **Fix (exact symbols):** Cap the distance charge once per booking in `hire-contractor.ts` using a per-booking distance field.
- **Positive regression:** A two-truck booking charges one distance basis.
- **Negative regression:** A second truck on the same booking adds no second distance charge.

## Resolved since the prior audit

- `C-01` — get_machinery_status now publishes row.weeks + nextAvailableWeek (machinery.ts:632-636). **source-verified.**
- `H-01` — externalLaborAllowed availability gate (hire-contractor.ts:158; registry.ts:727-729). **source-verified.**
- `C-05` — Night cash-affordability deferral/forfeiture (coop-system.ts:910-994). **source-verified.**
- `C-03 (hire path)` — per-candidate capacity context in the hire hint (hire-contractor.ts:463-471). **source-verified.**

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.

- **Resolved:** C-01 — `get_machinery_status` publishes `row.weeks` and `nextAvailableWeek`. Evidence: **source-verified**.
- **Resolved:** H-01 and C-05 — `externalLaborAllowed` gate and Night cash-affordability deferral live. Evidence: **source-verified**.
- **Resolved:** C-03 — hire hint uses per-candidate capacity context. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: dist-fuel (full one-way distance per load) remains Medium; no High finding is open. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
