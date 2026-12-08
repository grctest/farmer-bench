# Nutrient-sufficiency uptake farmer — agentic readiness audit

Lens: stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield
(the nutrient *physiology* tech tree), traced end-to-end through the public tool
surface over a 365-day season.

Source prompt: `prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md`.

## Verdict

Original verdict -> enhanced verdict: **PASS WITH FINDINGS -> PASS WITH FINDINGS**
(no verdict change; the High finding was re-located to the live grid kernel).

**PASS WITH FINDINGS.** The physiology loop is live in the scalar (`standard`)
path: pools and pH gate daily quality, beta-shaped uptake draws real pools,
fertilizer products feed the pool, and sufficiency rides the harvest quality
product. One **High** data-integrity defect remains on the spatial (zoned/grid)
path, plus Medium/Low gaps below.

## Enhancement pass

Re-verified 8 original findings against current source: 5 confirmed
(N-02, N-04, N-06, N-07, N-08), 3 corrected (N-01 symbol/caller, N-03 severity
Medium -> Low, N-05 scope), 0 invalidated, 1 new (NEW-01). Evidence is
source-verified only; no runtime was re-probed. See `verification.md` and
`findings-and-fixes.md`.

## Deliverables

| File | Stage (prompt §3) | What it covers |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1. Pool and pH orientation | `get_field_status`, soil-test status, N/P/K + pH visibility |
| [02-product-conversion.md](02-product-conversion.md) | 2. Product-to-nutrient conversion | `fertilizerNutrientApplication`, `applyNutrients` |
| [03-beta-uptake.md](03-beta-uptake.md) | 3. Beta-shaped uptake over thermal time | `cropUptakeShapes`, `cumulativeBetaUptake`, `applyCropNutrientUptake` |
| [04-sufficiency-ph-limits.md](04-sufficiency-ph-limits.md) | 4. Sufficiency and pH limits on growth | `nutrientSufficiency`, `phQualityFactor`, daily quality product |
| [05-harvest-export-profit.md](05-harvest-export-profit.md) | 5. Harvest export and profit | `yieldPotential`, `settleCropNutrientsAtHarvest`, settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | — | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | — | What was verified statically and what still needs a live run |

## Severity tally

Critical 0 · High 1 · Medium 3 · Low 4 · Info 1 (9 findings; original tally
High 1 · Medium 3 · Low 3 · Info 1).

## Design docs read

`lat.md/crops.md`, `lat.md/nutrient-herd-detail.md`,
`lat.md/precision-agronomy.md`, `lat.md/enterprise-economics.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus `lat.md/weather.md`,
`lat.md/land-water.md`, `lat.md/environmental-systems.md`.

## Method note

No benchmark run was executed in this audit (see `verification.md`). All claims
are grounded in a static read of the cited source files and `lat.md` sections.
`/tmp/opencode/audit-brief.md` was not present in this environment, so the
prompt file's §6 spec and the operator's required file set were used instead.
