# Stage 13 — Profit, invariants and repeatability (`cut_flowers`)

## Stage question
Does a fixed-seed 365-day year reconcile seed/plugs, nutrients, protection, cutter, crew, cooler nights, packaging, freight, four graded bunch sales, receivables, inventory and NAV? Does a second season persist? Do guard paths fail safely? Are technical support and economic viability reported separately?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | budget tool + sale tools |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | |
| Effective | Pass | source-verified | ledger posts once |
| Observable & recoverable | Pass | source-verified | budget readout |
| Settled & durable | Pass | source-verified | once-keys, invariants |
| Repeatable & economical | **Fail (economic)** | source-verified (arithmetic) | demand cap << yield |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Florist demand cap range | `src/farmbench/engine/flower-enterprise.ts:28-29` (min 120, max 480), `:219-234` | source-verified | true |
| Cooler capacity | `src/farmbench/engine/infrastructure-assets.ts:346-352` (2,400 bunches) | source-verified | true |
| Yield ceiling | `src/farmbench/catalog/data/crops/cut_flowers.json` (12,000 bunch/ac) | committed-artifact | true |
| Cooler capital | `infrastructure-assets.ts:344` (400,000¢ = $4,000) | source-verified | true |
| Cooler operating cost | `infrastructure-assets.ts:361-362` (900 + 200 ¢/day base) posted once/day (`market-system.ts` uses `postFlowerCoolerOperatingCost`) | source-verified | true |
| Cut labour | `scheduler/capacity.ts:180-186` ($480/ac/cut), `labor.ts:19` (12 h/ac) | source-verified | true |
| Enterprise budget readout | `src/farmbench/engine/flower-enterprise.ts:582-650`; tool `diversification.ts:564` | source-verified | true |
| Rollover snapshot pins counters/keys | `flower-enterprise.ts:544-580` | source-verified | true |
| Once-key prevents double posting | `infrastructure-assets.ts:652-690` | source-verified | true |

## Source-derived economics (arithmetic, not a runtime result)
For one acre, four cuts:
- Cut labour ≈ 4 × $480 = **$1,920** (catalog basis; the fallback charge is ~$720/ac/cut when no worker posting exists, see CF-ECON-01); cooler operating ≈ (1,710¢/day) × ~365 ≈ **$6,242** (900×1.65 + 200×1.125 at the 3.5 °C/92.5% RH setpoints; the bare 1,100¢/day base understates it); cooler capital **$4,000**; seed/plug, N/P/K, protection, packaging, freight extra.
- Maximum florist revenue = demand cap (≤480 bunches) × ~$6.50/bunch ≈ **≤ $3,120** (before grade haircuts and premium %), and lower in most seeds because the cap is seed-derived in 120–480.
- Even at the cap, revenue ≤ costs before any cull disposal. Output above the cap (up to 12,000/ac ceiling) must go to the −60% cull outlet or paid disposal.
- Conclusion: the enterprise is **structurally loss-making at ≥1 acre** with the published constants. This is a design-scale mismatch, not a code bug.

## End-to-end trace
`get_flower_enterprise_budget` → `flowerEnterpriseBudget` → revenue from `crop_sales` postings tagged `: cut_flowers`, labour from `flowerCutLabour.postings`, cooler from ledger memos, margin = revenue − cost. Season rollover → `flowerDemandRolloverSnapshot`. Cull/NAV through inventory + ledger.

## Source-verified specifics
- Accounting is single-posted (once-keys on cooler operating cost; per-cut labour posting key `crop:year:cut`).
- Cut counter, settlement keys and cull totals survive rollover by snapshot keys.

## Gaps
- **CF-ECON-01 (High, economic):** demand cap vs yield/cooler scale. Fix options: raise `FLORIST_DEMAND_MIN/MAX_BUNCHES` to block-scale, or add a yield cap tied to demand, or make the cull outlet economically rational. This is an economic-viability finding, not a technical-support failure.
- No runtime probe of a full 365-day season (not authorised); repeatability is source-verified only for the state machinery, not executed.
