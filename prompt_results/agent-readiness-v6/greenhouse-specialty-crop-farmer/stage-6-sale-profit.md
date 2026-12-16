# Stage 6 - Sale and profit

Goal: direct/spot/specialty/forward sales with channel acceptance, standing/capacity, certification or identity gates, delivery windows and receivables; then whether a fixed-seed cycle repays structure/line capital and energy.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sell_spot`, `sign_specialty_contract`, `settle_specialty_contract`, `sign_marketing_contract` | committed-artifact |
| Reachable | pass | needs a graded lot and a channel with capacity | committed-artifact |
| Executed | pass | `settledLotPriceCents` prices the lot; `directCapacityRemaining` caps volume; `resolveCertificationSale` pays a premium only when records are complete | committed-artifact |
| Effective | pass | caller prices ignored; certification/identity gates shared by all crop outlets | committed-artifact |
| Observable / recoverable | pass | refusal codes and enabling tools; standing deltas on delivery | committed-artifact |
| Settled / durable | pass | receivables collected via `settleDueCollections`; one posting per sale | committed-artifact |
| Repeatable / economical | **not verifiable** | no fixed-seed protected-cultivation margin; structure + line capital and nightly energy repayment are unproven | committed-artifact |

## Trace

- Tools: `sell_direct`, `sell_spot`, `sign_specialty_contract`, `settle_specialty_contract`, `sign_marketing_contract`.
- Owner symbols: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`; `src/farmbench/engine/certifications.ts#resolveCertificationSale`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`.
- Ledger/NAV: cash/receivable, inventory down, structure NAV.

## Findings

- **GRH-01 (High)** no fixed-seed protected-cultivation margin; capital payback unproven.
