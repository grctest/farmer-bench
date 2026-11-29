# Findings and fixes — `trucking` custom hire (re-run 2026-11-28)

Source-first re-audit. Every listed gap was re-verified against current `src/`; resolved items are labelled **NOW-FIXED** and are not open findings.
Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/exploitable/compliance gap), Medium (partial mechanic/hidden state/material friction), Low (localized drift).

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only; no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report, not proof of current behavior), **runtime-probed** (none — no public-dispatcher probe was authorized), **historical** (superseded claim). Source-derived arithmetic can prove an impossibility but cannot prove a dispatcher path succeeds. No `bun test`, check chain or live provider was run.

| ID | Severity | Status |
|---|---|---|
| TR-01 | High | OPEN |
| TR-Q9 | Low | OPEN |
| TR-BELOW | Medium | OPEN |
| TR-ROUND | Low | OPEN |
| TR-PENALTY | Low | OPEN |
| TR-OBSSEED | Medium | OPEN |

---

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

## Now-fixed / resolved (not current defects)

- `C-01` — get_machinery_status now publishes row.weeks + nextAvailableWeek (machinery.ts:632-636). **source-verified.**
- `H-01` — externalLaborAllowed availability gate (hire-contractor.ts:158; registry.ts:727-729). **source-verified.**
- `C-05` — Night cash-affordability deferral/forfeiture (coop-system.ts:910-994). **source-verified.**
- `C-03 (hire path)` — per-candidate capacity context in the hire hint (hire-contractor.ts:463-471). **source-verified.**

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.
