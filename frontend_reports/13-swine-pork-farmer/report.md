# The swine / pork farmer

## Verdict

Playable with manual fallback - Guided Farm can buy, feed, breed, treat and sell a herd, but the swine-specific growth, farrowing, disease-standstill, processor and curing steps are reachable only through the Manual tool browser.

## Player loop

Buy pigs or breeders, house them, feed a phase-appropriate ration and manage health/withdrawal, grow them on the weight curve, and sell pork through live-animal, auction, processor-delivery or on-farm curing paths. The loop repeats a grow-out cycle and must settle feed, housing, health, processing and sale costs once while keeping herd, inventory, structures, receivables and liabilities in NAV.

## Required actions

- Orientation: `get_herd_status`, `get_processor_queue`, `manage_markets` (`weight`), care-due observations, processing-slot notices
- Acquisition and housing: `buy_livestock` (swine), `order_input` (feed/minerals), `create_housing`, `move_herd`
- Feeding and growth: `manage_livestock` (`feed`, `water`, `reserves`, `growth_curve`) or `manage_water`
- Breeding and health: `manage_livestock` (`breed`, `parturition`, `colostrum`, `treat`, `report_disease`, `standstill_status`, `castrate`, `tag_id`), `manage_herd_work` (`weigh`, `drench`)
- Welfare, housing and disposal: `get_welfare_report`, housing/pasture tools, `manage_predation`
- Sale and processing: `manage_livestock` (`sell`, `auction`, `collect product=pork unit=kg`), `send_to_processing`, `sell_product` (`pork`), `process_livestock`, `build_processing_line`, `process_value_added_batch`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Herd status | Yes | Yes | Agent can call | Generic summary only; no swine weight/growth panel |
| Processor queue / slots | No | Yes | Agent can call | No processing calendar anywhere in the UI |
| Market weight report | No | Yes (`manage_markets`) | Agent can call | No market card in Guided Farm |
| Buy pigs | Yes (`buy-livestock`) | Yes | Agent can call | No swine starter preset or head-limit hint |
| Housing | Yes (`housing`) | Yes | Agent can call | No `move_herd` action in Guided |
| Feed / water | Yes | Yes | Agent can call | No ration builder or feed-conversion display |
| Growth curve / reserves | No | Yes | Agent can call | Growth state is invisible |
| Breed | Yes | Yes | Agent can call | No gestation countdown |
| Farrowing / colostrum | No | Yes | Agent can call | No litter timeline or colostrum window alert |
| Treat / disease / standstill | Partial - treat only | Yes | Agent can call | Standstill and reportable disease are not surfaced |
| Castrate / tag | No | Yes | Agent can call | Skill-gated procedures have no Guided entry |
| Welfare report | No | Yes | Agent can call | Inbox-only |
| Predation / disposal | No | Yes | Agent can call | No disposal-compounding display |
| Sell live / auction | Partial - live sale only | Yes | Agent can call | Auction path missing in Guided |
| Send to processor | No | Yes | Agent can call | No processor capacity or movement-certificate flow |
| Collect pork / sell pork | Partial - generic collect and `sell_product` | Yes | Agent can call | No lot-level pork sale view |
| Cure / value-added processing | No | Yes (`build_processing_line`, `process_value_added_batch`) | Agent can call | No curing pipeline screen |

## Critical gaps

- The swine growth loop is invisible. Guided Farm has no `growth_curve` or `reserves` action and no weight display, so a player cannot see whether the herd is on pace for a processor-accepted weight.
- Breeding is a single button. There is no gestation/farrowing timeline, no colostrum window, and no litter record; `parturition` and `colostrum` are Manual-only.
- Disease and marketing gates are hidden. `report_disease`, `standstill_status`, `get_processor_queue` and movement certificates have no UI surface, so a standstill can silently block a sale.
- The processing/curing path has no screen at all: `send_to_processing`, `process_livestock`, `build_processing_line` and `process_value_added_batch` are raw forms.
- Feed is a generic action: the four-component swine ration (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`) is not presented as a ration builder, and bunk/transition/heat effects are not shown.
- Herd entity picking works, but processor, lot and contract ids are free text in the Manual form.

## Recommended UX

- Add a swine herd panel: weight vs target, feed conversion, ration composition, bunk space, heat stress and a "next growth milestone" hint.
- Add a breeding timeline card: breed date, expected farrowing, colostrum window, litter count, wean date.
- Add a health banner for standstill/quarantine/withdrawal with the blocking sale outlets listed.
- Add a processor queue card and a curing pipeline view (raw pork lot -> line -> finished lot -> sale).
- Add a sale wizard that compares live sale, auction, processor delivery and on-farm curing with net proceeds.
- Add `move_herd` and `collect product=pork` to Guided Farm's animal group.

## Priority

P1: growth/ration panel and standstill banner. P2: processor queue and curing pipeline. P3: breeding timeline and sale wizard.

## Acceptance script

1. Open `/game`, start a farm, buy a swine herd.
2. Feed and water it from Guided Farm; confirm herd status updates.
3. Open the herd growth view; record that no weight or growth curve is shown, then read `growth_curve` from Manual.
4. Breed the herd from Guided; look for a farrowing date; record that none is shown, then run `parturition` and `colostrum` from Manual when due.
5. Report a disease and check standstill status; confirm the sale action is blocked or warned.
6. Sell the herd live; then run `send_to_processing` and inspect `get_processor_queue`.
7. Cure a batch with `build_processing_line` and `process_value_added_batch`; sell the finished pork.
8. Check NAV before and after; repeat a grow-out cycle and confirm costs settle once.

## Core dependencies (out of scope)

- The published `feedForGainKg` helper has no live caller - known F13-01 (Low).
- Processor capacity, movement-certificate issuance and value-added line catalogs are engine/catalog contracts; the UI can only surface them.
