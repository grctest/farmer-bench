# Flower seasonal-labor farmer — agent readiness audit (v6)

**Persona:** peak-cutting crew manager: hire/ramp/develop cutters, fatigue and PPE, per-cut cost, florist delivery commitments, payroll.
**Verdict: Partially functional.** Technical support: hiring, ramp, scheduling, training, morale, PPE-gated flower cut labour, payroll and penalties are wired; cut cost is acre-based rather than per bunch, no crew-linked delivery duty exists, and caller `seasonPhase` can dodge peak pricing. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted machinery-labor, scheduler, crop-operations, crops, marketing-channels, compliance-trade, finance, tool-catalog/tool-plumbing/tool-domains, invariants, scoring; root `README.md`, `CHANGELOG.md`.
- Trace: `get_hire_market`/`get_org_chart`/`get_worker_exposure` → `hire_worker` → `set_worker_schedule`/`setStandingDuty`/`delegate_work_order` → cut work order → `postFlowerCutLabour` → payroll/penalties → florist delivery/sale → NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Peak hiring | partially functional | [stage-2-peak-hiring.md](stage-2-peak-hiring.md) |
| 3 | Scheduling cuts | partially functional | [stage-3-scheduling-cuts.md](stage-3-scheduling-cuts.md) |
| 4 | Crew development | fully functional | [stage-4-crew-development.md](stage-4-crew-development.md) |
| 5 | Fatigue, PPE, safety | fully functional | [stage-5-fatigue-ppe-safety.md](stage-5-fatigue-ppe-safety.md) |
| 6 | Payroll and compliance | partially functional | [stage-6-payroll-and-compliance.md](stage-6-payroll-and-compliance.md) |
| 7 | Per-cut cost and delivery | partially functional | [stage-7-per-cut-cost-and-delivery.md](stage-7-per-cut-cost-and-delivery.md) |
| 8 | Profit and repeatability | partially functional | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| SL-1 | Medium | Cut labour is acre-rated, not per bunch/stem: a higher-yield cut costs the same wage, and `flowerCutHoursValueFactor` discounts the wage at scale | `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres` |
| SL-2 | Medium | No crew-linked delivery duty: `setStandingDuty` accepts only generic care tasks, so a florist delivery miss cannot be assigned or prevented by the crew (prior SL-05 half) | `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/direct-channels.ts` |
| SL-3 | Medium | Caller `seasonPhase` selects peak surge and pool depth, so peak hiring can be repriced off-peak while echoed as ignored | `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` |
| SL-4 | Low | `seasonalCrewDemand` has no caller; peak pressure is read through `isPeakHirePhase` directly | `src/farmbench/engine/labour-management.ts#seasonalCrewDemand` |
| SL-5 | Low | The prompt's AUD-02 note is stale: ornamental flower ids have a calibrated heat rule | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` |

SL-04 (real flower cut labour ledger line) is resolved, as are SL-06 (`flower_cull`) and AUD-03. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
