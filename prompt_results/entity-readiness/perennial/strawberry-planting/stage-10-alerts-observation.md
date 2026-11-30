# Stage 10: Alerts and observation — `strawberry`

Verdict: **Partially functional (thin severity gap)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| prune/thin alert ids and tools | `perennial-blocks.ts#perennialBlockAlerts:818-880` | source-verified | PASS |
| thin severity cap | `perennial-blocks.ts:871` | source-verified | WARN — ST-04 |
| block view in status | `perennial-blocks.ts#perennialBlockView:754-790`; `observe-views.ts:2666` | source-verified | PASS |

**Trace/analysis:** alerts carry expected windows, lateness and `enablingTool` (`prune_perennial_block` / `thin_perennial_fruit`); status publishes age, load and next tool. ST-04: the thinning branch caps severity at `medium` even when >30 days late. An in-year strawberry enterprise still depends on actionable care alerts; this is the remaining observation gap.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **alerts observation**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
