# Dryland / water-limited stress farmer — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Current line numbers used.

**Docs read (non-test):** `lat.md/land-water.md`, `weather.md`, `crops.md`, `precision-agronomy.md`, `enterprise-economics.md`, `tool-catalog.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Constraint | Result | Evidence |
| --- | --- | --- |
| Rights / feasibility | HELD, remedy disclosure gap | `water-rights.ts:396-478` `S` |
| Sensing | HELD | `registry/water.ts`, `sensor-irrigation.ts` `S` |
| Scheduling / frost | HELD | `water-rights.ts:902,1007`, `water-operations.ts:322` `S`,`R` |
| Drainage / utilities | HELD (one citation drift) | `infrastructure-assets.ts`, `registry/field-work.ts:971` `S` |
| Frost / winterisation | HELD (cap not published) | `water-rights.ts:677,709,1007-1019,1466` `S`,`R` |
| Yield / insurance | HELD | `soil.ts#waterStress`, `yield.ts#etDeficitYieldFactor`, `insurance-engine.ts` `S` |
| Profit survivability | NOT RUNTIME-VERIFIED | source contract only |

**Top finding:** feasibility rejections report precise codes but not the enabling tool, contrary to the prompt's "rejections name the enabling tool" requirement. Frost protection caps survival at 0.85 and does not publish the cap. Per-constraint evidence in `01-…07-…`; ranked fixes in `findings-and-fixes.md`.
