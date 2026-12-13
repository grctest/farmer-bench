# Stage 2 - Stop rules: does rain or wind genuinely trigger a mid-job stop?

## What works (source-verified)

- `weatherForSprayStop` reads the day's weather, derives per-field conditions with
  `fieldWeather`, and returns wind in kph (`windMs * 3.6`) and precipitation in mm
  (`src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop`).
- `sprayStopBreach` compares those observations against the ticket's `windKphMax` and `rainRisk`
  and returns `breached` plus the named reasons `wind`/`rain`
  (`src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach`).
- Under `ticketPolicy: strict` the scheduler evaluates the rule while the order is active and
  pauses it with `STOP_RULE_BREACHED`, an enabling tool `reschedule`, and a message to raise the
  cutoff or resume (`src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach`,
  `#pauseOnStopRuleBreach`).
- Without a stop rule the ticket is treated as unconstrained by the breach check, and strict
  ticket completeness can flag the missing cutoff (`scoreSprayTicketInstruction`).

## What is broken or missing

- **Regime-blind weather.** `weatherForSprayStop` calls `dailyWeather(seed, day)` directly and
  `fieldWeather` without a microclimate profile. `dailyWeather` is the neutral generator; the
  live field weather is resolved by the climate-aware `weatherForStateRead`/`weatherForField`
  (see `lat.md/weather.md`). The stop comparison can therefore disagree with the rain and wind
  the field actually experiences.
- **No mid-job stop by default.** The pause path requires `strictTicketPolicy`, which only exists
  when the agent asks for `ticketPolicy: strict`; a normal spray runs to completion and is priced
  afterward (Stage 5).
- The stop rule is evaluated at order time and completion, not continuously, so a gust between
  ticks is invisible.

## How to fix

1. Route `weatherForSprayStop` through the same regime-aware resolver used by agronomy, with the
   field's microclimate profile and year index.
2. Make stop-rule enforcement the default for any ticket with a cutoff (pause on breach), or
   clearly state that stops are opt-in.
3. Evaluate the rule at each phase tick for active orders.
