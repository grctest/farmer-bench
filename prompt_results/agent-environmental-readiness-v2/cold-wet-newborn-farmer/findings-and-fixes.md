# Findings and fixes - cold, wet newborns

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. The bedding-dry window contradicts itself between the alert and settlement

- Evidence: `src/farmbench/engine/livestock-husbandry.ts#beddingDryFor` uses
  `BEDDING_DRY_DAYS` (7) on the absolute ordinal; the newborn alert in
  `src/farmbench/engine/observe-alerts.ts` (line ~1781) computes
  `clock.day - beddingDay <= 2` from the raw day, ignoring `yearIndex`.
- Impact: the agent can be alerted that bedding is wet while settlement treats it as dry (or vice versa), and after day 365 the alert treats any old bedding as dry. The prompt's High caveat records the contradiction.
- Fix: call `beddingDryFor(herd, clockOrdinal)` from the alert, and publish the window on the herd readout.

## Medium

### M1. Creep-zone warmth does not affect tracked piglets

- Evidence: `assessCreepZone(herd.creepZoneWarmed === true, newbornHeadFor(herd))`
  in the husbandry pass operates on aggregate newborn head; the per-animal path
  (`advanceHerdDetail`) does not read creep warmth.
- Impact: with individual detail (the default), warming the creep cannot change any tracked animal's survival.
- Fix: thread creep warmth and temperature into the detail tick and let per-animal cold exposure decide.

### M2. Brooder/creep losses are aggregate-only

- Evidence: the losses use `newbornHeadFor(herd)` rather than specific animal ids.
- Fix: attribute losses to animals with the lowest condition/weight first (the detail tick already has risk ordering).

### M3. Brooder and creep target curves are unpublished

- Evidence: `assessBrooder` target formula and the 25% creep loss are engine-internal.
- Fix: add them as advisory rows to `get_livestock_guide`.

## Low

### L1. No cold-specific mortality memo

- Evidence: losses settle as generic herd mortality.
- Fix: tag the notice/ledger memo with the cause (`cold_wet`/`brooder`/`creep`).

### L2. Bedding window is species-blind

- Evidence: one constant for all bedding-sensitive species.
- Fix: derive from the species welfare profile.

## Checked and working

- `assessColdWetNewborn` is wired into the Night pass and applied to health, output and newborn loss.
- Brooder and creep assessments run for the right species/ages and produce head loss and notices.
- `herdDiscipline` prices stale bedding and winter bedding shortfalls.
- Condition scoring and trend tracking diverge between protected and neglected pens.
