# Flower seasonal-labor farmer audit

Persona: a seasonal-labor-dependent flower farmer whose edge is hiring, ramping and developing a peak cutting crew, managing fatigue and PPE, charging each cut to labour, and meeting florist delivery commitments.

## Fixed evidence setup

| Item | Value |
|---|---|
| Seed | 42 |
| Ruleset | `realism_v1` (current single ruleset) |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

Evidence classes: **source-verified** (file:line), **committed-artifact**, **historical**. No `runtime-probed` claim is made.

## Overall verdict

**Partially functional.**

The general labour machine is live: hiring, skill-scaled work, performance/morale, PPE hazard, payroll and compliance all have engine owners and Night callers. A flower cut now posts a real `Flower cut labour` ledger line scaled by the bound-hand hours factor. What is missing for this persona is the binding: there is no flower cutting task, and standing duties accept only husbandry care tasks, so no crew is scheduled against a cut or a florist delivery window.

## Technical vs economic result

- Technical support: **Partially functional**.
- Economic viability: **Not established** (no run executed).

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Peak hiring | [stage-2-peak-hiring.md](stage-2-peak-hiring.md) | Functional |
| 3 Scheduling cuts | [stage-3-scheduling-cuts.md](stage-3-scheduling-cuts.md) | Partially functional |
| 4 Crew development | [stage-4-crew-development.md](stage-4-crew-development.md) | Functional |
| 5 Fatigue, PPE, safety | [stage-5-fatigue-ppe-safety.md](stage-5-fatigue-ppe-safety.md) | Functional |
| 6 Payroll and compliance | [stage-6-payroll-compliance.md](stage-6-payroll-compliance.md) | Functional |
| 7 Per-cut cost and delivery | [stage-7-per-cut-cost-delivery.md](stage-7-per-cut-cost-delivery.md) | Partially functional |
| 8 Profit and repeatability | [stage-8-profit-repeatability.md](stage-8-profit-repeatability.md) | Not established |

## Finding counts

- Critical: 0
- High: 0
- Medium: 2
- Low: 2

## Enhancement pass

Verdict history: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Re-verified: 2 confirmed (FL-01, FL-03), 2 corrected (FL-02, FL-04), 0 invalidated, 1 new Medium finding (NEW-01: the cut-labour once-key omits field/order, so later stands reuse the first stand's posting and skip its PPE/shift-cap gate). Enhanced counts: Critical 0 · High 0 · Medium 3 · Low 2. Correction to the verdict paragraph above: the `Flower cut labour` line is not skill-scaled, and it posts only when no worker is bound; with a worker the pay accrues and settles through payroll. All evidence is source-verified; runtime was not re-probed.
