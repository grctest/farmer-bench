# Stage 2: Storage decay

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Night passes only | `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Reachable | Stored lots with persisted quality | `lat.md/crop-operations.md#Hauling and storage` |
| Executed | `advanceStoredCropQuality` regrades and ages lots | `src/farmbench/engine/crop-quality.ts:1264` |
| Effective | Moisture, temperature, wet hours and DON drive grade and loss | same; `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Observable | Storage status publishes grain temperature and risk indexes | `lat.md/crop-operations.md#Hauling and storage` |
| Settled | Night write-down reconciles to inventory value | same |
| Repeatable | Per-lot `storedDay` clock | same |

## Trace and notes

- Decay runs on the Night cadence through the market system after grades age, and the same persisted record feeds every outlet (stage 4).
- Aeration equilibrium can only lower the mycotoxin index (`lat.md/crop-operations.md#Hauling and storage`), so the decay is monotone in that direction.

Findings: none.
