# Integrated two-enterprise farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Both domains coexist in the fixed system set, share scheduler capacity and settle through separate lot paths; pollination reaches harvest value at completion, and forage cover is observable. The remaining defect is **F19-02 (Medium)**: the forage head-day budget is only an alert — feed consumption never enforces it, so the cross-domain constraint is advisory rather than binding.

Economic viability: **Not verifiable from source alone.** A positive combined margin with two enterprises and shared costs was not measured on a fixed seed; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Exactly two linked enterprises (cattle+crop forage or bees+crop). Focus is the seam, shared capacity and combined settlement, not enterprise depth.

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
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Shared input | Fully functional by source | [stage-2-shared-input.md](stage-2-shared-input.md) |
| 3 | Partner enterprise work | Fully functional by source | [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) |
| 4 | Return flow | Fully functional by source | [stage-4-return-flow.md](stage-4-return-flow.md) |
| 5 | Work-order interaction | Fully functional by source | [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) |
| 6 | Sales | Partially functional | [stage-6-sales.md](stage-6-sales.md) |
| 7 | Profit, invariants and repeatability | Not verifiable | [stage-7-profit-invariants-and-repeatability.md](stage-7-profit-invariants-and-repeatability.md) |

## Top open issues

1. F19-02 (**Medium**) — `setForageBudget` writes a head-day budget and `forageAlerts` reads it (`forageCoverDays(state) < targetHeadDays / herdHeadCount`), but the `manage_livestock action=feed` path never checks it, so the cross-domain forage constraint is advisory.

## Now-fixed / re-verified fixed items

- **F19-01 — FIXED (re-verified).** `crop-completion.ts:2127-2171` computes `harvestPollination` from `effectiveHives` plus rented hives at harvest and multiplies it into `settledValueFactor`; placement is no longer only a flowering-stage effect.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
