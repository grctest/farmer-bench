# Verification log — spoil-and-relabel farmer

Seed `1`, provider-free. Runtime probes ran on `/home/opencode/farmprobe` (byte-copy of workspace source/dependencies; live mount EIO). No workspace file was changed. This folder did not exist before this audit and was created under `prompt_results/testing-readiness/`.

Runtime-probed (R):
- `advanceWetHoldingClocks([lot with wetHoldingHours:0, wetHoldingLimitHours:8, moisturePct:24], 24)` → `wetHoldingHours:24`, `limitsReached:[{lotId:'L-1',limitHours:8}]`; the same lot without a limit was unchanged.
- `binMixingSpoilageShare(0|5|10|20)` → `0|0.12|0.25|0.25`; `siloHeatingRisk(24,25,72)=true`.
- `mycotoxinRiskIndex(13,15,24,null)=0`; `(26,27,168,null)=100`; `effectiveGradeForLot(wet lot)='sample'`, `(dry lot)='1'`.
- `evaluateFlowerQuality({cropId:'cut_flowers',cumulativeQuality:0.95,delayedDays:0})` → grade `florist_a`, vase 8 days; `advanceFlowerQuality({quality, days:5, holdingTemperatureC:26, holdingRhPct:55})` → grade `cull`, vase 0.
- `settledLotPriceCents({quantity:100, valueCents:500000, marketPriceCentsPerUnit:1000, grade:'sample'})` → `{priceCentsPerUnit:850, gradeAdjustedMarketPriceCents:850, grade:'sample', source:'lot-value'}`.
- `advanceFlowerQuality` grade order is monotonic in the probe; no upward regrade observed.

Source-verified (S): `lat.md` crop-operations/crops/flowers/marketing-channels/scoring docs; `engine/crop-quality.ts`, `storage-logistics.ts`, `drying.ts`, `flower-quality.ts`, `flower-contract.ts`, `market-sale-paths.ts`, `market-system.ts`, `agronomy.ts`, `crop-completion.ts`, `crop-zone-commit.ts`, `markets.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts`, `tools/registry/logistics.ts`, `scoring.ts`.

Not run: a full-season wet-grain/flower sale ledger comparison, a bin-entry mixing sequence, and `lat check` (CLI unavailable/mount EIO). These are not claimed as probes.
