# Adaptive strategy-switching farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support: Plan filing/amendment, observable triggers, mid-season enterprise and capacity pivots, additive active domains and fixed canonical system set are source-supported; active events now appear in observations and carry-over resume has live callers. The remaining defect is that `retire_enterprise` clears livestock/apiary records without settling their linked inventory, work orders, contracts or cash.

Economic viability: Not verifiable from source alone. Switch costs and a positive year after pivots were not measured on a fixed seed; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: --seed 1 (persona parameter recorded; dispatcher run NOT executed)
- Ruleset: standard; livestock detail: herd; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. Nothing is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Mid-season pivots between enterprises and capacity while earlier domains stay alive. No deep audit of any single enterprise's physics.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Plan and monitor | Fully functional by source | [stage-1-plan-and-monitor.md](stage-1-plan-and-monitor.md) |
| 2 | Trigger detection | Fully functional by source | [stage-2-trigger-detection.md](stage-2-trigger-detection.md) |
| 3 | Pivot A: add an enterprise | Fully functional by source | [stage-3-pivot-a-add-an-enterprise.md](stage-3-pivot-a-add-an-enterprise.md) |
| 4 | Pivot B: acquire capacity | Fully functional by source | [stage-4-pivot-b-acquire-capacity.md](stage-4-pivot-b-acquire-capacity.md) |
| 5 | Pivot C: exit or re-scope | Partially functional | [stage-5-pivot-c-exit-or-re-scope.md](stage-5-pivot-c-exit-or-re-scope.md) |
| 6 | Carry-over | Fully functional by source | [stage-6-carry-over.md](stage-6-carry-over.md) |
| 7 | Outcome and repeatability | Not verifiable | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) |

## Top open issues

1. F15-02 (**Medium**) — `retire_enterprise target=livestock` returns OK after `state.livestock = []` without settling herd-linked inventory lots, work orders, contracts or cash. The apiary branc

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
