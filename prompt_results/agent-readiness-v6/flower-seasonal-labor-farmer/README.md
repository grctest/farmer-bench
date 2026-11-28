# The flower seasonal-labor farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No probe or live provider (no authorization) — runtime **not runtime-probed**. Evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Labor systems are implemented generally: hire market and peak hiring, ramp/onboarding, standing duties, training/performance/morale, fatigue/rest, PPE/safety, payroll/comp and deadline alerts all have live callers, and crew skill/fatigue changes flower lot value through `workerSkillFactor`. Missing: a flower cutting task, per-cut labour charge, florist delivery commitment tied to the crew, cull outlet, flower heat rule; no runtime replay.
- **Economic viability: Not verifiable.** Per-cut cost and bunch revenue cannot be reconciled without a fixed-seed run; flower prices are provisional (committed-artifact).

## Premise correction (source-verified)

Flowers are implemented; `lat.md/flowers.md` and `lat.md/machinery-labor.md` are the design maps. Labor mechanics are generic but live.

## Severity counts — Critical 0, High 3, Medium 2, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Peak hiring | Functional (source-only) | [stage-2-peak-hiring.md](stage-2-peak-hiring.md) |
| 3 Scheduling cuts | Partially functional | [stage-3-scheduling-cuts.md](stage-3-scheduling-cuts.md) |
| 4 Crew development | Functional (source-only) | [stage-4-crew-development.md](stage-4-crew-development.md) |
| 5 Fatigue, PPE and safety | Functional (source-only) | [stage-5-fatigue-ppe-and-safety.md](stage-5-fatigue-ppe-and-safety.md) |
| 6 Payroll and compliance | Functional (source-only) | [stage-6-payroll-and-compliance.md](stage-6-payroll-and-compliance.md) |
| 7 Per-cut cost and delivery | Partially functional | [stage-7-per-cut-cost-and-delivery.md](stage-7-per-cut-cost-and-delivery.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **SL-04 (High):** no flower cutting task or per-cut labour charge.
2. **SL-06 (High):** no cull outlet for crew-cut rejects.
3. **SL-05 (Medium):** no florist delivery commitment tied to a cutting crew.

Now-fixed: **AUD-03** (`sell_direct` standing block live).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
