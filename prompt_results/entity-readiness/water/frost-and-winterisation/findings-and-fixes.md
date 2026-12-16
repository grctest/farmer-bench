# Findings and fixes — frost protection, winterisation and burst pipe

Re-derived from commit `04d291f4c`.

## FW-01 — Medium [source-verified] — winterisation alert fires on dryland fields

- Where: `src/farmbench/engine/observe-alerts.ts:1262-1280` calls `winterisationStatus` for every field without checking `hasIrrigationSystem(...)`.
- Why: after day 280 every dryland field raises a high-severity "not winterised" alert naming `winterise_irrigation`, which cannot apply to it; agents waste rounds and real overdue fields are diluted.
- Fix: gate the alert on `hasIrrigationSystem(field)` (water-rights.ts:1134), and add a regression with one irrigated and one dryland field.
- Positive regression: only the irrigated field alerts.
- Negative regression: an overdue irrigated field still alerts after day 280.

## FW-05 — Medium [source-verified] — harvest frost gate has no caller

- Where: `src/farmbench/engine/water-operations.ts:777` (`frostHarvestGateForField`; grep shows no other reference outside tests).
- Why: harvest-time frost risk is computed but never gates a harvest.
- Fix: call it from the harvest work-order path (or delete it).
- Positive regression: a frost forecast blocks/penalises harvest with a specific code.
- Negative regression: a warm forecast leaves harvest unchanged.

## FW-06 — Medium [source-verified] — no proactive burst alert

- Where: `observe-alerts.ts` emits no alert for an active burst; only the rejection sentence at `:3314` and enabling tool at `:3335` exist.
- Why: the agent must try to irrigate (or read status) to discover the burst, while the repair window is only 21 days.
- Fix: add a high-severity burst alert with `repair_burst_pipe` and the remaining window.
- Positive regression: an active burst produces the alert once per field/day.
- Negative regression: a repaired field stops alerting.

## Low notes

- WF-01: an `acres` argument on some water tools is a no-op because the right uses `field.acres`; schema drift only.
- Shared WATER-A (free default well), WATER-B (usage reset), WATER-C (surface drought cutoff not applied), WATER-D (expiry not observable) are documented in the domestic-well and water-right-acquisition audits.

## Resolved / not re-reported

- WF-08: frost hardiness is published by `FROST_CROP_HARDINESS_C`/`FROST_TENDER_CROPS` and the planting gate is live.
- RESOLVED-2/4: `frostGuardActiveOn` is live and `applyWinteriseCompletion` is wired.

## Economics

Not verifiable: no authorized fixed-seed run.
