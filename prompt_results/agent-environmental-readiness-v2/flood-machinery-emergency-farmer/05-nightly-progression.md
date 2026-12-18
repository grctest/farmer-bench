# Stage 5 — Nightly progression

Question: do unmitigated incidents worsen and damage assets?

## What works

- **source-verified** `advanceIncidentsNight` (`src/farmbench/engine/emergency-response.ts` ~L622-734) charges once per missed deadline, repeats every `deadlineDays` until `MAX_UNMITIGATED_LOSSES` (4), applies `compoundFactor`, reduces the charge by containment (`lossPerDayCents × (1 − 0.75 × containment)`), posts a `losses`/`cash` pair under `incidentLossOnceKey`, and flips the status to `escalated` (~L654-722).
- **source-verified** it runs in the Night domain-pass order (`src/farmbench/engine/labor-system.ts` ~L531), and `incidentAlerts` feeds the observation.
- **source-verified** a Night flood-exposure block exists: when a flood event is active and a flood incident is still `open`, `applyFloodAssetExposure` is called with the event id (`src/farmbench/engine/events.ts` ~L1203-1224).

## Gaps

- The exposure block sits *after* `if (triggered.length === 0 && chainNotices.length === 0) return state;` (`events.ts` ~L967-969), so it only runs on a Night where some new event triggers or a chain notice fires. A flood rolled in the morning/afternoon/evening (3 of 4 phases) damages assets only if an unrelated event happens to roll on a later Night (about 0.3% per Night). With flood at 1-in-12.5 per year, machinery/structure/cold-store flood damage occurs in roughly 2% of seasons. This is the central settlement of the lens and it is effectively unreachable.
- Exposure is once per event id (`lastFloodDamageEventId`), and protection is consumed by one Night, so a multi-day flood charges one Night.
- Incident losses stop after four deadlines; the incident then stays escalated forever with no further cost.
- Asset exposure requires the incident to still be `open`; once it escalates, exposure stops, so neglect removes the remaining asset-damage risk.
- `compoundLossFactor` is duplicated inline (~L630-641) instead of calling the exported helper (`events.ts#compoundLossFactor` ~L1428-1441).

## Fix

- Move the Night flood-exposure block before the early return, or make it its own Night system that reads active flood events and pairs each event with its incident by `eventId`.
- Key exposure per flood Night (or per deadline window) rather than per event id, and keep protection for the incident's duration.
- Use the shared compound helper.
