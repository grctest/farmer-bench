# 87 Stage 4 — Morale and retention

Gate: **Partial** (source-verified). Night quit rolls, injury/comp hooks and payable-after-resignation are live; timely-hiring retention effect is indirect (via fatigue/pay-lateness channels).

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Bands/risk | `moraleBand` morale≥70 engaged … <20 quit-risk; `resignationRisk=fatigue/100 (+0.25 if pay late)` | `crew-morale.ts:6-16` |
| Night update | worker day update: fatigue/hours/injury rolls, morale recomputed, quit roll when Night + morale≤`QUIT_MORALE_FLOOR`: prob max(`QUIT_PROBABILITY`, resignationRisk(fatigue, payrollOverdue>0)) | `labor-system.ts:1127-1184` |
| Resignation | `employed=false`, `resignedDay/YearIndex` stamped, notice "accrued wages remain payable"; wage settlement still runs for the worker that Night | ibid. 1152-1184,1221-1225 |
| Reads | `get_worker_performance` publishes band/risk; observation alerts publish ramp + crew state | `worker-performance.ts:336-360` |
| Schedule lever | `set_worker_schedule` (timeOffDays 0-60, housing provided/none, escalationContact) — housing/time-off feed Night morale/fatigue (existence + validation source-verified) | `labor.ts:964-989+` |
| Owner path | labour-absent Night still runs domain passes + owner wellbeing | `labor-system.ts:922-951` |

## Trace notes
- Retention levers that actually move the roll: fatigue (hours/schedule), pay lateness flag (payroll stage), morale inputs (injury/housing/time-off via Night). "Hire earlier/deeper" helps only insofar as it spreads hours — no direct tenure/loyalty term found. Persona claim "timely payroll changes retention" **holds** (payLate +0.25 risk, overdue-derived); "timely hiring changes retention" holds only indirectly. Recorded, Medium-Low (H-07).
- Quit notice id per worker/day; no duplicate-roll same day found in source path.
All source-verified; runtime not re-probed.
