# Stage 2 - Opening and eligibility

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Public tool and schema

- `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts`, order 37, domain
  `markets`, phase `M/A/E`, action `sign_contract`).
- Accepted keys include `crop`, `buyer|buyerId`, `qty|quantity`, `deliveryDay|delivery_day`,
  `deliverySlot|delivery_slot`, `type`, `basisCentsPerUnit|basis`, `floorPriceCentsPerUnit|floor`,
  `capacityBu|capacity`, `maxMoisturePct|maxMoisture|max_moisture_pct`, `paymentDay|payment_day`,
  `signalRef`.

## Gates checked

1. The crop must exist in the catalog and have a `base_price` profile.
2. The buyer must be a catalog market channel that offers that crop (or `*`).
3. The delivery slot must be one the channel supports and must be `morning` or `afternoon`.
4. The type must be one of the five variants; explicit caller prices are rejected.
5. `signalRef` is accepted only for basis contracts, and not together with a caller basis.
6. A basis/HTA signal must be fresh and for the contracted crop
   (`adviceBasisLockDecision`, `adviceHtaDecision`).
7. `signForwardContract` validates: non-empty crop/buyer/unit, unit not `acre`, quantity
   finite > 0, integer cents, delivery day 1..365, slot enum, deferred payment day 1..365
   and after delivery, blacklisted buyer refused (`BUYER_BLACKLISTED` with appeal tool), a
   positive engine spot quote (`NO_MARKET_QUOTE`), bounded basis/floor, notional positive and
   safe.
8. Capacity: if `capacityBu` is supplied, it must be finite > 0 and quantity must not exceed
   it (`CAPACITY_EXCEEDED`).
9. Min-price contracts charge the floor premium/service fee once from cash
   (`INSUFFICIENT_FUNDS` before posting).

A rejected opening posts nothing: all validations precede the optional min-price fee posting
and the contract append; the fee is posted only after its cash check.

## Unique id

`FWD-<year>-<day>-<contracts.length+1 padded 4>`. Contracts are never removed from
`MarketState.contracts` (settled/defaulted/relieved/cancelled rows are mapped in place and the
array is only appended or mapped), so the length is monotonic and ids stay unique.
Source-verified.

## Capacity finding

`capacityBu` is caller-supplied and optional. There is no catalog buyer-capacity authority on
this path: an agent can omit the cap (no gate at all) or declare its own. See FWD-07.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Tool registered once, M/A/E | `registry/markets.ts` `sign_marketing_contract` | source-verified |
| Catalog crop/channel/slot gates | handler lines 431-491 | source-verified |
| Engine-priced terms, caller price rejected | handler 492-510; `signForwardContract` 533-609 | source-verified |
| Rejection before posting | `signForwardContract` ordering | source-verified |
| Capacity is caller-supplied | handler 577, 595-597; `SignForwardContractInput.capacityBu` | source-verified |
| Ids are unique while contracts are retained | id construction; no removal sites | source-verified |

## Verdict

Partially functional: the opening path is gated and engine-priced with unique ids and no
posting on rejection, but the capacity gate is not independent of the caller (FWD-07).
