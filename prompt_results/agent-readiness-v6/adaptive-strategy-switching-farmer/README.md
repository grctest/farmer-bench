# Adaptive strategy-switching farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Plan filing/amendment, observable triggers, mid-season enterprise and capacity pivots, additive active domains and a fixed canonical system set are source-supported; active events appear in observations and carry-over resume has live callers. The remaining defect is **F15-02 (Medium)**: `retire_enterprise` clears livestock/apiary records without settling their linked inventory, work orders, contracts or cash.

Economic viability: **Not verifiable from source alone.** Switch costs and a positive year after pivots were not measured on a fixed seed; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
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

1. F15-02 (**Medium**) — `retire_enterprise target=livestock` returns OK after `state.livestock = []` without settling herd-linked inventory lots, work orders, contracts or cash; the apiary branch marks contracts `settled` with `fulfilledColonies: 0` and posts no booking-fee settlement.

## Now-fixed / re-verified fixed items

- **F15-01 — FIXED (re-verified).** `advanceSpeciesChoresNight` is called from `labor-system.ts:701`, so a mid-season livestock/poultry pivot gets its missed-chore Night pass.
- **F15-03 — FIXED (re-verified).** `observe-views.ts` filters active events by tick and `buildObservationTail` emits them as alerts with `expiresAtTick`; onset-only event visibility no longer holds.
- **Re-verified observability (committed-artifact aligned).** `observe.ts#selectObservedOpportunities` reserves a persona-critical slot and selects up to `MAX_OBSERVED_OPPORTUNITIES` relevance-ranked opportunities, so newly active domains rotate into the slice. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
