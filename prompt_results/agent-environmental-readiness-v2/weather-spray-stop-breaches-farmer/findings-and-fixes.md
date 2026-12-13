# Findings and fixes - weather spray stop breaches (fresh audit)

Source-first audit of current `src/`. Every finding is **source-verified**; runtime behavior was
**not re-probed** in this batch.

Severity counts: **Critical 0, High 0, Medium 4, Low 2.**

---

## WSS-01 - Stop weather bypasses the climate-aware resolver

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop`
  (`dailyWeather(seed, day)` + `fieldWeather` without profile or year index).
- Why: `dailyWeather` is the neutral generator; the live field weather used by agronomy is the
  regime-aware `weatherForField`/`weatherForStateRead` (see `lat.md/weather.md`). The stop check,
  the preview tool and the breach pricing can therefore see different rain/wind than the field
  actually had.
- Exact fix: resolve the stop weather through the same climate-aware field resolver (seed,
  climate, year index, day, field profile).
- Positive regression: a wet-regime year reports the same precipitation to the stop check as to
  agronomy settlement.
- Negative regression: a neutral-regime year's stop days are unchanged for a fixed seed.

## WSS-02 - No post-spray rainfast washoff or rework

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/application-constraints.ts#rainfastMet` (only called from
  `checkApplicationLabel`), `#checkApplicationLabel`.
- Why: rainfast is checked only before application; rain after the spray never revokes efficacy,
  forces rework or triggers a re-spray. The stage "post-spray rain revokes efficacy" is not
  implemented.
- Exact fix: persist application time and label rainfast hours, check rain since application at
  Night, and debit efficacy plus price a rework order when the window was missed.
- Positive regression: a spray followed by rain inside the window loses efficacy and posts a rework.
- Negative regression: a spray with no rain inside the window keeps full efficacy.

## WSS-03 - A mid-job stop only exists under the opt-in strict ticket policy

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (requires
  `strictTicketPolicy === true`), `#pauseOnStopRuleBreach`;
  `src/farmbench/tools/registry-work-orders.ts#withStrictTicketPolicy`.
- Why: `strictTicketPolicy` is set only when the agent chooses `ticketPolicy: 'strict'`. Under the
  default policy nothing pauses the job, so the persona "halts jobs before a breach" depends on an
  agent opting in; otherwise a breach is priced only after completion. There is also no automatic
  resume when weather clears.
- Exact fix: enforce stop rules for every ticket that declares one, and add auto-resume (or an
  enabling hint) on the pause.
- Positive regression: any ticket with a cutoff pauses when exceeded, whichever policy was used.
- Negative regression: an advisory ticket with no cutoff behaves as today.

## WSS-04 - A ticket without a stop rule can never breach

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach` (`rule === undefined`
  returns not breached); `#priceSprayStopBreach`.
- Why: omitting the cutoff avoids the stop-cost debit and the breach-triggered complaint route entirely; strict completeness (which would flag the missing stop rule) is opt-in.
- Exact fix: require a stop rule for crop-protection sprays (or derive a conservative default from the product label) so omitting it is refused, not rewarded.
- Positive regression: a spray without a cutoff is refused or gets a label-derived rule.
- Negative regression: a ticket with an explicit rule prices exactly as today.

## WSS-05 - The breach penalty is flat and the notice names no resolution

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/crop-operations.ts` (rebook debit
  `stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS`); `SPRAY_STOP_COST_HOURS` in
  `spray-ticket-terms.ts`; `SPRAY_STOP_BREACH` notice.
- Why: the cost is 3,000c regardless of how far or how long the cutoff was exceeded, it is charged as a "rebook" even though the job completed, and the notice names no enabling tool.
- Exact fix: scale with exceedance magnitude/duration, and name the resolution (reschedule/resume) in the notice.
- Positive regression: a larger breach costs more and the notice tells the agent what to do.
- Negative regression: a clean ticket posts nothing.

## WSS-06 - Drift magnitude and deposition are separate numbers

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (complaint
  `magnitude` from `sprayComplaintMagnitude`), `src/farmbench/engine/weather.ts#driftDepositionFactor`.
- Why: the priced complaint is not derived from the physical deposition factor, so the settlement and the physics can disagree; there is also no pre-spray per-neighbour exposure preview.
- Exact fix: derive the complaint magnitude from the deposition factor and publish a pre-spray preview.
- Positive regression: the complaint price tracks the modelled exposure.
- Negative regression: neighbours not downwind still receive no complaint.
