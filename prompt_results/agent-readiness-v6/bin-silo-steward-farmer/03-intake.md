# Stage 3 — Intake

Tools: `store_grain` (storage.ts:1806-2126, order 26, M/A/E) and `manage_storage action=move` (:1796-1798 → moveStorageLot :1333-1525) → engine transferGrainLot (storage-logistics.ts:898-944) / binMixingDecision (:1144-1187).

| Element | Fresh store_grain | Transfer (store_grain stored-lot path / move) |
|---|---|---|
| Gates | Lot+structure exist; failed structure → STRUCTURE_FAILED enabling repair_infrastructure_asset (:1831-1842); grainHandling profile required (GRAIN_HANDLING_PROFILE_UNAVAILABLE :1844-1855); handling_class grain/oilseed + unit bu or oilseed lb→bu conversion (:1856-1880); capacityUnit bu; positive quantity; capacity via storageCapacityAvailable else UNSAFE_STORAGE + work-order block (:1996-2012); moisture finiteness throw; **binMixingDecision spread → BIN_MOISTURE_SPREAD (:2031-2048)**; wet-holding clock stamped from profile min hours if above safe max (:2049-2101) | store_grain transfer (:1937-1994): capacity check only, then transferGrainLot or oilseed map — **no mixing, no failed, no profile recheck**. moveStorageLot: rootMoveResult branch, capacityUnit bu, capacity check with overflowHaul plan (:1407-1453), transferGrainLot — **no mixing/failed/profile checks** |
| Executed | Sets storageStructureId + wetHoldingClock; occupiedBu accounting converts oilseed lb | transferGrainLot rechecks capacity by raw quantity sum (throws RangeError if over — handler pre-checks for move, store path pre-checks lotBushels but transferGrainLot sums raw quantities incl. oilseed lb vs bu capacity), clears coStored stamps in both bins (:921-943). Move with mates posts once-keyed isolation cost (:1460-1524) |
| Duplicate/idempotent | Same structure → OK no-op with occupancy (:1924-1936); move same → OK moved:false (:1382-1400) | Same |
| Night caller | Night shrink prices spread via binMixingSpreadPct (market-system.ts:521-529) — so bypass is priced, not free, but not rejected | Same |
| Persisted | lot.storageStructureId, wetHolding* | Same + stamps cleared |
| Observation | UNSAFE_STORAGE carries capacityShortfall + storageCapacityWorkOrderBlock; BIN_MOISTURE_SPREAD carries spreadPct/residents | Overflow carries ranked haul destinations |
| Ledger/NAV | No charge at intake; isolation cost on move if mate indexes present | Same |
| file:symbol | storage.ts store_grain/moveStorageLot; storage-logistics.ts#transferGrainLot/#binMixingDecision/#storageCapacityAvailable:754/#rootQuantityCwt:142 |
| Evidence | source-verified |
| **Gate verdict** | **Fail (Effective/Reachable parity)** — H-42-1 (new numbering in this audit; not historical H-42-1): two intake paths enforce different gates; wet-into-dry and into-failed-bin transfers succeed via move/store-transfer where fresh intake rejects |
