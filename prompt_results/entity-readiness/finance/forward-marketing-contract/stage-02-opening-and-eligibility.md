# Stage 02 — Opening and eligibility

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Published eligibility/capacity gates | `tools/registry/markets.ts#sign_marketing_contract` (`369-428`), catalog `delivery_slots` check at `417-427` | Unknown crop → rejection; unsupported buyer slot → `VALIDATION_ERROR` naming buyer | S |
| Cash once / unique id / dates | `engine/marketing-contracts.ts#signForwardContract` at `635-733` (CA `marketing-channels.md#Forward contracts`); `ForwardMarketingContract.id`, `deliveryDay`, `deliveryYearIndex` (`markets.ts:156-171`) | One contract record with state-derived price and delivery; no second ledger post at signing for plain forward | S |
| Rejected opening posts nothing | `markets.ts:373-445` early returns | Original `state` returned on every rejection | S |

## Complete trace

- **Tool / action / schema**: `sign_marketing_contract` reads `crop`, `buyer`, `qty`/`quantity`, `deliveryDay`/`delivery_day`, `deliverySlot`, `type`, `basis`/`basisCentsPerUnit`, `floor`/`floorPriceCentsPerUnit`, `capacityBu`, `maxMoisturePct`, `paymentDay`.
- **Handler**: `markets.ts:369-488`; variant set is closed to `forward|deferred_pay|hta|basis|min_price` (`428-436`).
- **Engine mutation**: `signForwardContract` clamps caller floors/spreads to `calibrated-finance.ts#FORWARD_TERM_BANDS` and reports ignored arguments (CA `marketing-channels.md`).
- **Scheduler / Night caller**: delivery via `market-system.ts#applyDeliveryWindowMisses` and collections via `marketing-contracts.ts#settleDueCollections` (CA `marketing-channels.md`).
- **Persisted state / invariants**: `state.market.contracts` with `status`/`deliveredQuantity`/`shortfallQuantity` checked by the invariant hub.
- **Observation / recovery**: `get_contract_terms` enabling tool `roll_forward_contract` / `cancel_forward_contract` (`quotes.ts:665,678`); validation errors are specific.
- **Ledger / NAV**: settlement posts once at delivery/settlement (stage 03); no cash at opening for plain forward.
- **Evidence class**: S/CA; no runtime probe.
