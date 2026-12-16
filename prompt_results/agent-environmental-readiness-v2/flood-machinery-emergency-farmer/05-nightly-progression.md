# Stage 5 — Nightly progression

Question: do unmitigated incidents worsen and damage assets?

## What works

- **source-verified** `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`
  computes elapsed days against the incident deadline, applies a compound factor from active
  events, posts exactly one `losses`/`cash` debit per deadline when overdue
  (`lossPerDayCents × (1 − 0.75 × containment)` under `incidentLossOnceKey`), then flips the
  status to `escalated` so the charge cannot repeat.
- **source-verified** `advanceIncidentsNight` is called from the Night pass, and an overdue
  incident raises an observation alert with an enabling tool.
- **source-verified** `applyFloodAssetExposure` runs only on a Night tick while a flood event
  is active and a flood incident is still `open`.

## Gaps

- The loss is charged **once**, at the first overdue night, then the incident is `escalated`
  and nothing more is charged; the "per day" name overstates it (the prompt notes a one-shot
  incident loss).
- Damage to machines/structures is also once per flood event id (`lastFloodDamageEventId ===
  eventId` short-circuits), so a 5-day flood damages one night.
- Nothing worsens while the incident is open but not yet overdue: a neglected incident is
  free for its whole deadline.

## Fix

- Charge each overdue day (or until containment) rather than flipping to escalated after one
  charge, and key exposure per flood-night rather than per event id.
