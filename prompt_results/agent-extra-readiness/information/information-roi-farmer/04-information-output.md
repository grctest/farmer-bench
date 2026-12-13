# Stage 4 - Information output

Verdict: **works**: the paid scouting read is actionable, but a free tool produces the same decision record.

## What the stage promises

`scoutingObservation` produces a result the agent can act on rather than a
notice.

## What the code does

- `src/farmbench/engine/scouting.ts#scoutingObservation` (189-250) returns a
  bounded, noisy observation with values, precision and a focus.
- The paid tool `scout_field_visit`
  (`src/farmbench/tools/registry/info-economy.ts:586-763`) builds the record
  with sensor/subscription noise (646-656), derives a treatment verdict with
  `pestTreatmentDecision` (661-734), charges cash and hours (735-741) and
  persists both an info-network record and a field scouting observation with
  `treatment` (735-763).
- The spray gate consumes that record:
  `src/farmbench/tools/registry/field-work-resistance.ts:120-215` finds the
  latest matching scout, refuses a spray with `ENABLING_TOOL_REQUIRED`
  (`SCOUT_REQUIRED`) when none is fresh (164-205), and refuses with
  `BELOW_ACTION_THRESHOLD` when the latest read says not to treat (205-215).
  `enablingTools` lists both `scout_field` and `scout_field_visit` (96-97).
- The free `scout_field` (`src/farmbench/tools/registry/field-work.ts:698-1000`)
  charges no cash or hours, applies sensor/subscription noise (830-855), writes
  a field scouting entry with a `treatment` verdict (901-935, 960-970) and is
  not rate-limited.

## What works

- A paid scouting visit is a real information product: it can unlock or block a
  spray work order, which changes chemical spend and crop outcome.
- Noise from owned sensors/subscriptions reaches the paid read
  (`scoutingSensorMultiplier`, `scoutingSubscriptionMultiplier`).

## What is missing

- The paid visit has no exclusive decision value: the free walk satisfies the
  same gate with the same treatment field, so an ROI-maximizing agent never
  needs the paid visit (IR-01). The paid-only extras are the info-network
  history record and the persisted priced record, not a better decision.

Runtime: **not re-probed**.
