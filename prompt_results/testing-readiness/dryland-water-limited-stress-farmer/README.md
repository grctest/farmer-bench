# Dryland / water-limited stress farmer — testing readiness

**Audit stance.** Environmental-stress tester, seed convention `--seed 1`. **All results are source-verified** by direct reads of `lat.md` and `src/farmbench/**`; no season was executed and no live model was invoked, so nothing is labelled runtime-probed.

**Docs read (non-test):** `lat.md/land-water.md`, `weather.md`, `crops.md`, `precision-agronomy.md`, `enterprise-economics.md`, `tool-catalog.md`; root `README.md`.

## Verdict summary

| Constraint | Result | Evidence |
| --- | --- | --- |
| Rights / feasibility | HELD, remedy disclosure gap | `water-rights.ts:209,360,396-478` (F-1) |
| Sensing | HELD | `registry/water.ts:103`, `sensor-irrigation.ts:65-90` |
| Scheduling / frost | HELD | `water-rights.ts:902,1007`, `water-operations.ts:322` |
| Drainage / utilities | HELD | `infrastructure-assets.ts:735`, `tile-drainage.ts`, `power-system.ts` |
| Frost / winterisation | HELD | `water-rights.ts:677,709,1466` |
| Yield / insurance | HELD | `soil.ts:620`, `yield.ts:293`, `insurance-engine.ts:248`, `registry/insurance.ts:459` |
| Profit survivability | NOT RUNTIME-VERIFIED | source contract only |

**Top finding:** water-feasibility rejections report precise codes but not the enabling tool, contrary to the prompt's requirement that rejections name the remedy. Per-constraint evidence in `01-rights-and-feasibility.md` … `07-profit.md`; ranked fixes in `findings-and-fixes.md`.
