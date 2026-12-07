# Stage 8 — Repeatability

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | harvest/planting tools for both blocks | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Pass | second flower cycle and oilseed cycle are both source-supported | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` |
| Executed | Pass | flower stand resets/clears; grain stand clears | `crop-completion.ts:1560-1588` |
| Effective | Partial | year-boundary reset is shared; no flower-specific year rollover check | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState` (`cycleStartYearIndex`) |
| Observable/recoverable | Pass | exhausted-cycle rejection |
| Settled/durable | Partial | invariants cover history/graded lots; NAV slice absent | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` |
| Repeatable/economical | Not verifiable | no 365-day probe | — |

## Trace
- **Tool/schema:** planting/harvest for both.
- **Registration/availability:** registered.
- **Handler:** stand creation and harvest completion.
- **Engine mutation:** stand reset/clear, history rows.
- **Scheduler/Night caller:** scheduler, Night.
- **Persisted state/invariants:** `flowerCutting`, history.
- **Observation/alert:** status readouts.
- **Ledger/NAV:** postings.
- **Source symbol:** `src/farmbench/engine/flower-contract.ts#FlowerCuttingState`.

## Stage verdict
**Not verifiable (economics).** Both cycles are source-supported and year-boundary state is explicit (`cycleStartYearIndex`), but repeatability and terminal settlement are unproven without a probe.
