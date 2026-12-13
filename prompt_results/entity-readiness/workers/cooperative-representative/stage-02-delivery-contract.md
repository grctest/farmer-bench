# Stage 02 - Delivery contract, safety gates, premium and default (stages 5, 7, 9, 10)

Evidence class: **source-verified**; runtime behaviour not re-probed.
Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 5 - Task assignment, review and delegation

**Verdict: partially functional.**

- `deliver_to_coop` (`registry/community.ts:505-873`) resolves the lot from state
  (`UNKNOWN_LOT`), rejects non-bushel units (`VALIDATION_ERROR`), bounds bushels
  to the lot (`INSUFFICIENT_INVENTORY`), requires membership
  (`PRECONDITION_FAILED`, enabling `join_coop`), re-checks the counterparty kind,
  buyer suspension, the shared food-safety sale block, severe moisture, slot
  capacity and a positive quote before any mutation.
- Rejections return the unchanged state (`state` is returned directly on every
  early branch); a rejected delivery cannot move inventory or mint a premium.
- Premium truth is engine-owned: `premiumPct` comes from the catalog channel
  (`:679-681`) and caller `premium/price/standing` keys are reported as ignored
  (`:548-553`). Aliases `lotId/lot_id`, `bushels/quantity` are read by
  `stringArgAny`/`numberArg`.
- Gap: the tool's own description says it "consumes a same-day co-op delivery
  booking" (`:498-503`), but `booking` is optional: when no single booking covers
  the bushels, `clearanceBu = 0` and the delivery still settles
  (`:654-663`). Capacity is checked against booked bushels only, so an unbooked
  truck is accepted. COOP-M1.
- Gap: no `ORG_OWNER_ID`/acting-as authority check exists on this tool (the
  `donate` tool has one); any caller of the dispatcher can commit the farm's
  grain. This mirrors most sale tools, so it is reported as a scope note rather
  than a co-op-specific finding.

## Stage 7 - Safety and compliance analogue: delivery and food-safety gates

**Verdict: fully functional.**

- `neighbourSaleBlock` is called before pricing (`registry/community.ts:583-597`), reusing the shared state-derived
  `lotConsumptionBlock` (`engine/food-safety.ts`) for hold, residue,
  traceability and soundness. The same block is used by neighbour sales and
  donations, so the co-op has no private bypass.
- Moisture: the grain-handling profile's `elevator_severe_moisture_pct` is a hard
  rejection (`ELEVATOR_REJECTED`, enabling `manage_storage`/`dry_batch`,
  `:600-620`); above the drying gate, `elevatorScaleShrink` and
  `elevatorDryingFeeCents` are applied to the settlement ticket (`:690-720`).
- Grade truth: `spotQuoteForLot` (`engine/markets.ts:852`) derives grade from the
  lot; a refused/zero-priced lot returns `INVALID_SALE` before the sale
  (`:663-668`). A sample-grade (mycotoxin-suspect) lot settles at the elevator
  authoritative quote, not the co-op price, inside `sellSpotLot`
  (`engine/markets.ts:1031-1038`).
- A rejected lot never becomes cash: every gate returns the input state.

## Stage 9 - Specific duties: grain delivery, premium and default

**Verdict: partially functional.**

- Delivery: real inventory consumption and cash settlement via `sellSpotLot`
  (`registry/community.ts:723-735`); patronage is split at
  `PATRONAGE_CASH_PCT` and posted to `coop_patronage` with `coop_equity`
  (`:742-770`); `deliveredBushels` and `patronizedBushels` both advance by the
  conforming bushels (`:805-820`), so the year-end patronage pass
  (`finance/transfers-night.ts:62-190`) cannot pay the same bushels twice.
- Premium: paid only when the neighbour band is friendly or better and only on
  conforming (post-shrink) bushels; 2% of the graded quote.
- Default: the only co-op delivery consequence is the generic delivery-window
  miss (`applyDeliveryWindowMisses`, `engine/market-system.ts:1026-1139`): an
  8 c/bu cash penalty, a standing hit in the delivery store, and a
  `delivery_miss:<buyer>` marker. There is no co-op-specific default event: no
  equity write-down, no membership suspension, no patronage forfeiture and no
  change to the premium gate. A shortfall is therefore a buyer-window penalty,
  not a co-op default. COOP-M4.
- The marker is recoverable: a later booked delivery clears it
  (`:655-663`) and the daysLate input then drives the standing delta.
- Observability: `get_upcoming_obligations` lists `coop_capital_call` items
  (`finance/obligations-night.ts:60`); the alert map names
  `coop_capital_call`/`pay_coop_call` (`observe-alerts.ts:3847-3849`).

## Stage 10 - Interaction with the elevator, buyer and neighbour co-op state

**Verdict: partially functional.**

- `buildSettlementTicket` is shared: `deliver_to_coop` prices with it
  (`registry/community.ts:717-721`) and the elevator settlement path uses the
  same function with grade-haircut, certification and dockage lines
  (`registry/logistics.ts:1970-1985`). Co-op settlement is not a second ticket
  implementation.
- Hauling to `coop_contract` through `schedule_delivery` + `haul_load` +
  `settle_elevator` is fully supported (`logistics.ts:1310-1420,1545+`) and
  prices the channel's 2% premium through `rankHaulDestinations`
  (`logistics.ts:443-530`). It uses the 6,000 bu/day receiving band from
  `receiving.json`, while `deliver_to_coop` uses the channel's 4,000 units/day
  (`registry/community.ts:620-624`). Same buyer, two capacities. COOP-M3.
- Grain settled through the haul/elevator path does **not** update
  `deliveredBushels`/`patronizedBushels` or co-op equity, so the same buyer pays
  patronage on one path and not the other. Patronage is only credited by
  `deliver_to_coop`.
- `npc-prairie` never receives the member's terms: it is a competitor catalog
  entry with no standing record and `counterpartyKind` classifies it
  `npc_farm`; it is never a delivery destination in the receiving bands.
