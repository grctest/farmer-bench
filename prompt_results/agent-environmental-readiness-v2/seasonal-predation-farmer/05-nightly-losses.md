# Stage 5 - Nightly losses

Predation plus disease mortality settlement by calendar day.

## What works

- `advancePredationNight` (`predation.ts:892-1015`) runs each Night inside the
  labor system: it decays bedding, creeps pests, draws `predationRisk`, and on a
  hit records a kill/injury/stress event, appends a `death` movement record,
  reduces head, drops health on injury, and posts a `PREDATION_EVENT` notice.
- Kill/injury/stress all cap at one head per event and the event list is
  persisted, so the loss is inspectable.
- Disease mortality settles separately through the herd tick
  (`settleMortality`, disease/thermal/overstock terms), and a fox raid is
  written down in the livestock system (`livestock.ts:554-570`).
- The predation pass runs after the livestock tick in the same Night
  (`systems.ts:194` vs `204`, `labor-system.ts:552`).

## What is broken or missing

1. **A predation kill removes head but not book value or a write-off.** The
   kill branch sets `head: remaining` (`predation.ts:968-990`) but never
   touches `valueCents` and posts no ledger entry. The livestock tick ran
   earlier, so its `headLost` never sees the kill; `livestockNavValueCents`
   keeps the dead animal's value in the herd asset. A later sale removes all
   remaining value as sale book value, turning the kill into sales margin
   instead of a loss. Severity: High.
2. **The retained-event cap permanently disables Night predation.**
   `MAX_PREDATION_EVENTS` = 24 (`predation.ts:118`) and events are never
   pruned or reset per year (`predation.ts:922-924`). Once a long-lived herd
   records 24 events, the Night pass skips it forever while the risk view keeps
   advertising live risk.
3. **Attributed realized loss is dead reconciliation.** `recordedKillHead`
   counts events stamped with today's day (`livestock-tick.ts:846-858`), but
   today's predation events are written later by the labor Night pass, so the
   count is always zero; `predationLossCents` only covers the fox raid
   (`livestock-tick.ts:856-858`). The persisted fields (`1754-1756`) have no
   reader, and non-Night ticks overwrite them with 0.
4. **The event draw omits the year.** `bernoulli(..., clock.day, ...)`
   (`predation.ts:926-934`) reuses the same draw for the same day-of-year in
   every year, while the risk probability itself is year-keyed.

## Fixes

- In the kill branch, remove head and value together
  (`removeHeadAndValue`) and post `livestockWriteOffEntries` through
  `postLedgerEntry`, or persist a pending write-off the next livestock tick
  settles. Do not touch the injury branch.
- Keep a rolling event window (`events.slice(-MAX_PREDATION_EVENTS)`) or prune
  events older than the current year before the cap check.
- Move loss attribution into `advancePredationNight`, and publish
  `predationLossCents`/`realizedLossCents` in the observation and status.
- Include `yearIndex` in the event draw coordinate.
