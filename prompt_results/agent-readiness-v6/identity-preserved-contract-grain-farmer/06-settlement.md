# Stage 6 - Settlement

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `settle_specialty_contract` registered; spot/elevator/direct alternatives registered |
| Reachable | Pass - signed contract, real lot id, bounded quantity |
| Executed | Pass (source) - handler resolves contract + lot and settles |
| Effective | Pass (source) - premium or failed-lot discount from engine gates |
| Observable/recoverable | Pass - `enablingTool` for missing contract/document |
| Settled/durable | Pass (source) - cash/inventory posted once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| IP premium is `quantityBu x premium`, capped at 500 c/bu | `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents`; `src/farmbench/engine/market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU` | SV |
| Failed lots settle at commodity less 40 c/bu | `#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` | SV |
| Settlement clamps caller discount to 40 c/bu | `#clampSpecialtyDiscountCents`, `#MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` | SV |
| Malting contract price pays only on spec | `#maltingBarleySettlementCents` | SV |
| Contamination downgrade falls to the default grade discount | `#contaminationDowngrade`; `src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT` | SV |
| Spot settlement is engine-priced | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | SV |
| Every crop outlet shares lien and unit gates | `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | SV |

## Trace

- Tools: `settle_specialty_contract` (M/A/E); `sell_spot` (E); `settle_elevator` (M/A/E); `sell_direct` (M/A/E).
- Availability: signed contract; matching lot; delivery window.
- Handler/engine mutation: removes/reduces lot, posts crop-sales cash, may create receivable for deferred terms.
- Scheduler/Night: market-system delivery-window misses at Night (`#applyDeliveryWindowMisses`).
- Persisted state/invariants: contract status rules validated by the invariant hub (forward/deferred status).
- Observation: named delivery deadline; contract default notices.
- Ledger/NAV: one posting per ticket; receivables in NAV.
- Rejection/recovery: caller price/grade overrides ignored; wrong unit redirected.

## Notes

The no-lot `settle_elevator` calculator is not a sale. Scale shrink counts against revenue only.
