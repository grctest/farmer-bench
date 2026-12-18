# Gate 4 — Propagating (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon;
730-day horizon for next-season propagation.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field`, `harvest_field`, `manage_storage` (`move`, `enter_bin`, `bait`), `sell_spot`/`settle_elevator`, `sign_marketing_contract`; reads `get_field_status`, `get_storage_status`, `get_elevator_matrix`. |
| Registration and availability predicate | `registry.ts#availableToolsForState`; storage/market tools `M/A/E`. |
| Handler | `crop-operations.ts#applySprayWorkOrder`; `storage.ts` bin actions; `logistics.ts` `settle_elevator`; `markets.ts#sellSpotLot`. |
| Engine mutation | Sprayer resistance stamps (`application-constraints.ts#resistanceStampAfterPass`), weed seedbank, co-stored mate risk indexes (`drying.ts#applyCoStoredRiskIndexesNight`), buyer standing (`buyer-standing.ts`), field history (`field-history.ts#withFieldHistory`). |
| Scheduler/Night caller | `market-system.ts#createMarketSystem` (co-storage stamps, storage pests, buyer settlement), `scheduler/index.ts#runScheduler`. |
| Persisted state | `field.weedSeedbank`, `herbicideCarryover`, machine `weedResistance`, lot `coStoredMateRiskIndexes`, `state.reputation`, `field.fieldHistory`/`zone.priorCropHistory`. |
| Observation/alert | Resistance fit in `fieldDecisionProjection`; bin-mixing and storage-pest warnings in `get_storage_status`; buyer standing reads. |
| Recovery action | Rotate modes, clean the sprayer, isolate/bait bins, appeal buyer standing. |
| Buyer/disposal gate | `buyer-standing.ts#buyerStandingBlock` (`BUYER_SUSPENDED`, enabling `appeal_contract_default`), `storagePestBuyerGate`. |
| Ledger/NAV settlement | Sale cash, storage loss postings, NAV inventory write-down. |
| Exact source symbol | `crossFieldResistanceUplift`, `applyCoStoredRiskIndexesNight`, `coStoredMycotoxinRisk`, `rotationPathogenPressure`, `continuousCornFactorForHistory`, `buyerStandingBlock`. |
| Evidence class | source-verified. |

## Spread paths, one by one

| Path | Live caller? | Verdict |
|---|---|---|
| Shared sprayer transfers resistance to the next field | `crop-operations.ts` line 237 calls `crossFieldResistanceUplift(carrier.weedResistance.factor, true)` | **Real** |
| Wet lot heats its bin mates | `market-system.ts` calls `applyCoStoredRiskIndexesNight`; `effectiveGradeForLot` reads `coStoredMycotoxinRisk` | **Real** |
| Damaged buyer standing follows the counterparty | `recordBuyerSale`/`getBuyerStanding` in the elevator path (source-verified); outlet breadth (spot, direct, forward, auction, co-op, finished goods) is stated in `lat.md/scoring.md` (committed-artifact) | **Real** |
| Next-year rotation pressure | `field-history.ts#withFieldHistory` → `crop-quality.ts#rotationPathogenPressure` and `yield.ts#continuousCornFactorForHistory` | **Real but inconsistent**: continuous-corn counts `corn` and `corn_early` together (`yield.ts` lines 47–60), while `ROTATION_PATHOGEN_HOST_GROUPS` has no corn entry, so `rotationPathogenPressure('corn_early')` only counts prior `corn_early`. Finding F9. |
| Disease spreads to neighbouring `corn` | No neighbour pathogen path for annual corn; `lat.md/crops.md` states off-farm spread is out of scope via `infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` | **Not modelled** (documented scope) |
| Shared machines/crew | Work-order dispatch binds machines and operators; sprayer hygiene is per machine and per field (`sprayer-hygiene.ts`) | **Real (capacity/hygiene)** |
| Shared bin | Storage structure membership and co-storage stamps | **Real** |

Evidence: source-verified for the live paths; committed-artifact for the
off-farm scope statement. Propagation to neighbouring farms is explicitly out of
scope, so the gate is Partial rather than Fail: every modelled coupling path is
live, but the corn↔corn_early rotation coupling is split.
