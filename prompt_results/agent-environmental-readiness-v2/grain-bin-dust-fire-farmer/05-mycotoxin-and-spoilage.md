# Stage 5 — Mycotoxin and spoilage

Question: does damp grain really spoil and dock?

## What works

- **source-verified** `drying.ts#wetBinSpoilageBu` (lines 530-557) prices spoilage from stored hours and is used by the Night shrink (`market-system.ts:602-747` → `drying.ts#grainNightShrinkLoss`), by the wet-holding clock advance (`storage-logistics.ts:796-846`), and by aeration's avoided-spoilage readout. The Night pass deducts the lost bushels from the lot.
- **source-verified** `mycotoxinRiskIndex` feeds `effectiveGradeForLot`, so a warm wet lot grades `sample` at the grain outlets at the published `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50).
- **source-verified** aeration can lower moisture and the index, and it persists `aerationEquilibriumTargetPct`, bin temperature and humidity (`storage-logistics.ts:90-111`). Drying resets the storage-loss share, moves the moisture copy and drops a stale equilibrium (`drying.ts:824-867`).
- **source-verified** a `storage_sensitive` lot spoils at 1.25× (`drying.ts:618, 750-756`).

## Gaps

- **Humid aeration can raise moisture with no wet clock, no quantity/value change and therefore no spoilage or mycotoxin risk.** See M6.
- **Heat damage is effectively unreachable for grain and inconsistent for dry beans.** The dryer air setpoint has no writer; the manual path is crop-aware (35 C for beans) while the Night controller is not. See M7.
- **The `sample` cap can replace a worse grade with a cheaper one** (H1), so a smoke-damaged lot can settle at the sample discount instead of its own.
- `WET_HOLDING_LIMIT` notices carry no `enablingTool`, and a lot's grade is not regraded for wet-bin spoilage until a mixing/storage ladder touches it; the spoilage readout and the sale grade can disagree.
- The storage observation's 25 C fallback is unlabelled in the slice even though `get_storage_status` labels it. See L7.

## Fix

- Re-arm the wet clock when aeration raises moisture above the safe ceiling (or refuse the run).
- Add a dryer setpoint action and one crop-aware heat-damage authority for both manual and Night paths.
- Make grade caps monotonic (`worstGrade`).
