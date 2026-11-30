# Stage 6 — Cost and NAV (winter-lay-up farmer)

Verdict: **Works.**

## What works

- **[S]** `MACHINE_LAY_UP_COST_CENTS = 8_500` (`machinery-system.ts:1496`) is posted as a balanced ledger entry by both the tool (`machinery-logistics.ts:1236-1241`) and the Night pass (`:1619-1624`), with cash debited/credited consistently.
- **[S]** Stored machines keep condition/resale through winter (`:1529-1553`), so the cost is genuinely balanced against avoided loss; `scoring.ts` NAV reads the stamped resale basis.

## What is broken / missing for an AI agent

- **[S]** No per-machine "cost versus damage avoided" readout; the agent must infer payback from two separate views. This is an observability gap, not a settlement defect.

## Fix

Publish a `layUpAvoidedLossEstimate` alongside the posted cost in the machinery status row.

## Evidence

[S] `src/farmbench/engine/machinery-system.ts:1496,1529-1553,1619-1624`, `src/farmbench/tools/registry/machinery-logistics.ts:1236-1241`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Cost and NAV'. Governing symbols re-verified in `src/`: `COLD_WEAR_MULTIPLIER`, `sellAutomationAsset`, `workWindowGateForOrder`. Leading caveat: [High] `applyMachineLayUp` is still private and the six-night cold-loss cap remains.
