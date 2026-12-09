# The cow farmer (dairy / beef cattle only)

## Verdict
**Playable with manual fallback.** Generic herd care plus Manual's full tool browser can run a cattle year, but dairy, reproduction depth, forage, manure and marketing are raw forms, and the herd-detail setting cannot be chosen.

## Player loop
Buy dairy, cow-calf or feedlot cattle, house or pasture them, feed a TMR/forage ration and water, breed and calve with colostrum, milk and cool (dairy) or grow and weigh (beef), run health programmes and routine procedures, handle manure, then sell milk, calves, culls or carcasses and repeat a second cycle.

## Required actions
- Orientation: `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage` (`status`), `get_profit_levers`, `get_observation`.
- Acquisition and feed: `buy_livestock` (`dairy_cow`, `beef_cow_calf`, `feedlot`), `order_input`, `manage_forage`, `manage_pasture`, `mix_tmr`.
- Reproduction: `manage_livestock` (`breed`, `parturition`, `calving`, `pregnancy_check`, `assist_birth`, `colostrum`, `cull_advice`), `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`.
- Feeding and health: `manage_livestock` (`feed`, `water`, `minerals`, `treat`, `call_vet`), `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work`, species procedures (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`).
- Milk and growth: `manage_livestock` (`collect`, `set_milking`, `dry_off`, `growth_curve`, `age_class`), `manage_dairy`, `manage_markets` (`weight`).
- Manure and compliance: `get_mmp_status`, `apply_manure`, `manage_manure`.
- Sale: `sell_product`, `process_livestock`, `send_to_processing`, `manage_livestock` (`sell`, `auction`, `processor_delivery`, `movement`).
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser. Entity pickers exist only for fields, herds, work orders, machines, workers, housings, crops and products (`observation.ts:193-212`); other id fields are omitted when optional (`schema-form.tsx:378`). The AI cockpit only launches a separate benchmark job.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Herd / health / reproduction orientation | Partial - Check a herd | Yes - health, reproduction and forage status tools | Logs only | No dairy or calving status card in Guided |
| Buy cattle | Yes - Buy animals | Partial - species literal picker does not emit the chosen value | Generic job only | No species list or cost preview |
| Feed / water | Yes | Yes | No | Ration phase, bunk and TMR cost invisible |
| TMR / minerals / forage | No | Yes - `mix_tmr`, `manage_livestock`, `manage_forage` | No | No ration panel |
| Breed / calve / colostrum / sync / embryo | Partial - Breed only | Yes - herd picker works | No | No calving calendar or colostrum reminder |
| Health programme / herd work / procedures | Partial - diagnostic | Yes | No | Vaccine, withdrawal and work-day state not surfaced |
| Milk collection / cooling / dry-off | Partial - Collect only | Yes - `manage_dairy` | No | No tank temperature, SCC or parlor prerequisite view |
| Growth / weight (beef) | No | Yes | No | No weight or ADG readout |
| Manure / MMP | No | Yes - field picker works for `apply_manure` | No | No nutrient units or storage level in the HUD |
| Pasture assignment | Partial - target field | Yes | No | No paddock rotation view |
| Sale / processing / movement | Partial - Sell | Yes - certificate and processor ids typed or hidden | Generic job only | No milk or carcass price preview |
| Housing | Yes - Build housing | Yes | No | Capacity not shown as a board |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No dairy surface: lactation stage, tank temperature, components/SCC, parlor or robotic-milker prerequisite, and dry-off date are only visible by invoking `manage_dairy` and reading the Inbox.
- No calving/colostrum surface and no reproduction calendar; `parturition`, `pregnancy_check`, `assist_birth` and `give_colostrum` are Manual-only forms.
- `realism_v1 --livestock-detail cohort|individual` cannot be chosen: the start screens expose only days and blind-seed (`GameScreen.tsx:121-124`, `PlayScreen.tsx:160-163`) and `CreateSessionRequestSchema` has no detail field (`protocol.ts:516-531`).
- `manage_forage`, `manage_pasture`, `manage_manure`, `manage_herd_work` and `manage_dairy` are not in the Guided catalog; manure and forage status never appear on the farm board.
- Movement certificates, processors and contract ids are not entity options, so some sale paths cannot be completed from the form.
- The Shop dialog is unreachable, so feed, mineral and additive product ids must be typed from memory.
- No seed, ruleset or opening-scenario choice, so a fixed-seed dairy vs beef comparison cannot be reproduced from the UI.

## Recommended UX
- Add a **Herd** detail drawer with Dairy, Beef, Health, Reproduction and Manure tabs fed by `get_herd_status`, `manage_dairy` and `get_herd_health_status`.
- Add Guided actions: Collect milk, Cool tank, Dry off, Calve/parturition, Colostrum, Pregnancy check, Forage schedule, Manure application.
- Add certificate, contract, processor and structure ids to `TurnContext` entity options.
- Show tank temperature, SCC, milk price, BCS, withdrawal and calving-due dates on the herd card.
- Add run configuration (seed, livestock detail, opening scenario) to both start screens.
- Wire the Shop and make `buy_livestock` species a catalog select.

## Priority
P2 - the cattle enterprise is broadly reachable, but dairy and reproduction depth are expert-only and the detail setting is not selectable.

## Acceptance script
1. Start a 365-day fixed-seed session with livestock detail visible in the header.
2. Buy a dairy cow; feed a TMR; water; confirm herd status shows reserves.
3. Breed, advance to calving, run parturition, give colostrum.
4. Collect milk, cool the tank, and confirm temperature and SCC in a dairy card.
5. Apply manure to a field from the Manure tab; confirm nutrient units post.
6. Sell milk and process a cull cow; confirm cash and inventory post once.
7. Repeat with a beef cow-calf herd and confirm no dairy-only fields are shown.

## Core dependencies (out of scope)
- None: `manage_forage`, `manage_dairy`, `mix_tmr`, `give_colostrum`, `manage_herd_work`, `manage_manure` and `process_livestock` are registered.
- The fixed-seed dairy/beef margin (COW-01) and the NMP enforcement-disabled disclosure (COW-04) live in `src/farmbench` and are not re-audited here.
