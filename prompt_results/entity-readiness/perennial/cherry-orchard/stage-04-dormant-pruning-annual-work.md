# Stage 4: Dormant pruning and annual work — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| dormancy window 355–65 enforced | `perennial-blocks.ts#pruneBlock:309`, `#inWindow:211` | source-verified | PASS |
| once-per-year guard | `perennial-blocks.ts:312-314` | source-verified | PASS |
| acres × 26,000¢ via applyBlockWork | `perennial-blocks.ts:315-334`, `#applyBlockWork:384` | source-verified | PASS |
| unpruned penalty reaches harvest | `perennial-blocks.ts#perennialBlockFactor:724`, `#harvestBlock:489` | source-verified | PASS — not notice-only |

**Trace:** `pruneBlock` stamps `lastPruneYearIndex`/`lastPruneDay` and posts one labor/cash entry; the 0.85 multiplier is computed in `perennialBlockFactor` and consumed by `harvestBlock` for quantity and grade, not just an alert. `perennialBlockAlerts:848-862` emits the prune alert. No runtime probe; no stage-specific finding.
