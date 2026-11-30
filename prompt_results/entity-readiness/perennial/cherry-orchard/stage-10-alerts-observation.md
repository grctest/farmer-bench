# Stage 10: Alerts and observation — `cherry`

Verdict: **Partially functional (thin severity gap)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| alert ids and enabling tools | `perennial-blocks.ts#perennialBlockAlerts:818-880` | source-verified | PASS |
| severity late > 30 days | `perennial-blocks.ts:856` vs `:871` | source-verified | WARN — CH-04 |
| age/load/due dates/next tool | `perennial-blocks.ts#perennialBlockView:754-790`; `observe-views.ts:2666` | source-verified | PASS |
| alerts reach observation tail | `observe-views.ts:2666` | source-verified | PASS |

**Trace/analysis:** `perennialBlockView` publishes `ageYears`, `yearsToBearing`, `cropLoadPct`, care stamps and `nextTool`; both status surfaces consume it. `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with matching registered enabling tools. CH-04: the thin branch caps severity at `medium` even when >30 days late.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **alerts observation**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
