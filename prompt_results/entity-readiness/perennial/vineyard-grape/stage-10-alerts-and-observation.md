# Stage 10 — Alerts and observation — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Alerts | `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with windows, next-open day/year, enabling tools `prune_perennial_block` / `thin_perennial_fruit` (`engine/perennial-blocks.ts:818-880`). | source-verified |
| Severity | Prune `late > 30 → high` (`:856`); thin `late > 30 → medium` (`:871`) — shared CH-04/ST-04 finding. | source-verified |
| Observation | `perennialBlockView` (`:754-790`) exposes age, yearsToBearing, load, care years, `nextTool`; surfaced via `observe-views.ts:2666`. | source-verified |
| Status | `get_perennial_status` (`tools/registry/perennial-blocks.ts:515-589`) reports blocks, factors, salvage and `paybackBeyondHorizon`. | source-verified |

Findings: none specific to grape. Anchors: `perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView`; `observe-views.ts:2666`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
