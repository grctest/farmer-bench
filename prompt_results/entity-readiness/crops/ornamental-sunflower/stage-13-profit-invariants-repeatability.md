# Stage 13 — Profit, invariants and repeatability (`sunflower_flowers`)

## Stage question
Does a fixed-seed 365-day year reconcile seed/plugs, N/P/K, lime, protection, hive cost, cutter, crew, cooler nights, packaging, freight, and graded bunch sales into receivables/inventory/NAV? Does a paid hive justify its cost? Does a second season persist rotation and bloom state? Do guard paths fail safely? Are technical support and economics separate?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | budget + sale tools |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | |
| Effective | Pass | source-verified | ledger posts once |
| Observable & recoverable | Pass | source-verified | budget readout |
| Settled & durable | Pass | source-verified | once-keys, invariants |
| Repeatable & economical | **Fail (economic)** | source-verified (arithmetic) | demand cap << output |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Florist demand cap | `src/farmbench/engine/flower-enterprise.ts:28-29,219-234` | source-verified | true |
| Cooler capacity | `src/farmbench/engine/infrastructure-assets.ts:346-352` | source-verified | true |
| Yield ceiling | `src/farmbench/catalog/data/crops/sunflower_flowers.json` (5,400 bunch/ac) | committed-artifact | true |
| Cooler capital/operating | `infrastructure-assets.ts:344,361-362` | source-verified | true |
| Cut labour | `src/farmbench/engine/scheduler/capacity.ts:187-192` ($320/ac/cut), `labor.ts:20` (8 h/ac) | source-verified | true |
| Hive density/sensitivity | `src/farmbench/engine/bees.ts:646,650-658,690-720` | source-verified | true |
| Enterprise budget readout | `flower-enterprise.ts:582-650`; `diversification.ts:564` | source-verified | true |
| Rollover snapshot | `flower-enterprise.ts:544-580` | source-verified | true |

## Source-derived economics (arithmetic, not a runtime result)
For one acre, three cuts:
- Cut labour ≈ 3 × $320 = **$960** (catalog basis; ~$427/ac/cut fallback when no worker posting, see OS-ECON-01); cooler operating ≈ **$6,242/yr** (1,710¢/day at the 3.5 °C/92.5% RH setpoints - the bare 1,100¢/day base understates it); cooler capital **$4,000**; seed/plug, N/P/K, hive, packaging, freight extra.
- Maximum florist revenue = cap (≤480) × ~$9.00/bunch ≈ **≤ $4,320** before grade haircuts; most seeds draw a cap nearer 120–300.
- Output above the cap (up to 5,400/ac ceiling) must go to the −60% cull outlet or paid disposal.
- Conclusion: premium-channel revenue is at or below cooler + labour cost even at the cap; the enterprise is **structurally loss-making at ≥1 acre** with published constants. A paid hive can raise grade, but the demand cap, not grade, is the binding constraint.

## End-to-end trace
`get_flower_enterprise_budget` → revenue from `crop_sales` tagged `: sunflower_flowers`, labour from `flowerCutLabour.postings`, cooler from ledger memos → margin. Rollover → `flowerDemandRolloverSnapshot`. Rotation persists via field history. NAV via inventory + ledger.

## Source-verified specifics
- Accounting is single-posted (cooler operating once-key; labour key `crop:year:cut`).
- Rotation with `sunflower`/`dry_bean` persists through `rotationPathogenPressure` across seasons.

## Gaps
- **OS-ECON-01 (High, economic):** demand cap vs yield/cooler scale. Fix as CF-ECON-01 (shared root cause: `FLORIST_DEMAND_MIN/MAX_BUNCHES`).
- No 365-day runtime repeatability probe (not authorised); state machinery is source-verified only.
