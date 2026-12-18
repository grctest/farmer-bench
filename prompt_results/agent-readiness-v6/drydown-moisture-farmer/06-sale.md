# Stage 6 — Sale (`settle_elevator`, `sell_spot`, specialty/direct outlets)

Verdict: **Partially functional** — both outlets derive price/grade from persisted lot truth and share severe-moisture rejection with `dry_batch` recovery, but two outlet-parity gaps exist: `sell_spot` re-bills drying already paid (F-02) and does not apply co-storage contagion that `settle_elevator` applies (F-03).

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · evidence class **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `tools/registry/logistics.ts#logisticsToolEntries` → `settle_elevator` (order ~28, `'M/A/E'`); `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` → `sell_spot` (markets, `'M/A/E'`); specialty/direct via `markets-specialty.ts`, `market-channels.ts`. | source-verified |
| Reachable | Pass | `settle_elevator` requires a hauled lot at elevator, no lien block, no replay, passing `assertLotSaleable`; `sell_spot` requires a saleable crop/grade and checks buyer standing, delivery and advice references. | source-verified |
| Executed | Pass | `sellSpotLot` (`markets.ts#sellSpotLot`) and `buildSettlementTicket` (`elevator.ts#buildSettlementTicket`) post balanced ledger entries; ticket replay key `elevatorSettlementTicketId`; `sell_spot` reuses `settledLotPriceCents`. | source-verified |
| Effective | **Fail** | Severe-moisture refusal and grade gates share lot truth, but `sell_spot` computes `dryingFeeCents` without crediting `dryingFeePaidCents` while `settle_elevator` does (`logistics.ts:1646–1663`); and `sell_spot` grades via `settlementGradeCapForLot` with a projection that omits `coStoredMateRiskIndexes`, while `settle_elevator` calls `effectiveGradeForLot(lot)` which applies co-storage contagion. | source-verified |
| Observable/recoverable | Pass | `ELEVATOR_REJECTED` carries `enablingTool: manage_storage`, `action: dry_batch`, `targetMoisturePct`; `ALREADY_SETTLED` on replay; `NOT_AT_ELEVATOR` names `haul_load`; `CROP_QUALITY_REFUSED`, `NO_CONTRACT` with enabling tools; ticket reconciliation rows. | source-verified |
| Settled/durable | Pass | `postLedgerEntry` balanced `cash`/`crop_sales`; inventory lot consumed; `assertLedgerBalanced` and state invariants; NAV reads cash + remaining inventory once. | source-verified |
| Repeatable/economical | Pass (mechanical) | One posting per ticket via `elevatorSettlementTicketId` + `ALREADY_SETTLED` guard; caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` ignored at `settle_elevator` (echoed `ignoredArgs`); advice refs bounded by `ADVICE_SALE_PRICE_CAP_BPS`. Persona profitability not established. | source-verified |

## Complete trace

- **Public tool/action + schema.** `settle_elevator{lotId|ticketId, inspect?}` — caller price/basis/premium ignored; `sell_spot{crop, lotId, quantity, priceCentsPerBu?, dest?, signalRef?, scheduleHaul?, enforceDelivery?}`; `sell_direct`/`settle_specialty_contract` for specialty channels. Severe-moisture refusal is identical in both (`elevator.ts#assertLotSaleable`, used at `logistics.ts:1473`, `market-channels.ts:826`, `markets-specialty.ts:928`, and re-implemented with the same gate at `markets-tool-sell-spot.ts:505–530`).
- **Registration/availability.** `logisticsToolEntries`/`sellSpotToolEntries` orders; `TOOL_REGISTRY` unique names; phase `'M/A/E'`; sale tools admitted without domain prereqs.
- **Handler.** `settle_elevator` replay guard → `assertLotSaleable` → `lienSaleStatusForLot` → delivery gate → ticket build; `sell_spot` resolves dest quote → severe gate → drying/shrink preview → grade cap → `settledLotPriceCents` → `sellSpotLot` → standing/friction.
- **Engine mutation.** `elevator.ts#buildSettlementTicket`, `#elevatorSettlementTicketId`, `#elevatorMoistureDisposition`, `#assertLotSaleable`; `market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`, `#saleRefusalFor`, `#cropShareReservedQuantity`, `#haulReservedQuantity`; `markets.ts#sellSpotLot`, `#marketPriceUnit`; `lender.ts#lienSaleStatusForLot`, `#lienSaleGuard`; `drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`, `#mycotoxinRiskContextForLot`; `crop-quality.ts#settlementGradeCapForLot`, `#cropQualityRefusal`.
- **Scheduler/Night caller.** Night `applyDeliveryWindowMisses`, `settleLimitOrdersNight`, `settleDueForwardContracts`, co-storage stamp run in `createMarketSystem` before/alongside sale fills; limit-order fills use the same grade/drying gates.
- **Persisted state/invariants.** `state.elevator.settlements[]` replay rows, `state.inventory` lot consumption/grade, `programsState.applications` liens, `buyer standing`, `dryingFeePaidCents`, `coStoredMateRiskIndexes`; ledger balance invariant.
- **Observation/alert.** `ELEVATOR_REJECTED` recovery payload, `ALREADY_SETTLED`, `NOT_AT_ELEVATOR`, `CROP_QUALITY_REFUSED`, buyer-standing blocks, ticket line items (gross/paid bushels, drying, shrink, grade, mycotoxin, fees).
- **Ledger/NAV settlement.** Balanced `crop_sales`/`inventory` or `cash` postings; `recordBuyerSale` standing; NAV cash + inventory updated once; `terminalSettlementPosting` only on forced basis.
- **Exact source symbols.** As listed above; plus `buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock`; `market-advice.ts#adviceSalePriceMultiplier`, `#ADVICE_SALE_PRICE_CAP_BPS`.

## Parity findings

1. **Drying credit (F-02).** `settle_elevator` subtracts `lot.dryingFeePaidCents` from the raw elevator drying fee; `sell_spot` does not. A partially dried lot still above the gate pays the fee twice at spot but once at elevator.
2. **Co-storage contagion (F-03).** `settle_elevator` grades with `effectiveGradeForLot`, which composes `coStoredMycotoxinRisk(ownRisk, lot.coStoredMateRiskIndexes)`. `sell_spot` grades with `settlementGradeCapForLot` on a projection without `coStoredMateRiskIndexes`, and `lotQualityPricingInputs` does not carry them either. A lot that samples at the elevator can pass at spot.
3. **Shared gates that do work.** Severe-moisture rejection, buyer lien guard, NO_CONTRACT/UNSELLABLE/CROP_QUALITY_REFUSED, NO_CONTRACT, caller-price rejection, and once-per-ticket posting are shared across outlets.

No runtime probe was run; F-02/F-03 are source-derived from the two handler bodies.
