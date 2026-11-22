# Stage 4 — Quality

Are warmed or dumped milk graded, and do quality discounts reach the agent? **Component/SCC quality is real and reaches cash; cold-chain quality is effectively absent.** The warm-milk spoilage helper is unreachable behind the binary sale block, and dumped milk has no quality grade at all.

## What works

- `deriveMilkComponents` (`src/farmbench/engine/dairy-operations.ts:373-401`) and `milkSettlementMultiplier` (`:410-453`) produce component and SCC multipliers from fat, protein and somatic-cell count; `milkComponentPricing` (`:481-506`) and `milkGrade` (`:228-251`) label the result premium/standard/utility. The underlying Class III base and Wood's lactation curve are calibrated in `src/farmbench/engine/calibrated-livestock.ts:119-140,143-160,191-220` (`[[lat.md/livestock#Livestock and apiary#Dairy and processing]]`).
- The multiplier is applied at settlement by `milkSettlementValueCents` (`tools/livestock/registry-livestock-sales.ts:561`) and the resulting `milkFatPct`, `milkProteinPct`, `milkComponentMultiplier`, `milkSccDiscount`, `milkNetPriceMultiplier` and `milkGrade` are returned to the agent (`:714-723`). Collect computes the same components for the lot (`registry-livestock.ts:760-766`) without double-counting pricing.
- High-SCC milk is genuinely dumped: `milkAndBlock` returns `SCC` above 400 (`dairy-operations.ts:295-303`) and the collect handler decrements product units with a descriptive reason (`registry-livestock.ts:722-748`).

## What is broken or missing for an AI agent

- **F-04 — `milkSpoilageShare` is dead in the sale path.** The helper (`dairy-operations.ts:193-209`, graded warmth × hours uncollected) has exactly one production caller, `registry-livestock-sales.ts:598`. But the same handler blocks any sale with `tankTempC > 4` earlier, at `:394-440`, via `milkAndBlock`'s `tankCoolingOk` check (`dairy-operations.ts:286`). The code at `:598-605` is reachable only when the tank is ≤ 4 °C, for which `milkSpoilageShare` returns exactly 0 (`dairy-operations.ts:200`). The reported `milkSpoilageShare` (`:722`) is therefore always 0 — a warm tank never receives a graded quality discount; it is all-or-nothing blocked. [[lat.md/crops#Yield and harvest]] (postharvest fallback: no milk-quality-to-grade doc exists).
- **Warmth is not a quality input.** `milkSettlementMultiplier` inputs are fat, protein, SCC and antibiotic screen only (`dairy-operations.ts:410-420`); `milkGrade` likewise (`:228-232`). `tankTempC` appears nowhere in either. The "quality" the persona protects is independent of the cold chain it manages.
- **Dumped milk has no grade or ledger trace.** The dump branches report `dumpedUnits`/`blockReason` (`registry-livestock.ts:738-748`) but persist no `dumpedKg`, no grade and no value; `MilkingResult.dumpedKg` (`dairy-operations.ts:34`) is never written into `HerdState`. There is no quality differential between milk dumped from a warm tank and milk dumped for SCC.
- **Uncalibrated spoilage curve even if wired.** `milkSpoilageShare` uses `warmth × (hoursUncollected / 12)` clamped at 1 (`dairy-operations.ts:200-208`) — a flat 12-hour scale with no temperature-time integration (no Q10/Arrhenius), so any future wiring would still be arbitrary.

## How to fix

1. Replace the binary `milkAndBlock` temperature block in `sellLivestockProduct` with a graded `milkSpoilageShare` applied to `revenueCents`, so warm milk is discounted rather than unsellable; keep a hard block only above `TANK_TEMP_FULL_DUMP_C` (9 °C).
2. Add a temperature-history input to `milkSettlementMultiplier`/`milkGrade` (e.g. a `coldChainHours` or peak-temp factor) and echo it in the sale response; calibrate against real milk quality loss rather than the flat 12-hour divisor.
3. Persist `lastDumpReason`, `dumpedKg` and `dumpValueCents` on the herd and include them in the settlement response and `buildObservation`, so an agent can compare a protected vs broken cold chain.

## Evidence

Source-verified: `dairy-operations.ts:34,193-209,228-251,257-311,373-401,410-453,481-506`; `calibrated-livestock.ts:119-140,143-160,191-220`; `tools/livestock/registry-livestock.ts:722-766`; `tools/livestock/registry-livestock-sales.ts:394-440,561,598-605,714-723`. No live model invoked; runtime probe blocked by EIO (folder README).
