# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Persisted result gates every sale outlet | `lotConsumptionBlock` reads `lot.residueTestResult` and returns `RESIDUE_HOLD_ACTIVE` on a failed result (`food-safety.ts:916-938`); shared by donation, neighbour, collateral, feed, slaughter, insurance, salvage (`sharedOutletLotBlock` `:980-1002`); spot (`markets-tool-sell-spot.ts:431`); forced sale (`market-channels.ts:896`); crop markets (`markets.ts:749`) | source-verified |
| Product sale gate uses real state | `residueTestAcrossLots` + per-lot `lotWithdrawalProbe` and `matchingWithdrawalActive` (`registry-livestock-sales.ts:777-816`, `markets.ts:1049-1073`); a failing result returns `RESIDUE_REJECTED`, zero cash and a once-keyed fine (`:821-909`) | source-verified |
| Positive antibiotic screen rejects milk | `herd.antibioticScreenPositive` is written only by seeded `milkScreenLivestock` (`registry-livestock.ts:3043-3124`); milk sale refuses with `ANTIBIOTIC_SCREEN_POSITIVE` (`registry-livestock-sales.ts:707-719`) and `milkOutletBlock` (`dairy-operations.ts`; sales call at `:965-980`); caller `result`/`screenResult` ignored (tool:3058-3083, 3111-3113) | source-verified |
| Withdrawal windows and clock honoured | injectable 18–28 d, feed 5–7 d, milk discard 72–96 h (`calibrated-livestock.ts:623-629`); `herdWithdrawalActive`/`lotWithdrawalClock` (`food-safety.ts:59-67`, `:122-152`); `livestockLotWithdrawalBlock` refuses a lineage-product sale inside withdrawal (`registry-livestock-sales.ts:783-795`) | source-verified |
| Traceability gate on every sale | `traceabilityComplete` requires stable id/product + origin/seed lot/processed-from/herd id (`food-safety.ts:432-455`); raw lots refuse `TRACEABILITY_INCOMPLETE` before any draw (`registry-livestock-sales.ts:759-772`); `lotConsumptionBlock` enforces the same (`:909-915`); `traceabilityLotId` labels receipts (`:477-479`) | source-verified |
| Apiary block turns on real state | `apiarySaleBlocked` reads `chemicalResidueViolation` or `honeyWithdrawalUntilTick` against the clock (`food-safety.ts:1024-1039`); `honeyTradeBlocked` is called by harvest (`registry-apiary-harvest.ts:36-58`), spot (`markets.ts:986`), neighbour/forced (`market-channels.ts:964`), bees (`bees.ts:60`) and donation (`community.ts:384`) | source-verified |
| Buyer/herd standing cannot override a screen | `getBuyerStanding` (`buyer-standing.ts:153-204`) only prices; no residue override argument is honoured; `LOT_OUTLET_OVERRIDE_KEYS`/`ignoredLotOutletArgs` (`food-safety.ts:675-694`) echo grade/hold/price keys | source-verified |
| **Advertised lab antibiotic screen is dead** | `runResidueTest` calls `residueTestOutcome` with `withdrawalActive: false` (`tool:264-271`); `WITHDRAWAL_RESIDUE_RISK=0.65` only applies when that flag is true (`food-safety.ts:241-245`, `:273-275`). A withdrawal-active lot is refused by `residueLabGate` (tool:134-177), so the tool's own draw can never create `reason:'RESIDUE'` (it can only replay one persisted by a sale-time gate, `food-safety.ts:263`); `testKind` is not read by the engine (tool:210, 244 only) | source-verified — FSL-04 |

## Complete trace

- **Public tool/action + schema:** `run_residue_test` (advertises `testKind: antibiotic-screen`), `get_residue_status`, `get_food_safety_status`, `sell_product`/`sellLivestockProduct` sale paths.
- **Registration/availability predicate:** `registry.ts:154/1054`; read tools phase `*`.
- **Handler:** `runResidueTest`; sale handlers at `registry-livestock-sales.ts:750+` and `markets.ts:1046+`; `milkScreenLivestock` for the separate positive-screen mechanism.
- **Engine mutation:** persisted residue result, standing delta on rejection (`:890-893`), NAV residue bucket (`scoring.ts:712-731`), apiary flag.
- **Scheduler/Night caller:** withdrawals/quarantine advance on tick (`tick.ts:83`); no scheduler work order for the lab.
- **Persisted state & invariants:** `residueTestResult`, apiary flag, `counterpartyStanding`; invariants at `invariants.ts:473`, `invariants-extra.ts:3187`, `invariants-livestock.ts:742`.
- **Observation/alert:** `get_residue_status` mirrors the sale draw; `get_food_safety_status` discloses withdrawal/lineage/hold; `RESIDUE_REJECTED` carries reason/risk/failing lot ids.
- **Ledger/NAV settlement:** rejection pays zero and posts a once-keyed fine (when cash permits — FSL-01); passing result gets a `+100c` NAV credit, failing result `−500c`, bucket-capped at `10,000c`.
- **Exact source symbol:** `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `#lotConsumptionBlock`, `#apiarySaleBlocked`.

## Assessment

**Fail on the advertised antibiotic-screen capability.** The sale-side enforcement is genuinely effective (real withdrawal state, shared gates at every outlet, persisted result), but the lab service's own `antibiotic-screen` test is inert: it cannot yield a positive result. The true positive-screen rejection lives in the separate `milk_screen` action. Tracked as **FSL-04 (High)**. The absence of a disposal path for a failed lot (FSL-03) is the recovery-side consequence of the same persisted-result design.
