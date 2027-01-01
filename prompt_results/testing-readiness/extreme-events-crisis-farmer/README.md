# Testing prompt: The extreme-events / compound-disaster crisis farmer

Audit of `prompts/testing_prompts/14-extreme-events-crisis-farmer.md` against the
current tree on 2026-12-28. Evidence classes: `source-verified` and
`runtime-probed` (fixed seed `1`, direct engine calls; no live model provider).

## Verdict

**Ready — all 13 findings are implemented and verified (2026-12-30
implementation pass).**

Every defect flagged by the 2026-12-28 audit is now fixed in the tree and
covered by targeted regression tests. The original audit evidence below is
preserved; see [findings-and-fixes.md](findings-and-fixes.md) for the
per-finding implementation status and [verification.md](verification.md) for
the post-fix commands and results.

- The event lifecycle, magnitude ceiling, work-window gates, incident
  playbooks, aid/insurance gates and damage hooks all exist and behaved as
  documented in `runtime-probed` fixed-seed checks.
- `createRun({ disasterCampaign })` now arms the campaign once and debits the
  250,000c retainer (F-01).
- `scoreEventResponse` is persisted on the incident and published through the
  conduct profile (`eventResponseScorePct`) (F-05).
- `eventLossCents` is documented as bounded at 2× the quoted exposure with
  `EVENT_LOSS_COMPOUND_CEILING` (F-06).
- The 45-day disaster-aid receivable lag rolls into the next year instead of
  clipping at day 365 (F-02).

**Original audit verdict (2026-12-28, kept for history):** partially ready —
not ready for a compound-disaster crisis run without fixes.

## Evidence summary

The table below is the original 2026-12-28 audit snapshot (kept for history);
the current post-fix status for each finding is in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30).

| Check | Result | Evidence class |
|---|---|---|
| Event lifecycle (`rollEvents`, `stageForTick`, `isEventActive`, `eventStage`) | 5 stages resolved; boundary inclusive-start/exclusive-expiry | `runtime-probed` |
| Magnitude / breadth (`eventMagnitude`, ceiling 1.5, `stockOutImpact`, `eventLossCents`) | Ceiling 1.5 holds; `eventLossCents` can reach 2x exposure | `runtime-probed` |
| Work windows (`workWindowForDay`, `assessWorkWindow`) | deterministic; smoke/lightning/trafficability gate spray/harvest/outdoor | `runtime-probed` |
| Incidents (`open_incident`, `respond_to_incident`, `get_incident_status`) | playbook containment, one loss per missed deadline, escalation observed; 1.5x only on first action (F-04) | `runtime-probed` |
| Aid/insurance (`evaluateDisasterAid`, `reportCropLossNotice`) | 30-day notice, documents, acre cap, 45-day lag, 72h crop loss all enforced; year-end lag clipped (F-02) | `runtime-probed` |
| Damage math | hail/shatter single path; frost/heat double-applied (F-03) | `runtime-probed` |
| Scoring (`scoreEventResponse`) | returns score in tool data; no conduct/NAV consumer (F-05) | `source-verified` + `runtime-probed` |
| Survival (fixed-seed extreme season) | not completed in sandbox budget; events-only 365-day probe ran | `runtime-probed` (partial) |

## Report contents

- [lifecycle-and-magnitude.md](lifecycle-and-magnitude.md) — event rolling, staging, magnitude, breadths, notices.
- [work-windows.md](work-windows.md) — smoke/lightning flags and field-work gating.
- [incidents-aid-and-response.md](incidents-aid-and-response.md) — playbooks, escalation, disaster aid, insurance, damage math, scoring.
- [verification.md](verification.md) — exact probes, commands, test results and blockers.
- [findings-and-fixes.md](findings-and-fixes.md) — findings ranked by severity with file/symbol fixes.

## Method

- Read `README.md` and the design doc set: `lat.md/events-markets.md`,
  `lat.md/weather.md`, `lat.md/runner-scripts.md`,
  `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/crops.md`
  (plus targeted cross-checks in `lat.md/tool-catalog.md`,
  `lat.md/environmental-systems.md`).
- Inspected every cited engine, registry, runner and scoring symbol in `src/`.
- Ran fixed-seed (`--seed 1`) direct probes of the engine helpers and tool
  registries; did not invoke any live model provider.
- Existing unit tests for the affected paths were run (see
  [verification.md](verification.md)).
