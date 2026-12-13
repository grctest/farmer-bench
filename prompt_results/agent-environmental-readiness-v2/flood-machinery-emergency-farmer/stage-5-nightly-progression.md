# Stage 5 - Nightly progression: do unmitigated incidents worsen and damage assets?

## What works (source-verified)

- `advanceIncidentsNight` runs every Night inside the labor system's Night passes
  (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`), after the events system in the
  canonical order (`src/farmbench/engine/systems.ts#createStandardSystems`).
- For an open/escalated incident past `deadlineDays`, it posts one loss per deadline window for
  the same deadline key only once (ledger once-key `incidentLossOnceKey`), sets status
  `escalated`, and records `lossCount`, `lastLossAbsoluteDay` and `lossDeadlineKeys`
  (`src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`).
- The loss scales down with containment: `lossPerDayCents * (1 - containment*0.75) *
  compoundFactor`, where containment is completed actions / total actions. A contained incident
  posts nothing more.
- A dropped marker is healed from the ledger rather than double-charged; cash is recomputed from
  the ledger after posting.

## What is broken or missing

- **Losses stop after four postings.** `MAX_UNMITIGATED_LOSSES = 4`: once `lossCount` reaches 4
  the incident is returned unchanged forever. An ignored flood stops costing cash while its alert
  stays visible, so neglect after a few weeks is free.
- **Escalation turns off physical exposure.** The events Night branch only charges
  `applyFloodAssetExposure` while a flood incident is `open`
  (`src/farmbench/engine/events.ts#createEventSystem`). Because events run before labor, the
  escalation night still exposes assets once, and every later night does not. Ignoring an
  incident therefore reduces (not increases) asset damage.
- **Severity and magnitude are ignored.** The loss uses `lossPerDayCents` directly; the
  descriptor severity and `EVENT_MAGNITUDES` never reach it, so a low-severity flood costs the
  same as a high one.
- **Deadline metadata is inert.** `deadlineTick` (event expiry) and `respondedByTick` are
  persisted but never read; the only lateness effect is the 1.5x action cost.
- The four-loss cap and the escalation gate are not published to the agent (Stage 1).

## How to fix

1. Keep charging until `contained` or a published cancellation, or reset a per-event cap; if a cap
   must bound state, publish `lossesRemaining` and escalate the multiplier after the cap.
2. Keep exposure active while the flood event is active and the incident is uncontained
   (`open` **or** `escalated`), not only `open`; do not let escalation reduce damage.
3. Multiply the loss by the event severity/magnitude (and the compound factor already read).
4. Grade `respondedByTick` against `deadlineTick` and post the grade to the response score and
   (optionally) standing.
