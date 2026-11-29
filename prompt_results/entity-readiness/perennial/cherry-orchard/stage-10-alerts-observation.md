# Stage 10: Alerts and observation — `cherry`

Verdict: **Partially functional (thin severity gap)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| alert ids and enabling tools | `perennial-blocks.ts#perennialBlockAlerts:818-880` | source-verified | PASS |
| severity late > 30 days | `perennial-blocks.ts:856` vs `:871` | source-verified | WARN — CH-04 |
| age/load/due dates/next tool | `perennial-blocks.ts#perennialBlockView:754-790`; `observe-views.ts:2666` | source-verified | PASS |
| alerts reach observation tail | `observe-views.ts:2666` | source-verified | PASS |

**Trace/analysis:** `perennialBlockView` publishes `ageYears`, `yearsToBearing`, `cropLoadPct`, care stamps and `nextTool`; both status surfaces consume it. `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with matching registered enabling tools. CH-04: the thin branch caps severity at `medium` even when >30 days late.
