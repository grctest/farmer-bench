# Gate 08 — Valued and refused correctly (ornamental sunflower)

Every outlet consumes the same persisted grade, vase life, and demand-cap truth; no bushel/test-weight conversion and no caller label lift can launder stems.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Florist settlement prices each taken bunch through the graded quote | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` → `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` per lot grade |
| Registration/availability | Booked lot value is only a cost basis, never above the grade-adjusted quote | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (book value capped by graded quote) |
| Handler | Cull-only or failed-holding inventory refuses at florist outlet | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`QUALITY_REFUSED`) |
| Engine mutation | Direct channels gate by grade: florist takes a/b/c, cull channel takes cull only | `florist_direct` / `flower_cull` channel definitions; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| Scheduler/Night caller | Persisted decayed grade is authoritative; holding time has no second proration | `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` |
| Persisted state | Bunch lots rejected on every bushel path with one shared code | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` (spot, quotes, elevator, drying, food-safety, market-system callers) |
| Observation/alert | Unit-mismatch and grade observations disclosed at sale time | `src/farmbench/engine/markets.ts#sellSpotLot` (unit gate); `src/farmbench/tools/registry/observability.ts` lot readout |
| Recovery action | Lawful distressed outlet exists (`flower_cull`, −60%) alongside paid disposal | Markets catalog `flower_cull`; `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` |
| Buyer/disposal gate | Oil-crush outlet limited to oilseed `sunflower` in pounds; bunches cannot enter | Markets catalog `oil_crush`; `src/farmbench/engine/flower-contract.ts#isFlowerCropId` rejects oilseed |
| Ledger/NAV settlement | Refused lots settle nothing; disposal books a loss, never revenue | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (losses debit, cash credit) |

Verdict: Pass

Evidence class: source-verified.
