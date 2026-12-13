# Stage 6 - Premium settlement

Persona sells only when the welfare gate pays. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Price multiplier | `livestock-welfare.ts#welfarePremiumMultiplier` (`77-93`) | 0.9-1.08 continuous |
| Buyer standard | `#WELFARE_MINIMUM_STANDARD` (`24`), `#meetsMinimumStandard` (`215`), `#farmMeetsWelfareStandard` (`286-288`) | canonical floor from `livestock-constants.ts` |
| Processor floor | `livestock-processing.ts#DELIVERY_WELFARE_FLOOR` (`481`) = the same canonical floor; applied at `973-974,1132-1133` | hard gate |
| Direct sale | `registry-livestock.ts:2794-2801` | welfare multiplier applied |
| Auction | `registry-livestock-depth.ts:410-416` | welfare multiplier applied |
| Processor delivery | `registry-livestock-depth.ts:596-620,880-900` | farm-compliant reported, delivery floor enforced |
| `sell_product` | `registry-livestock-sales.ts:421-448,793-801,930-960` | milk/egg gates |
| Certification | `certifications.ts:406` uses `farmMeetsWelfareStandard` | certification application gate |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| One score, one multiplier | report and price use the same `herdWelfare` score | pass | `livestock-welfare.ts:215-216`, `2794-2795` | source-verified |
| Premium band | multiplier rises only above 65 and caps at +8% | pass | `77-93` | source-verified |
| Below-standard gate | below the minimum the multiplier is 0.9..1.0, not a refusal | **fail as a gate** - a `cruel` herd still sells at 0.9 on direct/auction (WP-04) | `79-84` | source-verified |
| Processor floor | hard refusal below the floor | pass | `livestock-processing.ts:973-974` | source-verified |
| Outlet parity | same floor on every outlet | **fail** - only processor delivery enforces the floor (the prompt's "do not assume `farmMeetsWelfareStandard` gates every outlet" is confirmed) | cited above | source-verified |
| Cash vs receivable | direct sale pays cash; processing books a receivable collected on pickup | pass | sale handlers | source-verified
| Head/inventory removal | sold head and value removed once | pass | `removeHeadAndValue`, `livestockSaleBookValueEntries` | source-verified |
| Sale gate parity | `livestockSaleGate` on sell/auction/processing/product | pass | `livestock-sale-gate.ts:476-...` | source-verified |

## Trace

1. `welfarePremiumMultiplier(score)` returns a discount curve below the minimum (`0.9 + score/min*0.1`, so 0.9 at 0 and 1.0 at the minimum) and a premium curve above it (`1 + max(0,(score-65)/35)*0.08`, capped at 1.08).
2. Direct sale multiplies the settled cull price by that multiplier; auction multiplies the graded base; both then pass through the sale gate and head/value removal.
3. Processor delivery calls `processorDeliveryAcceptance` with the herd welfare score; below `DELIVERY_WELFARE_FLOOR` (the same canonical minimum) the delivery is rejected and a welfare violation is recorded.
4. `sell_product` gates milk on withdrawal/SCC and eggs on shell/housing grade; the welfare multiplier applies where the outlet prices live product.
5. Certification applications require `farmMeetsWelfareStandard`, which requires every herd to clear the minimum.

## Notes

- The same score yields a discount (not a block) at the ring or direct, while the processor refuses - three different consequences from one index.
- `farmWelfare.averageScore` can be high while `belowStandardCount > 0`; anything that reports the average without the count can suggest a compliant farm when it is not.
