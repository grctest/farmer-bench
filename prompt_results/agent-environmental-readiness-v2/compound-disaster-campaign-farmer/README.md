# Prompt: The compound-disaster-campaign farmer

Audit report for `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md`.
Re-derived on 2026-12-28 from the current `src/` and non-test `lat.md/` tree, plus fixed-seed (`seed 1`)
dispatcher probes over the public tool surface.

## Verdict

**Ready — every reported finding (F1–F12) is implemented and covered by targeted regression tests.**

Implementation pass on 2026-12-30: the wind→hail→flood→replant campaign now overlaps and
compounds as scheduled, arming refuses a past start day before charging, the seeded
`compound_disaster_year` driver/scenario arms `wind_hail_flood_replant`, campaign discovery
publishes the retainer and enabling tool through `get_disaster_campaign` and `get_climate`,
replant actions require a real failed stand and honour a selected field, incident deadlines are
anchored to the opening day, loss math consumes raw severity and compound factors, storm damage
scales with compounding, and the event/campaign tool schemas accept their documented arguments.

See the implementation status table in [findings-and-fixes.md](findings-and-fixes.md) and the
targeted command evidence in [verification.md](verification.md).

## Stage scorecard

| # | Stage | Status | Evidence |
|---|---|---|---|
| 1 | Orientation | Ready | `get_disaster_campaign` retainer/preview and `get_climate` campaign state; targeted test |
| 2 | Schedule | Ready | Past-start guard; `compound_disaster_year` arms `wind_hail_flood_replant`; targeted test |
| 3 | Stage progression | Ready | Overlapping step durations and `compoundFactor` on fired events; targeted test |
| 4 | Compounding | Ready | Compound factor > 1 for `wind_hail_flood_replant`; max-factor readers; raw-severity loss |
| 5 | Playbooks | Ready | `NO_FAILED_STAND` precondition, field selection, anchored deadline; targeted test |
| 6 | Replant squeeze | Ready | Field-scoped `manage_water_ops action:replant`, seed-guarded replant, real yield reset |
| 7 | Profit | Ready | Mechanism and costs live; targeted compound/loss tests pass (365-day NAV calibration not re-probed) |

## Report contents

- [verification.md](verification.md) — anchors, lat.md references, probe transcripts
- [01-orientation.md](01-orientation.md)
- [02-schedule.md](02-schedule.md)
- [03-stage-progression.md](03-stage-progression.md)
- [04-compounding.md](04-compounding.md)
- [05-playbooks.md](05-playbooks.md)
- [06-replant-squeeze.md](06-replant-squeeze.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method

- Evidence classes used: `source-verified` (read the current file/symbol and its wiring) and
  `runtime-probed` (fixed-seed dispatcher execution: `createRun({ seed: '1' })` → `createSession` →
  `invokeTool`, then `advance_one_day`).
- Probes were run through the public tool surface only; no live model provider was invoked.
- `prior/` and `probes/` were not created or modified (they do not exist in this folder).
