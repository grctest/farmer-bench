# Stage 4: Dormant pruning and annual work — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| dormancy window 340–60 | `perennial-blocks.ts#pruneBlock:309`, `#inWindow:211` | source-verified | PASS |
| once-per-year guard | `perennial-blocks.ts:312-314` | source-verified | PASS |
| paid via applyBlockWork | `perennial-blocks.ts:315-334`, `:383-417` | source-verified | PASS |
| unpruned penalty reaches harvest | `perennial-blocks.ts:724`, `:489` | source-verified | PASS |

**Trace:** `pruneBlock` charges `round(acres × 12,000¢)` through `applyBlockWork` with one labor/cash posting; the 0.85 multiplier is consumed by `harvestBlock:489`. `perennialBlockAlerts:848-862` emits the prune alert. No runtime probe; no stage-specific finding.
