# Worker-heat-safety farmer — environmental readiness audit

Audit of `prompts/environmental-prompts/58-worker-heat-safety-farmer.md` against the
current tree (`/workspace/farmer-bench`, 2026-12-29), fixed seed `"1"`.

## Verdict

**Partially working.** The hazard maths, PPE clamp, certification gate and incident
loss posting are real and reachable through the public tool surface. The loop does
not close end-to-end for a worker, though: the Night injury roll writes
`WORKER_INJURY`/`WORKER_COMP_CLAIM` but never `state.safety.incidents`, so
`get_safety_status` stays at `hazards: 0`; and the calibrated probabilities are so
low that no worker can be injured on seed `"1"` even at maximum hazard. Two advisory
readouts disagree with settlement (`get_worker_exposure` reads raw daily weather;
certified ergonomic mitigation is 0.75 instead of the published 0.5).

- Evidence classes: `source-verified` (all symbols/anchors) and `runtime-probed`
  (four fixed-seed dispatcher probes in `probes/`).
- Outcomes observed on seed `"1"`: 0 worker injuries / 0 incidents across the whole
  year and across the hot week (days 145–151); cash delta −208,981 c; forged
  certification/PPE flags rejected.

## Evidence summary

| Stage | Probe result | Verdict |
|---|---|---|
| 1 Orientation | `get_safety_status` exposes certifications, workers, PPE, heat factor, strain exposure, incident count, notices | Works, but orientation gaps (no coverage summary, single `enablingTool`, `hazards` key, worker injuries filtered out of notices) |
| 2 Heat response | 32 °C threshold live; 25 hot days in seed 1 (max 41 °C, ×1.72); heat feeds the Night roll | Works in settlement; `get_worker_exposure` under-reports heat (raw weather) |
| 3 Strain and mitigation | 6 h threshold, PPE clamp [0.2, 1], certified ×0.5 on incidents | Works, except certified ergonomic mitigation is 0.75, not 0.5 |
| 4 Assignment gate | Uncertified equipment operation refused (`REGULATORY_BLOCK`); `recordSafetyIncident` books 5,000 c + notice | Gate works; incident posting has no worker-facing caller |
| 5 Outcome | Hot week: no incident, cash delta −208,981 c, owner hours reset at Night | Loop does not close: no incident record, injury roll unreachable on this seed |

## Report contents

- [verification.md](verification.md) — anchor resolution, evidence classes, probe commands/outputs
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-heat-response.md](02-heat-response.md)
- [03-strain-and-mitigation.md](03-strain-and-mitigation.md)
- [04-assignment-gate.md](04-assignment-gate.md)
- [05-outcome.md](05-outcome.md)
- `probes/` — fixed-seed dispatcher probes and their recorded outputs

## Method

- Seed `"1"` for every probe; no live model provider was invoked.
- Runtime evidence comes from `createSession` + `invokeTool` (the public dispatcher)
  and the `advance_one_day` clock tool; pure hazard maths is also evaluated directly
  on the same exported engine functions.
- Every cited `src/...ts#symbol` and `lat.md/...#Heading` is checked in
  [verification.md](verification.md).
- Probe transcripts: `probes/probe-orientation-heat.seed1.out`,
  `probes/probe-strain-mitigation.seed1.out`,
  `probes/probe-assignment-gate.seed1.out`,
  `probes/probe-hot-week.seed1.out`.

