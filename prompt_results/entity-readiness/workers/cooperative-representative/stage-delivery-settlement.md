# Stages 5, 7, 9, 10: delivery, safety gates, premium/default, elevator parity

## Evidence matrix

| Stage | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 Task review | `deliver_to_coop{lotId,bushels,actingAs?}` | community, `M/A/E`; membership; lot in `bu` | `registry/community.ts:500-853` | inventory reduced by `sellSpotLot` | n/a | lot quantity; `marketSalePaths`; `funds['delivery_miss:coop_contract']` | `UNKNOWN_LOT`, `INSUFFICIENT_INVENTORY`, `PRECONDITION_FAILED`, `WRONG_COUNTERPARTY`, `SLOT_FULL` | cash posted once | `community.ts:494-559`; `buyer-standing.ts:148-155` | source-verified |
| 7 Safety/compliance | same | same | `neighbourSaleBlock` + moisture gate | none on reject | n/a | lot holds/residue/grade | code + `enablingTool` | none on reject | `community.ts:388-462`; `registry/community.ts:572-613` | source-verified |
| 9 Premium/default | same + `file_complaint` | same | premium at band; missed-window standing delta | standing delta, premium | default/failure | `neighbour.standing`, `coop_contract` rep | `premiumPct`, `premiumEligible`, `daysLate` | premium into sale price | `registry/community.ts:647-674,768-775`; `coop-system.ts:195-275` | source-verified |
| 10 Elevator parity | `buildSettlementTicket` | shared helper | `settle_elevator`, `deliver_to_coop` | n/a | n/a | ticket lines | ticket in data | net to cash | `elevator.ts:916-1015`; `registry/community.ts:704-709`; `logistics.ts:1930-1942` | source-verified |

## Trace

- `deliver_to_coop` validates the lot (exists, unit `bu`, positive bushels within quantity),
  membership, counterparty class and buyer blacklist, then the shared food-safety gate
  (`neighbourSaleBlock`), the severe-moisture gate, receiving capacity and the co-op quote
  (`registry/community.ts:510-674`).
- The premium is applied only when the co-op neighbour band is at least `friendly`
  (`registry/community.ts:664-674`). Caller `standing`, `premium` and `price` keys are ignored and
  echoed in `ignoredArgs` (`registry/community.ts:544-549`).
- Settlement reuses `buildSettlementTicket` with moisture shrink and drying fee
  (`registry/community.ts:704-709`); the cash/equity patronage split follows
  (`:726-767`). No caller premium reaches the price: the price is `spotQuoteForLot(..., 'coop_contract')`
  times the catalog premium.
- A rejected delivery returns before any mutation, so inventory and cash are untouched and no premium
  is minted.
- Default penalties are published (equity write-down, -10 standing, debt marker) and a defaulted
  member does not silently recover: the standing hit is not reversed by `pay_coop_call`
  (`finance.ts:2247-2325`).
- Parity: both outlets build their ticket with the same `buildSettlementTicket` and both apply the
  shared `assertLotSaleable`/`neighbourSaleBlock` moisture-grade truth. The co-op path additionally
  applies the channel premium from the catalog, not from a caller (see finding COOP-M2 for the
  booking bypass).
