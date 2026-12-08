# Alfalfa (`alfalfa`) entity-readiness audit

- **Entity:** `alfalfa` — "Alfalfa (perennial forage)" (`src/farmbench/catalog/data/crops/alfalfa.json`)
- **Prompt:** `prompts/plan-prompt/crops-14-alfalfa.md`
- **Evidence base:** current `src/farmbench` tree read directly (the `lat` CLI is not installed; `lat.md/*.md` read as intent only). No runtime probe, no `bun test`, no live model provider was run.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Substantial. Catalog identity, perennial per-cut stand, stand-age decay, establishment, forage quality grading, moisture/rain/combustion handling and grade-discount settlement all exist with live callers. The four-cut window is published but not enforced, and the forage bale loop allows only one cut per field-year.
- **Economic result:** Not established. The only evidence is the paper reference (catalog 15,000¢/t × 6 t/ac). No fixed-seed 365-day run was performed, so profitability of this entity is neither proven nor disproven.
- **Runtime:** `not re-probed` everywhere. Source reads are authoritative; source arithmetic can prove an inconsistency but not that a dispatcher path succeeds.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Partially functional | Exposed ✓, Reachable ✓, Effective ✓; price drift (Low) |
| 2 | Site and soil | Partially functional | Factors live; rotation interval 3 ✓; best/worst ground read |
| 3 | Nutrition | Partially functional | Null N preserved ✓; P/K uptake live ✓; denitrification live |
| 4 | Weather and climate | Partially functional | per-cut GDD ✓, 5 °C gate ✓; curing gate is the forage windrow |
| 5 | Management practices | Partially functional | Establishment/stand factors live; cutter scope enforced |
| 6 | Planting calendar | Partially functional | Aug 10–Sep 10 + day 250 ✓; no optimum ✓ |
| 7 | Growth and monitoring | Fully functional (source) | Perennial stand advances; stand-age decay live |
| 8 | Harvest timing | Partially functional | Months published, not enforced; forage loop one cut/yr |
| 9 | Harvest execution and grading | Partially functional | Forage cutter + grading ✓; two harvest paths diverge |
| 10 | Sale economics by grade | Partially functional | Settled pricing ✓; US No.2 −2%, sample −15% |
| 11 | Storage, rot, spoilage→price | Partially functional | Hay moisture clock + combustion ✓; 22% hard reject ✓ |
| 12 | Unsellable and failed output | Partially functional | Contract fallback 0.8 + disposal ✓ |
| 13 | Profit, invariants, repeatability | Not verifiable | No runtime; paper reference only |

## Top findings

1. **AF-ALF-H1 (High)** — The published four-cut window [5,6,8,9] is advisory only; the forage bale loop (`forageCutBlockReason`) refuses a second cut of the same field in a crop-year, so a multi-cut perennial cannot be baled four times.
2. **AF-ALF-M1 (Medium)** — `FORAGE_CROPS.alfalfa.yieldKgHa` is 6,000 kg/ha per cut while the catalog ceiling is 6 t/ac; the forage path's tonnage basis is not reconciled with the catalog.
3. **AF-ALF-L1 (Low)** — Catalog `base_price` is 15,000¢/t (`alfalfa.json`) vs the prompt's 20,000¢/t reference (AF-02 doc drift).
4. **AF-ALF-L2 (Low)** — `lat.md` states alfalfa loses 12%/yr past age one, but `alfalfaStandAgeFactor` is 8%/yr (AF-01 doc drift; source matches the prompt).
5. **AF-ALF-M2 (Medium)** — `terminate_cover` on an alfalfa stand banks a generic legume N credit through the cover path (`applyCoverTermination`), conflating a perennial forage termination with a cover-crop termination.

See `findings-and-fixes.md` for locations, fixes and regression scenarios, and `verification.md` for what was and was not checked.

## Enhancement pass

Verdict unchanged: **Partially functional** (technical) / **Not verifiable** (economic). Re-verification of the five open findings against current source: 5 confirmed / 0 corrected / 0 invalidated / 0 new (AF-ALF-L3 is a shared cross-report pointer and was not re-derived). Only line references were refreshed (M1 `forage.ts:93`, M2 `crop-operations.ts:1395-1397`); no severity or scope changed. Runtime not re-probed.
