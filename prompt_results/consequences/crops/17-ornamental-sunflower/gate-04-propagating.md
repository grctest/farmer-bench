# Gate 04 — Propagating (ornamental sunflower)

Failure reaches the hive contract, the sclerotinia rotation group, adjacent fields, cooler capacity, the cutting crew, florist headroom, and other held lots through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Unpaid/failed hive lowers pollination sensitivity through the bee path | `src/farmbench/engine/bees.ts` (`sunflower_flowers: fs25_boosted` sensitivity row) |
| Registration/availability | Bloom spraying with foraging colonies prices bee-hazard loss | `src/farmbench/engine/crop-completion-harvest.ts` (`beeHazardYieldFactor`, `activePollinationContractColonyIds`) |
| Handler | Rotation group shared with oilseed sunflower and dry bean | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`sunflower_flowers: sclerotinia`) |
| Engine mutation | Generic rotation factor compounds succession pressure (×0.08 per unit pressure) | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` via `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Scheduler/Night caller | Settled sclerotinia timing/grade gate is oilseed-only | MISSING — `src/farmbench/engine/crop-quality.ts` sclerotinia branch and `src/farmbench/engine/crop-completion-harvest.ts` disease branch cover only `dry_bean`/`sunflower`; see F-SF-01 |
| Persisted state | Cooler contention forces later lots into failed-holding state | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (`COOLER_FULL_CODE`); `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` |
| Observation/alert | Failed-holding lots settle as cull at florist outlet | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`flowerLotHoldingFailed` → `cull`) |
| Recovery action | Cutting crew hours booked per crop-year-cut key couple labour capacity | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/flower-contract.ts#flowerCutHoursForAcres` |
| Buyer/disposal gate | Florist headroom shared across lots; leftovers marked cull | `src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (leftover → `cull`) |
| Ledger/NAV settlement | Spread costs (hive, labour, cooler, cull value loss) post to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partial — rotation timing gate does not propagate to ornamentals; all other spread paths live.

Evidence class: source-verified (gap item: source-verified absence of a caller).
