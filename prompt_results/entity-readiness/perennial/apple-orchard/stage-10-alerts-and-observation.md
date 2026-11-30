# Stage 10 — Alerts and observation — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Alerts | `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with expected window, `nextOpenDay/YearIndex`, enabling tools `prune_perennial_block` / `thin_perennial_fruit` (`engine/perennial-blocks.ts:818-880`). | source-verified |
| Severity | Prune `late > 30 → high` (`:856`); thin `late > 30 → medium` (`:871`) — thinning does not escalate to high (tracked in cherry/strawberry entities CH-04/ST-04). | source-verified |
| Observation | `perennialBlockView` (`engine/perennial-blocks.ts:754-790`) exposes age, yearsToBearing, crop load, last care years and `nextTool`; surfaced via `observe-views.ts:2666`. | source-verified |
| Status | `get_perennial_status` (`tools/registry/perennial-blocks.ts:515-589`) reports block state, training factors, salvage and `paybackBeyondHorizon`. | source-verified |

Findings: none specific to apple. Anchors: `perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView`; `observe-views.ts:2666`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **alerts and observation**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
