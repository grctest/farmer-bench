# Findings and fixes — weather spray-stop breaches

Verdict **READY-WITH-GAPS**: stop rules are compared against seeded weather and breaches are priced, but the stop is not enforced by default and rainfast is one-sided.

## F1 [Medium] Automatic stop-rule pause is opt-in

- **Where:** `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` requires
  `order.strictTicketPolicy === true`; stamped by
  `src/farmbench/tools/registry-work-orders.ts#withStrictTicketPolicy`.
- **Why:** with the default policy the pass runs to completion and is only priced afterwards; the "stop" is retrospective.
- **Fix:** default spray orders with a stop rule to strict, or pause at the next phase boundary regardless.
- **Evidence:** source-verified.

## F2 [Medium] No post-spray rainfast / wash-off

- **Where:** `src/farmbench/engine/application-constraints.ts#rainfastMet` only gates before application (lines 538, 1493).
- **Why:** rain after spraying does not reduce efficacy, so the rainfast term is only half-live (prompt notes it).
- **Fix:** persist the application clock and apply a wash-off haircut or rework alert when rain falls inside `rainfastHours`.
- **Evidence:** source-verified.

## F3 [Medium] Flat breach penalty

- **Where:** `SPRAY_STOP_COST_HOURS` and `SPRAY_STOP_HOURLY_COST_CENTS` applied in
  `src/farmbench/engine/crop-operations.ts:1226`.
- **Why:** the cost does not scale with breach magnitude or acres, so continuing may be cheaper than stopping.
- **Fix:** scale rework hours by magnitude and worked acres, capped at the published cap.
- **Evidence:** source-verified.

## F4 [Medium] No paired stop-vs-continue lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add the pair with a forced weather day and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F5 [Low] Stop decision ignores drift deposition

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach` vs
  `src/farmbench/engine/weather.ts#driftDepositionFactor`.
- **Fix:** include a deposition-at-neighbour criterion in the breach test.
- **Evidence:** source-verified.

## F6 [Low] Stop weather is daily, not per-pass

- **Where:** `weatherForSprayStop` uses the day's `dailyWeather`.
- **Fix:** resolve at the pass phase/round.
- **Evidence:** source-verified.

## Verified working

- **source-verified** stop cutoffs are compared against seeded field weather with named reasons.
- **source-verified** a breach records a violation, routes drift complaints and posts rebook hours.
- **source-verified** the drift term scales complaint probability by ticket precision.
- **source-verified** the strict ticket policy really pauses orders at dispatch/activation.
- **source-verified** `rainfastMet` blocks a booking inside the rainfast window.
