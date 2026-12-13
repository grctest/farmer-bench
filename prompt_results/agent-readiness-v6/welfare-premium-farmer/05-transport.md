# Stage 5 - Transport

Persona transports gently. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Outlet | Source | Transport inputs |
| --- | --- | --- |
| `manage_livestock action=sell` | `registry-livestock.ts#sellLivestock` (`2720-...`) | `transport`/`transportCondition`, `transportHours`/`hours` |
| `manage_livestock action=auction` | `registry-livestock-depth.ts:268-...` | same caller values, validated `346-358` |
| `manage_livestock action=processor_delivery` | `registry-livestock-depth.ts:...` -> `processorTransportSettlement` | condition/hours |
| `cull_livestock` | `registry/animal-care.ts:...` (`1060-1085`) | transport |
| `send_to_processing` | `registry/markets.ts:1386-...` | processor pickup |
| Transport math | `src/farmbench/engine/livestock-welfare.ts#transportWelfare` (`331-377`) | pure |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | every outlet registered and reachable | pass | entries above | source-verified |
| Inputs | caller condition/hours validated as a closed set | pass (`standard|careful|poor`, finite hours) | `registry-livestock-depth.ts:346-358` | source-verified |
| Authority | condition/hours derived from destination distance | **fail** - they are caller-supplied on sell/auction/cull; only the sale gate distance is engine-derived elsewhere (WP-06) | `transportWelfare` inputs | source-verified |
| Effective | transport score drives payout multiplier, shrink and mortality | pass | `341-376` | source-verified |
| Effective | mortality head removed from the herd | pass on `sell` (`netHeadRemoved`); auction removes only sold head because the payout already prices mortality | `registry-livestock.ts:2910-2919` | source-verified |
| Effective | welfare violation recorded on bad transport | **fail** for auction - `transport.violation` is computed but never recorded, unlike sell/cull/processor (WP-05) | `registry-livestock-depth.ts:419-470` vs `registry-livestock.ts:2927-2929` | source-verified |
| Effective | processor rejects a welfare floor breach | pass | `processorDeliveryAcceptance` (`livestock-processing.ts:973-974`) | source-verified |
| Observable | transport score/condition/hours returned | pass | outlet data |
| No double shrink | shrink priced once inside the multiplier | pass | `registry-livestock.ts:2912-2919` | source-verified |

## Trace

1. **sell.** Reads `transportCondition` (default standard) and `transportHours` (default 4), calls `transportWelfare({condition, hours, head, welfareScore})`, then prices `revenue * (1 - commission) * payoutMultiplier`. Transport mortality head is removed from the herd in addition to the sold head. A transport violation records a welfare violation before removal.
2. **auction.** Validates the same inputs, calls `transportWelfare`, and passes `transportPayoutMultiplier` into `auctionSale`. The sale ladder applies shrink and mortality through the multiplier; only the sold head leave and no violation is recorded.
3. **processor delivery.** `processorTransportSettlement` computes the transport outcome; a welfare violation records a violation and the delivery is rejected when the processor floor or transport score fails (`livestock-processing.ts:961-990`).
4. **cull / send_to_processing.** The same transport helper applies; violations are recorded on the cull path.
5. The transport score is `baseScore - max(0, hours-4)*2.5`, so long journeys dominate the penalty regardless of condition; condition 'careful' adds a 1.02 price multiplier.

## Notes

- A caller can declare 'careful' and 0 hours for a better price; no outlet derives hours from the actual destination distance for live-animal sale.
- Mortality/shrink from transport is a price effect, not an extra head loss beyond the sold head, except on `sell` where `mortalityHead` is also removed.
