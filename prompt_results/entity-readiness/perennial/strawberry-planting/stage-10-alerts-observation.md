# Stage 10: Alerts and observation — `strawberry`

Verdict: **Partially functional (thin severity gap)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| prune/thin alert ids and tools | `perennial-blocks.ts#perennialBlockAlerts:818-880` | source-verified | PASS |
| thin severity cap | `perennial-blocks.ts:871` | source-verified | WARN — ST-04 |
| block view in status | `perennial-blocks.ts#perennialBlockView:754-790`; `observe-views.ts:2666` | source-verified | PASS |

**Trace/analysis:** alerts carry expected windows, lateness and `enablingTool` (`prune_perennial_block` / `thin_perennial_fruit`); status publishes age, load and next tool. ST-04: the thinning branch caps severity at `medium` even when >30 days late. An in-year strawberry enterprise still depends on actionable care alerts; this is the remaining observation gap.
