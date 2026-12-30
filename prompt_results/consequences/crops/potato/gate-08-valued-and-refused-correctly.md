# Gate 8 — Valued and refused correctly

**Verdict: Partially functional (source-verified).** Lot grade, blight, bruise
and storability reach `GRADE_DISCOUNTS` → `settledLotPriceCents` →
`buildSettlementTicket` on every sale path. The specialty outlet refusal matrix
runs only on `settle_specialty_contract` (F7), and post-harvest grading can
upgrade a sample lot to `A` (F2).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `sell_spot` · `sell_direct` · `settle_specialty_contract` · `process_harvest_lot` · `donate_produce` · `force_sale_livestock` |
| Registration/availability predicate | `TOOL_REGISTRY`; `sell_direct` requires channel supporting crop; `settle_specialty_contract` phase `M/A/E` |
| Handler | `sellSpot`, `sellDirect`, `settleSpecialtyContract`, `processHarvestLot`, `disposeRefusedLot` |
| Engine mutation | `lotQualityPricingInputs`, `settledLotPriceCents`, `potatoOutletGradeDecision`, `rootStorageSettlementDock`, `postharvestProduceGrade` |
| Scheduler/Night caller | `scheduler/index.ts`; `tick.ts#runTick` |
| Persisted state | `lot.grade`, `lot.bruisePct`, `lot.storageQuality`, `state.finance.cashCents`, `state.market.receivables`, `state.ledger` |
| Observation/alert | `contractFallback`; `rootHoldingAlerts`; `get_market_status` |
| Recovery action | `process_harvest_lot`, `configure_root_store`, `donate_produce` |
| Buyer/disposal gate | `potatoOutletGradeDecision` (`processor`: US1 pay / US2 discount / sample refuse; `food_hub` & `direct_csa`: US1/US2 pay, sample discount), `CONTRACT_SALE_STRICT_CROPS`, `CONTRACT_FALLBACK_FACTOR` (0.8) |
| Ledger/NAV settlement | `postLedgerEntry`, `computeNav`, `forcedLiquidationNav` |
| Exact source symbol + evidence class | `engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents`, `#potatoOutletGradeDecision`, `#rootStorageSettlementDock`, `engine/elevator.ts#buildSettlementTicket`, `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `#CONTRACT_GATED_CROPS`, `#contractSettlementMode` — **source-verified** |

## Evidence

- **Discounts** — `GRADE_DISCOUNTS` = US No. 1 0, US No. 2 0.02, sample 0.15,
  `A` 0, feed 0.12. **source-verified.**
- **Bruise / storage dock** — `settledLotPriceCents`: bruise ≥ 25 downgrades
  US No. 1/No. 2 → sample; bruise ≥ 10 downgrades US No. 1 → US No. 2;
  `rootStorageSettlementDock = max(storageLossPct, conditionDock + cellarRotPct/100)`
  capped at 0.6; payable is the minimum of book value and the grade-adjusted
  quote. **source-verified.**
- **Outlet matrix** — `potatoOutletGradeDecision`:
  - `processor`: US No. 1 pay, US No. 2 discount, sample refuse;
  - `food_hub` / `direct_csa`: US No. 1 & No. 2 pay, sample discount;
  - unknown outlet: refuse.
  It is enforced in `settle_specialty_contract` (refusal `UNACCEPTED_GRADE`);
  `cropQualitySaleOverlay` is advisory only. **source-verified.**
- **Contract gating** — `CONTRACT_GATED_CROPS` includes potato;
  `contractSettlementMode('potato', hasOpenContract)` returns `spot_fallback`
  0.8 without a contract. `CONTRACT_SALE_STRICT_CROPS` = {potato, pumpkin} makes
  `sell_spot` refuse `NO_CONTRACT` for potato without a forward contract.
  **source-verified.**
- **Settlement ticket** — `buildSettlementTicket` is grain-bushel oriented and
  is not a potato path; potato settles through market-sale-paths and
  `postLedgerEntry`. **source-verified.**

## Gaps

- **F7:** the outlet refusal matrix is not consulted on generic channels
  (`sell_direct` to `food_hub`/`direct_csa` does not apply the potato outlet
  matrix), so a sample lot can be sold on a generic channel at only the 15 %
  `GRADE_DISCOUNTS` haircut.
- **F2:** `process_harvest_lot` sets `grade: 'A'` and `GRADE_DISCOUNTS['A'] = 0`,
  which can erase the sample/US No. 2 discount on generic channels.
- **F4:** a signed `ware_potato` specialty contract lives in
  `signedSpecialtyContracts`, not `state.market.contracts`, so
  `hasOpenContractForCrop` does not see it and the 0.8 harvest fallback stands.
