# Stage 8 — Profit (cow)

**Stage verdict:** Not verifiable.

**Scope:** Test whether a 305-day lactation with dry-off, a calf-to-finish cycle or a replacement path repays inside 365 days after feed, veterinary, manure, processing and financing costs; reconcile cash, receivables, herd value and NAV across a second cycle.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Surface present. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Round/horizon gates. |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Transactional. |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick` | source-verified | Canonical year. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Night passes. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Commit-boundary checks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Terminal NAV. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | NAV includes herd/inventory/debt. |

## Positive path

A correct agent can in principle buy, breed, feed, milk and sell cattle through public tools with balanced postings and terminal NAV.

## Negative / guard path

Source-only analysis cannot prove profitability. Committed artifacts show a seed-1 whole-farm loss, no cattle-pure reference exists, and COW-01/02/03/04 distort milk yield and herd valuation so any measured margin is untrustworthy until fixed.

## Findings

- COW-05 (High): no persona-pure profitability evidence (committed-artifact plus source defects) — [findings-and-fixes.md](findings-and-fixes.md).
