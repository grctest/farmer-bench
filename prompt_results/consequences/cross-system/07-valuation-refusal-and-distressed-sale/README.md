# Consequence audit 07 - valuation, refusal and distressed sale

## Scope
Buyer-side valuation and refusal across every outlet: a degraded or encumbered asset/lot meets a buyer gate, is refused, downgraded or discounted, and settles at distressed value rather than escaping through a weaker outlet.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
The valuation core is sound and single-sourced: the engine quote is authoritative and a lot's booked value is only a cost basis (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`), grades come from one table (`src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` with `#DEFAULT_GRADE_DISCOUNT` for unknown or `_downgraded` labels), the animal gate is one code set (`src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`), the elevator ticket is keyed for replay (`src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`), and pledged assets are blocked (`src/farmbench/engine/lender.ts#lienSaleGuard`). The buyer-default cascade, however, is only half-wired: markers are read by deferred-pay settlement and observation and cleared by an appeal, but no public workflow writes one, so buyer nonpayment cannot happen end-to-end.

## Technical-support result
Sound in the sampled paths; no crash or unbalanced ledger found.

## Economic result
Partially sound: default risk is modelled on the read side but cannot be triggered.

## Coverage caveats
Outlet-by-outlet sampling; no runtime replay.
