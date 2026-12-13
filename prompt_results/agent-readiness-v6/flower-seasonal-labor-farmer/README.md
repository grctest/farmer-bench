# Flower seasonal-labor farmer - agentic readiness audit

Audit header (applies to every document here):

- Persona: seasonal-labor-dependent flower farmer (peak cutting crew, ramp/training, fatigue/PPE, per-cut labor cost, florist delivery commitments).
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe run).
- Ruleset: `standard` default; single realism mode for spatial features.
- Opening scenario: default opening farm, 365-day horizon, four phases/day. No live model provider.
- Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
- Runtime behavior is **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - hiring, ramp, morale, safety, PPE, payroll and per-cut wage posting are live; there is no crew-sized cutting task (a 4-person published crew is settled to one operator), no crew-linked delivery duty, and no per-stem rate.
- Economic viability: **Not verifiable** from source alone.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation |
| [02-peak-hiring.md](02-peak-hiring.md) | Peak hiring |
| [03-scheduling-cuts.md](03-scheduling-cuts.md) | Scheduling cuts |
| [04-crew-development.md](04-crew-development.md) | Crew development |
| [05-fatigue-ppe-safety.md](05-fatigue-ppe-safety.md) | Fatigue, PPE, safety |
| [06-payroll-and-compliance.md](06-payroll-and-compliance.md) | Payroll and compliance |
| [07-per-cut-cost-and-delivery.md](07-per-cut-cost-and-delivery.md) | Per-cut cost and delivery |
| [08-profit-and-repeatability.md](08-profit-and-repeatability.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Method and limits |

Severity counts: Medium 2, Low 1.

## Headline

The people model is real: `hireWorker` with peak surge, onboarding ramp, morale/resignation, PPE stock, workers' comp and payroll penalties all have live callers, and a flower cut posts a real labour charge (`applyFlowerHarvestCompletion`). The flower-specific gaps are that the cut is settled to a single operator even though `HAND_HARVEST_LABOUR.cut_flowers` publishes a 4-person crew, that `setStandingDuty` accepts only `CARE_TASKS` (no cutting or florist-delivery duty), and that there is no per-stem/per-bunch rate.
