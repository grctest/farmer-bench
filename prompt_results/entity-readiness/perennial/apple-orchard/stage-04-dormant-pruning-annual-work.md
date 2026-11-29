# Stage 4 — Dormant pruning and annual work — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Window | `pruneBlock` (`engine/perennial-blocks.ts:297-335`) uses `inWindow(day, 350, 70)` wrap (`:210-213`). | source-verified |
| Once per year | `lastPruneYearIndex === clock.yearIndex` → `PRECONDITION_FAILED` (`:312-314`). | source-verified |
| Cost | `acres × pruneCostCentsPerAcre` (24,000¢) via `applyBlockWork`; one `labor`/`cash` posting. | source-verified |
| Effect | Unpruned block ×0.85 at settlement (`:724`), not just a notice. | source-verified |
| Alerts | `perennial:prune:<fieldId>` with window, `late > 30 → high`, `prune_perennial_block` (`:848-862`). | source-verified |
| Capacity gate | 2 owner hours only with `wellbeing` seam; absence disclosed (P-04 fixed). | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#pruneBlock`, `#inWindow`, `#perennialBlockAlerts`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
