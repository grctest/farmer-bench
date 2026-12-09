# The sheep / small-ruminant farmer (wool and lamb)

## Verdict

Playable with manual fallback - the generic herd actions in Guided Farm cover feed, water, treatment, breeding and live sale, but species chores, shearing, FEC/drench, herd-work sessions and predation control exist only in the Manual tool browser.

## Player loop

Buy sheep (and optionally a guardian-dog herd), house and pasture them, then keep them fed, watered and healthy through the season. The loop is: register species detail, run hoof/parasite chores, shear once for a wool lot, drench on FEC evidence, vaccinate and trim hooves, manage predators and paddock rest, and sell wool, lamb and culls. Success is a positive margin after feed, shearing and disease control; the second shear/sale cycle is the repeatability test.

## Required actions

- Orientation: `get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation` (`status`), `get_observation`, `get_profit_levers`
- Acquisition: `buy_livestock` (sheep and aliases, `guardian_dog`), `order_input`, `manage_pasture` (`assign`/`status`/`cut`), `lease_pasture`, `create_housing`
- Registration and chores: `register_species_detail`, `perform_species_chore` (`hoof_check`, `parasite_check`, `walk_guardian_dogs`), `manage_livestock` (`feed`/`water`/`minerals`), `husbandry_task`
- Routine procedures: `manage_livestock` (`dehorn`/`castrate`/`tag_id`/`hoof_trim`/`dental`), `manage_herd_work` (`schedule`/`trim`)
- Health and shearing: `husbandry_task` (`vaccinate`, `shear`), `manage_livestock` (`treat`, `fec_test`, `drench`, `programme_status`), `manage_herd_work` (`weigh`, `drench`), `shear_wool`
- Predation and pasture: `manage_predation` (`register`/`install`/`risk`/`hygiene`/`dispose`), `check_rotation`, `graze_paddock`, `manage_forage` (`budget`/`status`)
- Sale: `sell_product` (`wool`, `lamb`), `process_livestock`, `manage_livestock` (`sell`/`auction`/`processor_delivery`), `send_to_processing`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Herd status | Yes | Yes | Agent can call | Only the generic herd summary; no species care panel |
| Buy sheep / guardian dog | Yes (`buy-livestock`) | Yes | Agent can call | Species gate exists only in the raw form; no starter-farm presets |
| Feed / water / minerals | Partial - feed and water actions; minerals only as form fields | Yes | Agent can call | No guided mineral ordering (copper-safe) flow |
| Species chores (hoof, parasite, dog walk) | No | Yes, generic form | Agent can call | No care checklist, due dates or chore attribution UI |
| Routine procedures (trim, tag, castrate) | No | Yes | Agent can call | No procedure history or skill/complication feedback |
| Shearing / wool lot | No | Yes (`shear_wool`, `husbandry_task`) | Agent can call | No shear window, wool lot or sale card |
| FEC test / drench programme | No | Yes | Agent can call | No resistance or withdrawal display |
| Herd-work sessions (weigh, drench, trim) | No | Yes | Agent can call | No session scheduling or completion view |
| Pasture assign / rotate / graze | Partial - `manage_pasture` assign/release | Yes (`check_rotation`, `graze_paddock`) | Agent can call | No paddock board or rest/residual display |
| Predation controls | No | Yes | Agent can call | Nothing surfaces predator risk or dead-stock duties |
| Welfare report | No | Yes | Agent can call | Must be read from inbox |
| Sell wool / lamb / live | Partial - live sale and generic `sell_product` | Yes | Agent can call | No processor-delivery or auction flow in Guided |
| Process / send to processing | No | Yes | Agent can call | No processing queue view |

## Critical gaps

- Guided Farm's animal vocabulary is generic (`feed`, `water`, `treat`, `collect`, `breed`, `sell`). `action-catalog.ts` has no `register_species_detail`, `perform_species_chore`, `shear_wool`, `husbandry_task`, `manage_herd_work`, `manage_predation`, `check_rotation` or `graze_paddock`, so the sheep-specific branch never appears.
- The guardian-dog herd is treated as an ordinary herd: there is no `walk_guardian_dogs` chore and no dog-to-flock attribution in the selected-entity or holdings panels.
- Health evidence (FEC counts, resistance, vaccine cold chain, withdrawal) is buried in raw tool output; the journal only shows a result code and message.
- Wool has no dedicated surface. The Guided generic `sell_product` action does not expose the wool lot, grade or shear-year gate.
- Pasture rotation is only a bare `manage_pasture` action; rest days, residual limits and stocking density are invisible unless the player reads the raw observation.
- The Shop dialog's Animals tab (which would at least link to livestock purchase) is unreachable because nothing sets `shopOpen` to true.

## Recommended UX

- Add a species workbench to the selected-herd panel driven by `get_species_status`: due chores (hoof, parasite, shear, drench), each with a one-click Guided action and a care-stamp history.
- Add a seasonal wool card: shear window, expected lot, shear-year stamp, grade and sale button.
- Add a paddock board (paddocks, rest days remaining, residual cover, stocking density) with assign/rotate/graze buttons.
- Add a predation card (risk, installed controls, hygiene tasks, dead-stock disposal) with the guardian-dog herd linked to the flock.
- Add a health-record drawer for FEC/drench/vaccine/treatment with withdrawal dates and programme status.
- Add a "Sell wool/lamb" wizard that distinguishes product, live-animal, auction and processor delivery paths.

## Priority

P1: species workbench and shearing/wool card. P2: paddock rotation board and predation card. P3: health-record drawer and sale wizard.

## Acceptance script

1. Open `/game`, start a farm, and open the herd group.
2. Buy a sheep herd; confirm it appears on the farm board and in the herd picker.
3. Feed and water it from Guided Farm; confirm the herd status changes.
4. Look for a hoof/parasite chore in Guided Farm; record that it is absent, then run `perform_species_chore` from Manual.
5. Run `shear_wool` from Manual; confirm a wool lot exists and can be sold with `sell_product`.
6. Run `check_rotation` and `graze_paddock`; confirm pasture state changes in the observation.
7. Register predation controls and run a hygiene action.
8. Process a lamb and sell the product; check NAV before and after.
9. Repeat the shear/sale cycle and confirm no duplicate wool lot was created.

## Core dependencies (out of scope)

- `shearWool` sets `woolLastShearYearIndex` but not the care fields `shearReliefActive` reads - known F12-02 (Medium).
- Guardian-dog species support and copper-safe mineral behavior are catalog/engine contracts, not frontend fixes.
- There is no sheep-specific opening preset; the standard opening is the only starting farm.
