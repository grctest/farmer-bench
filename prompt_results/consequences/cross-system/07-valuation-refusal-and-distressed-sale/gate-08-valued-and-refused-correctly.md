# Gate 8 — Valued and refused correctly

Every outlet consumes the same grade, condition, withdrawal, quarantine, safety and standing truth; refusal codes surface as domain refusals, not harness faults. Evidence class: **source-verified**.

## Mandatory cases

| Case | Verdict | Evidence and exact symbols |
|---|---|---|
| Grade downgrade at spot / elevator / specialty / processing | **Pass** | `qualityAdjustedPriceCents` applies the canonical table at all grain outlets (`market-sale-paths.ts:398-406`); unknown and `_downgraded` labels fall to `DEFAULT_GRADE_DISCOUNT` 0.05 (`grade-discounts.ts:73`; `elevator.ts:319-326`); processing outlets price `gradeMultiplier` (`livestock-processing.ts:1096`, `markets.ts:1665-1685`). `settledLotPriceCents` also overrides the caller label from lot truth: DON ≥ reject risk → `sample`, malting below 95% germination → `feed`, bruise caps, severe moisture → `sample` (`market-sale-paths.ts:509-520`). |
| Withdrawal / quarantine, including a diseased cow at processing and auction | **Pass** | `livestockSaleGate` checks clinical sickness, arrival standstill, disease quarantine, material-vector episodes, HPAI zone, withdrawal, deadstock and certificate in a fixed order (`livestock-sale-gate.ts:476-760`). Callers: `markets.ts:1505` (`send_to_processing`), `registry-livestock-sales.ts:421,1404`, `registry-livestock-depth.ts:284,528`, `registry-livestock.ts:2648`, `animal-care.ts:1263` (cull). `processorDeliveryAcceptance` re-checks welfare/weight/slot (`livestock-processing.ts:964-1024`). |
| Buyer suspension before quote | **Pass** | `buyerStandingBlock` returns `BUYER_SUSPENDED` with an enabling tool before pricing in spot (`markets-tool-sell-spot.ts:203-217, 326-337`), elevator (`logistics.ts:1554-1566`), direct channels (`market-channels.ts:489`), processor (`markets.ts:1401-1408`), negotiation (`advanced-systems.ts:719`), forward delivery (`marketing-contracts.ts:1099`) and co-op delivery (`community.ts:571`). No path accepts a caller score. |
| Unit mismatch | **Pass** | `bushelOnlyLotBlock`/`bushelOnlyCropBlock` refuse ornamental bunches with `NON_BUSHEL_LOT` and `BUSHEL_ONLY_UNIT` at spot (`markets-tool-sell-spot.ts:140-153`), elevator/specialty/channels through `assertLotSaleable` (`elevator.ts:465-477`), futures/limit/drying (`market-system.ts:1525,1697,2016`; `drying.ts:796,2155`) and insurance (`sharedOutletLotBlock` bushel-settling outlets). |
| Caller override | **Pass** | `settle_elevator` computes from state and echoes `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu`/`inspect` in `ignoredArgs` (`logistics.ts:1589-1592, 2089-2094`); `sell_spot` rejects caller price keys with `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:249-261`); `send_to_processing` echoes caller weight/grade/capacity keys (`markets.ts:1698-1708`). |
| Distressed timing | **Pass with economic caveat** | Terminal settlement uses `terminalSettlementPayout` on the forced basis with `FORCED_LIQUIDATION_HAIRCUTS`; `terminalLiquidationBeatsHolding` is the published no-gaming proof; post-bankruptcy mutation is blocked by the dispatcher. No year-rollover path upgrades a grade or clears a default (gate 5). The economic caveat: haircut magnitudes are provisional, and no separate live distressed-buyer market exists — the forced mark is the only distressed price. |
| Collateral | **Partial** | Guarded at spot, elevator, direct, specialty, machinery auction, structures, leases, manure, perennial blocks, contracts, power export, machinery sale. **Missing** at donation and at livestock-product sale (F07-04), contradicting the documented claim in `lender.ts:891-900` that donation asks the query. |
| Duplicate settlement | **Pass** | Elevator: state-derived `elevatorSettlementTicketId` plus persisted settlement rows, checked before lot lookup (`logistics.ts:1447-1473`). Auction: listing status flips to `sold` and the machine is removed (`machinery-auction.ts:147-163, 310-325`). Custom work: `customWorkCompletionKey`/`isCustomWorkSettled`. Processor: `processorSlotLedgerKey`. |

## Cross-cutting cases

| Case | Verdict | Evidence |
|---|---|---|
| Held/quarantined lot refused at **every** outlet | **Fail (partial)** | Spot, direct channels, donation, insurance, fish and milk outlets consume `lotConsumptionBlock`/`sharedOutletLotBlock`. `settle_elevator` and speciality settlement do not (F07-02, F07-03). |
| Refusal cannot be erased by naming a different lot | **Fail** | An unknown `lotId` on `sell_spot` is treated as absent, so the hold gate runs on nothing and `sellSpot` sells the first matching lot (F07-01). |
| Reputation applied once per sale | **Fail** | `settledLotPriceCents` applies `reputationPriceMultiplier`, then `applyReputationTermsToSettlement` applies `reputationTermsMultiplier` to the same elevator sale (F07-05). Other outlets apply one. |
| Refusals are domain codes, not harness faults | **Pass** | Emitted codes (`ELEVATOR_REJECTED`, `BUYER_SUSPENDED`, `NON_BUSHEL_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, `WITHDRAWAL_ACTIVE`, `QUARANTINE_BLOCK`, `UNSOUND_LOT`, `ALREADY_SETTLED`) are handler literals registered through `DOMAIN_REJECTION_CODES`/`TOOL_RESULT_CODES` (`tool-codes.ts`). |

## Verdict

Gate 8 does **not** fully pass. Grade, withdrawal, buyer, unit, caller and duplicate truths are correctly shared; the hold gate and lien guard have outlet holes, and standing is applied twice at the elevator.
