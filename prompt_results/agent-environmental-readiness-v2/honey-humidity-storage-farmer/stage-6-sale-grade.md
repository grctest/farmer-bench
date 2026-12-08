# Stage 6 — Sale and grade

Does storage quality change realized price through the buyer channel?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | Honey sale path in `manage_livestock`/market tooling. |
| Registration/availability | Reachable | `registry-livestock-sales.ts`. |
| Handler | Live | `buyerChannelGate` call `src/farmbench/tools/livestock/registry-livestock-sales.ts:1004`. |
| Engine mutation | Live | Lot grade/value settled to cash. |
| Scheduler/Night caller | Live | Sale action. |
| Persisted state/invariants | Live | Buyer standing and residue history (`registry-livestock-sales.ts:1626-1668`). |
| Observation/alert | Live | Grade and standing fields. |
| Ledger/NAV | Live | Sale proceeds. |

## Per-stage trace

- `buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts:963-985`) blocks a `suspended` seller, caps saleable quantity by channel capacity, and returns the price multiplier. The band premium table is `BUYER_BAND_PREMIUM_PCT` (`:463-...`).
- Sale uses the engine quote, not caller price; caller `honeyGrade` can only lower the grade (`registry-livestock-sales.ts:194-206`, `:416`).
- Residue history and settled contracts drive standing (`:1626-1668`), so a storage downgrade lowers the multiplier and a residue violation can suspend the channel.

## Notes

- Storage quality changes realized price via grade → price multiplier → channel gate. No gap found in settlement.
- Correction (enhancement pass): the harvest lot does apply the full stored quality, not only crystallization: `harvestApiaryHoney` computes `storageQualityForEntry` with `apiaryStorageQuality` and includes the stored grades and price multipliers in the lot grade/value (`registry-apiary-harvest.ts:248-284`). `honeyGrade` itself still has no temperature/humidity input; see [F35-03](findings-and-fixes.md).
