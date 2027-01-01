# Worker-heat-safety farmer — environmental readiness audit

Audit of `prompts/environmental-prompts/58-worker-heat-safety-farmer.md` against the
current tree (`/workspace/farmer-bench`, 2026-12-29), fixed seed `"1"`.

## Verdict

**Working.** The hazard maths, PPE clamp, certification gate, incident record and
cash settlement are real and reachable through the public tool surface. The loop
now closes end-to-end for a worker: the Night injury roll increments
`state.safety.incidents`, files a `SAFETY_INCIDENT` notice and surfaces
`WORKER_INJURY`/`WORKER_COMP_CLAIM` in `get_safety_status`; the calibrated base
rate makes the roll reachable; `get_worker_exposure` reads the same regime-aware
weather as settlement; certified ergonomic mitigation is the published 0.5; chore
hours feed the Night roll; `workerStrainExposure` reports worked hours; and the
inspection cadence calls `safetyInspectionDue`. All findings F1–F9 are implemented
and verified (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)).
The pre-fix probe transcripts in `probes/` are retained as historical evidence and
were not regenerated.

- Evidence classes: `source-verified` (all symbols/anchors) and `runtime-probed`
  (four fixed-seed dispatcher probes in `probes/`).
- Outcomes observed on seed `"1"`: 0 worker injuries / 0 incidents across the whole
  year and across the hot week (days 145–151); cash delta −208,981 c; forged
  certification/PPE flags rejected.

## Evidence summary

| Stage | Result | Verdict |
|---|---|---|
| 1 Orientation | `get_safety_status` exposes certifications, coverage (`certificationCoverage`), incidents (`incidents`/`hazards`), enabling tools map, PPE, heat factor, worked-hours strain exposure and notices (incl. worker injury/comp); gap closure F6/F7 | Works |
| 2 Heat response | 32 °C threshold live; heat from the regime-aware weather source feeds both the incident and strain branches; `get_worker_exposure` now agrees with `get_safety_status` | Works |
| 3 Strain and mitigation | 6 h threshold, PPE clamp [0.2, 1], certified ×0.5 on both ergonomic and incident branches; chores included in booked hours | Works |
| 4 Assignment gate | Uncertified equipment operation refused (`REGULATORY_BLOCK`); Night injuries increment incidents and file `SAFETY_INCIDENT`; `recordSafetyIncident` books 5,000 c + unique notice | Works |
| 5 Outcome | Night injury roll is reachable (base 0.01) and closes the record; forged certification/PPE flags rejected | Works |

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

