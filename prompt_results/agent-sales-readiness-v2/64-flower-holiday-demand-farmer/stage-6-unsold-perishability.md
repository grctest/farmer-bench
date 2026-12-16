# Stage 6 - Unsold perishability

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (294), `#gradedLotSaleGate` (481), `#finishedGoodSaleGate` (625), `#advanceProcessingNight` (1196), `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`.

## What works

- Cut flower lots age nightly (`advanceFlowerQuality`): vase life and damage decay the grade, and the flower enterprise emits expiry notices keyed by lot.
- Finished flower goods (bouquets/wreaths) get a dated shelf life; after expiry the Night pass applies the 60% spoilage haircut with a cash-neutral write-down, and both `finishedGoodSaleGate` and `gradedLotSaleGate` block the sale (EXPIRED_PRODUCT) before cash.
- Unsold inventory is therefore not silently retained at full value: it is regraded, written down, and eventually disposed at a posted cost.

## What is broken

Raw flower bunches are not marked `spoiled` in state - quality decay lowers the grade but the lot keeps its quantity until sold or discarded; a cull-grade lot may then be refused at the only cull outlet (finding F60-1). The economic effect still exists through grade and write-downs.

## Fix

Give raw flower lots the same dated expiry/write-down path as finished goods, with a disposal outlet that accepts cull grades.
