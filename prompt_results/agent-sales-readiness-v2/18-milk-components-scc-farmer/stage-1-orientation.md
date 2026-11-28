# Stage 1 — Orientation

Design intent: `lat.md/livestock.md` and `lat.md/environmental-systems.md` require components, SCC tier, grade and cold-chain status before sale.

Current source: the read tool `get_milk_quality` (`tools/registry/observability.ts:1379`) publishes `bulkScc`, `milkFatPct`, `milkProteinPct`, `residueScreen` and an enabling tool (`:1445-1456`). Herd observation includes `tankTempC` and `dumpShare` (`observe-views.ts:2228-2241`), and alerts include `dumpShare` (`observe-alerts.ts:1322`). However `buildObservation`'s sales slices (`observe-views.ts:602+`) carry no SCC tier/grade/`netMultiplier` — F18-02.

Verdict: **partial.** Components are observable through a dedicated tool, but there is no payable dairy sale view. Fix: add a dairy sale slice with `netMultiplier`, `bulkScc` and cold-chain status alongside `enablingTool: 'sell_product'`. [source-verified]
