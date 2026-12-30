# Findings and fixes

Severity-ranked. Every finding cites a file/symbol live-caller chain and/or a
`seed: '1'` dispatcher probe step from
`probes/probe-custom-hire-loop.seed1.out`.

## High

### F57-01 — One completed harvest work order can be settled once per phase on the same day

- **Evidence (runtime-probed):** `RECORD_WITH_EVIDENCE_AND_FAKE_PRICE` recorded
  9000 in the afternoon from `WO-PROBE-HARVEST:combine_class7`;
  `RECORD_SAME_EVIDENCE_EVENING` recorded a further 4500 in the evening from
  the *same* evidence with no once key; `RECORD_NEXT_DAY_REPLAY` then returned
  `ALREADY_SETTLED`.
- **Source:** `src/farmbench/tools/registry/finance.ts:3127-3150` stores
  `settlementMarker = absoluteRunDay + 1` (day granularity) and only sets
  `postingOnceKey` when `priorCompletionMarker === 0`, so the same-day repeat
  bypasses `hasLedgerOnceKey`. The `custom_work_settled:<order>:<machine>` key
  is only consulted across days.
- **Impact:** a single harvest order is worth up to 19 500 cents/day instead of
  one settlement, weakening the "each job is paid once" guarantee.
- **Fix:** in `record_ancillary_income` (`tools/registry/finance.ts`), gate on
  `isCustomWorkSettled(state, customEvidenceId)` alone — refuse repeats with
  `ALREADY_SETTLED` regardless of day/phase — and always pass
  `postingOnceKey = customWorkCompletionKey(customEvidenceId)`. Remove the
  day-rollover allow-branch (`priorCompletionMarker === 0 ? ... : undefined`).

### F57-02 — `customWorkMarginCents` has no live caller and margin is caller-supplied

- **Evidence (source-verified):** `src/farmbench/engine/ancillary-income.ts:128`
  is referenced only by the public barrels
  (`src/farmbench/public/engine.ts:495`, `engine-misc.ts:10`) and tests
  (`tests/unit/engine/waste-ancillary-income.test.ts`,
  `tests/unit/helper-readout-wiring.test.ts`). `customWorkCostCents` (line 113)
  is likewise callerless. `lat.md/enterprise-economics.md` (Ancillary income)
  names `customWorkMarginCents` as a live pricing helper.
- **Live path:** `finance.ts:3196-3224` computes
  `marginCents = recordedCents - costCents` where all four cost legs
  (`fuelCents`, `laborCents`, `wearCents`, `travelCents`) come from the caller
  and default to 0. Probe `RECORD_WITH_EVIDENCE_AND_FAKE_PRICE` shows caller
  costs 1000/500 debited and 7500 cash margin; the evening call passed no costs
  and took the full 4500.
- **Fix:** either call `customWorkMarginCents` from the settlement with a
  state-derived cost basis, or delete it from the barrels and correct
  `lat.md/enterprise-economics.md`. In `tools/registry/finance.ts` replace the
  caller cost inputs with state-derived fuel/labour/wear/travel (or a published
  fixed cost per unit) and reject non-zero caller cost args.

### F57-03 — Design docs do not cover custom hire where the tools live

- **Evidence (source-verified):** `lat.md/marketing-channels.md` (the prompt's
  named doc for "how custom-hire offers are listed and booked") contains no
  mention of custom hire, `post_custom_offer`, `accept_custom_job`,
  `quote_custom_job` or `record_ancillary_income`; the authority is
  `lat.md/enterprise-economics.md#Ancillary income`.
  `lat.md/community-welfare.md` has no custom-work standing section despite
  `postCustomWorkStanding` / `applyCustomWorkStandingHit` moving neighbour
  standing.
- **Fix:** add a "Custom hire" section to `lat.md/marketing-channels.md` that
  links `enterprise-economics.md#Ancillary income`, lists the three tools
  (`post_custom_offer`, `quote_custom_job`, `accept_custom_job`,
  `record_ancillary_income`) and the phase/season caps; add the standing delta
  table to `lat.md/community-welfare.md`.

## Medium

### F57-04 — Observation omits neighbour offers, phase caps, licence and deadlines

- **Evidence (runtime-probed):** `ORIENTATION_BEFORE_OFFER` has no `customHire`
  key; `ORIENTATION_AFTER_OFFER` shows only the posted rows and
  `capCents: null`. `QUOTE_CUSTOM_JOB_LIST` shows the three neighbour offers
  that never reach the observation.
- **Source:** `src/farmbench/engine/observe-views.ts:2739-2764` builds the slice
  from `publishedCustomWorkOffers` only and reads `capCents` from
  `extendedSystems.ancillary` (undefined before the first settlement).
- **Fix:** merge `publishedCustomJobOffers(state)` into the slice; add
  `remainingPhaseCapCents`, `phase`, `seasonRemainingCents` (default
  `SEASON_ANCILLARY_CAP_CENTS`), `licenceHeld`, and per-offer deadline/hours/
  fieldId. Also add a `customHire` entry to `visibleProfitOpportunities` if the
  lens should surface in `get_observation`'s opportunity list.

### F57-05 — Same `offerId` re-posted with different terms silently overrides the offer

- **Evidence (runtime-probed):** `POST_OFFER_SAME_ID_DIFFERENT_TERMS` returned
  `OK` and created a second `custom_offer:probe-offer:6000:3:0` row alongside
  `5000:3:0`; the later `RECORD_LATE_JOB` priced liability at 9900 (6000×3)
  rather than 8250 (5000×3).
- **Source:** `tools/registry/finance.ts:2897-2905` keys `ALREADY_SETTLED` on
  the full key string; `:2952-2982` loops every matching row without `break`
  and keeps the last.
- **Fix:** key the uniqueness check on `offerId` alone; in
  `record_ancillary_income`, match `offerId` and stop at the first row.

### F57-06 — No positive standing for on-time custom work settled through `record_ancillary_income`

- **Evidence (source-verified + runtime-probed):** `finance.ts:3232-3240`
  applies `applyCustomWorkStandingHit` only when `standingHit > 0`, so a clean
  on-time job leaves reputation and neighbour standing untouched; the
  `accept_custom_job` path credits both (`custom-job-market.ts:178-204`; probe
  contractor 35→36, `neighbour-orchard` 50→51).
- **Fix:** when `completed && daysLate === 0`, call `recordCustomWorkSale` and
  `postCustomWorkStanding(..., +1, ...)` from `record_ancillary_income` behind
  the same completion key so the credit is once-only.

### F57-07 — `accept_custom_job` clips late/failure liability to recorded revenue

- **Evidence (source-verified):** `custom-job-market.ts:710-716` computes
  `liabilityCents = Math.min(revenueCents, claim)`; `record_ancillary_income`
  instead posts the full claim through `postCustomWorkLateLiability`
  (`finance.ts:3217-3221, 3416-3421`). A job whose phase cap already consumed
  its revenue can carry a 25% failure charge for free.
- **Fix:** route `accept_custom_job`'s claim through `postCustomWorkLateLiability`
  (cash first, then `accounts_payable`) and never clip it to `revenueCents`.

### F57-08 — `ancillaryDominanceGuard` is reporting-only and missing from `accept_custom_job`

- **Evidence (source-verified):** `finance.ts:3171-3188` computes
  `dominanceBlocked` but the handler does not branch on it; the effective block
  is the `Math.min(...remainingCap, remainingSeasonCap)` clamp. Probe shows the
  three `ANCILLARY_DOMINANCE` notices fired (`CAP_DOMINANCE_ATTEMPT`) but the
  settlement was still governed solely by the cap. `accept_custom_job` never
  calls the guard.
- **Fix:** branch on `dominanceBlocked` (e.g. return code `ANCILLARY_DOMINANCE`
  with zero posting) or relabel it in `data` as advisory; call the guard from
  `accept_custom_job` so both paths agree.

## Low

### F57-09 — Posted custom offers have no rate or unit bound

`post_custom_offer` accepts any positive `rateCents`/`units` up to 8/year
(`finance.ts:2872-2896`); unlike neighbour offers (`4000–5500` c) and the
contractor market ceiling. **Fix:** clamp to the published custom-work band and
echo `clamped: true`.

### F57-10 — Posted offers have no persisted deadline; lateness is caller-supplied

`publishedCustomJobOffers` gives posted offers `deadlineDay =
publishedDeadlineDay(clock.day)` (always the current week's end,
`custom-job-market.ts:364-366, 445`) and `record_ancillary_income` takes
`daysLate` from the caller (`finance.ts:3085-3088`). A posted offer can never be
late on its own. **Fix:** persist `postedDay`/`deadlineDay` with the offer row
and derive lateness from the persisted deadline (as neighbour offers already
do).

### F57-11 — Published `night` phase cap is unreachable

`PHASE_CAP_CENTS.night = 3000` (`ancillary-income.ts:17`) cannot settle because
`record_ancillary_income` and `accept_custom_job` are `M/A/E`-gated and map
`night → evening` (`finance.ts:3176`, `custom-job-market.ts:687`). **Fix:**
either allow a night settlement or drop the unused entry from the published
table/observation.

### F57-12 — No preflight for late-liability exposure

`quote_custom_job` (`custom-job-market.ts:458-490`) returns rate, units, hours
and buyer standing, but not the deadline's liability or the cap headroom.
**Fix:** include `lateLiabilityCents` at the offer deadline and
`remainingPhaseCapCents`/`remainingSeasonCents` in the quote payload.
