# 04 — Quality: quality discounts and how warmed or dumped milk is scored

**Stage goal:** the agent can see what a warm tank costs in grade and price, and one quality authority applies across all outlets.

## The quality stack (one ladder, no caller overrides)

| Layer | Symbol | Effect |
|---|---|---|
| Grade | `dairy-operations.ts#milkGrade` | `premium` (net ≥ 0.95, no reasons), `standard` (≥ 0.8), else `utility`; reasons for fat/protein below reference or SCC > 200 |
| Components | `milkComponentPricing` / `milkSettlementMultiplier` | fat/protein adjustment clamped to 0.70–1.25 × base; SCC adjustment via `sccPriceAdjustmentCentsPerCwt`; product clamped; rejection at 750k cells/mL |
| SCC ladder | `MILK_SCC_THRESHOLDS` | `elevated: 200`, `mastitis: 250`, `limit: 750` (thousands/mL) |
| Outlet ceiling | `milkPayableCeiling` | `1.25` processor, `1.0` alternate |
| Warm-tank discount | `tankDumpShare` | payable multiplier × (1 − dumpShare) on the sale path |
| Uncollected spoilage | `milkSpoilageShare` | × (1 − `min(1, warmth × hours/12)`) where warmth is the 4–9 °C fraction |
| Refusal | `milkOutletBlock` | `dumpShare >= 1` → `DUMPED` (`COOLER_FAILURE`), `SCC_REJECTED`, or `LOT_BLOCKED`; pays 0 and a 2,500 ¢ disposal cost |
| Caller keys | `MILK_OUTLET_OVERRIDE_KEYS` | `grade`, `premium`, `priceCents`, `sccOverride`, … echoed as `ignoredArgs`, never applied |

All outlets (processor and the six alternates: donation, feed diversion, custom slaughter, insurance, salvage, collateral) route through the single `milkOutletBlock`, so changing outlet cannot buy a softer warm-tank or SCC gate.

## What works

- The warm-tank gate is graded, not binary, on the sale path: a 6 °C tank sells at 60% (`tankDumpShare(6) = 0.4`), and the payload reports `tankDumpShare` and `temperatureC` so the agent sees the cause.
- The spoilage term is real and time-based: `milkSpoilageShare` uses `daysUncollected × 24` hours since `lastMilkDay`, so leaving a warm load in the tank keeps eroding its value.
- The SCC and component ladders are unified in `milkSettlementMultiplier` / `milkOutletBlock`, and `milkGrade` is pure labeling over the same priced multiplier (no double discount).
- Grade premiums cannot be forged by the caller: `MILK_OUTLET_OVERRIDE_KEYS` are echoed, not applied.

## What is broken or misleading

1. **Collect and sale disagree on the SCC cut and the warm-tank cut** (F4/F10). `collectLivestock` passes `sccLimit: 400` and dumps the entire bucket for any temperature > 4 °C, while the sale gate uses `MILK_SCC_THRESHOLDS.limit` (750) and a graded `dumpShare`. In the probe, a herd at SCC 495 (one day after a clean 153) had its entire 864-unit bucket dumped at collect, even though the sale path would have graded it. The refusal message still says "SCC above 400" even though the published limit is 750.
2. **A dumped bucket has no ledger record at collect.** The collect `COOLER_FAILURE`/`SCC_DUMPED` path decrements `productUnits` without a `losses` posting; the night full dump does post one. The agent's books therefore understate the cold-chain cost when it calls `collect` on a warm tank.
3. **SCC spikes are very steep.** With `missedMilkings` and mastitis pressure, the probe saw SCC move 153 → 495 in one day (a `+300` uplift per new mastitis case plus drift), which trips the 400 collect gate immediately. That is a separate quality hazard but it interacts with the cold chain: a warm tank that forces missed collections compounds into a mastitis/SCC dump.

## Verdict for this stage

**The grading and warm-tank discount are live and correctly one-authority on the sale path**, but the collect path is stricter, silent in the ledger, and hard-coded at 400, so the agent's quality model is split.

**Evidence:** `source-verified` + `runtime-probed`.

