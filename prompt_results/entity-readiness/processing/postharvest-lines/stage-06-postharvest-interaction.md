# Stage 6 — Postharvest interaction

Verifies the raw lot's persisted quality feeds the batch rather than a caller label.

| Claim | Evidence | Class |
|---|---|---|
| Real raw lot required | `processHarvestLot` resolves lot by id and rejects `UNKNOWN_ID`/`INVALID_QUANTITY` (`engine/postharvest.ts:410-416`) | source-verified |
| Flower persisted quality preserved | `grade: flowerLot ? (lot.grade ?? storageQuality?.flowerQuality?.grade ?? 'florist_c') : profile.grade` (`:494-496`) | source-verified |
| Non-flower quality ignored | four profiles hard-code `grade: 'A'` (`:46,57,68,79`) — **PH-02** | source-verified |
| Caller cannot forge grade/price | tool handler `process_harvest_lot` passes only `lotId`/`lineId` (`crop-animal-expansion.ts:104-111`) | source-verified |
| Value added from source value | `valuePerKg = lot.valueCents / lotKg` (`:461`), so provenance is the raw lot's booked value | source-verified |

**Trace:** harvested inventory lot → `lotQuantityKg` → `processHarvestLot` → graded lot with persisted source value/grade → sale gate. The 7-day window (`pruneProcessedDays`) bounds capacity counters only.
**Verdict:** PARTIAL — PH-02: non-flower lots receive a fixed grade despite source quality.
