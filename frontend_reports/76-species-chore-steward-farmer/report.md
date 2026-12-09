# The species-chore steward farmer

## Verdict

Playable with manual fallback - species registration and chore tools exist in the session surface, but Guided Farm has none of them, and its generic collect action cannot produce saleable eggs, so chores must be driven from Manual.

## Player loop

Register species detail for each poultry, small-ruminant and guardian-dog herd, perform due chores on their intervals (brooder, litter, eggs, hoof, parasite, dog walks), watch litter/brooder/egg/health effects, and answer neglect alerts. Predation controls are a separate opt-in. Repeat daily and weekly through the season.

## Required actions

- Orientation: `get_species_status`, `get_herd_status`, `get_welfare_report`, `get_observation`
- Registration: `register_species_detail` (`herd_id`)
- Chores: `perform_species_chore` (`herd_id`, `choreId`, optional `operatorId`)
- Predation: `manage_predation`, `install_wildlife_control`, `get_wildlife_status`
- Poultry: `manage_poultry`, `get_apiary_quality` (not for eggs), egg sale via `sell_product`
- Enabling: `buy_livestock` (poultry, guardian_dog), `create_housing`, `hire_worker`, `manage_workforce`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Species status | No | Yes | Automated | No due-chore list or interval display |
| Register species detail | No | Yes, herd picker exists | Automated | No registration badge on herd tiles |
| Brooder chore | No | Yes | Automated | `choreId` is free text with no enum or picker |
| Litter chore | No | Yes | Automated | Litter condition not shown |
| Collect eggs chore | No | Yes | Automated | Guided `collect` cannot pass product/unit; chore egg units are not linked to a saleable lot |
| Hoof / parasite check | No | Yes | Automated | No per-chore interval or cost preview |
| Walk guardian dogs | No | Yes | Automated | Dog herd must be bought and the walk effect is not shown |
| Predation control | No | Yes | Automated | No predation risk card |
| Welfare / care stamps | No | Yes | Automated | Effects are not surfaced after the chore |
| Buy poultry / dog | Yes | Yes | Automated | Species enum comes from `ANIMAL_IDS`; no working-dog cap hint |

## Critical gaps

- The Guided catalog has no `register_species_detail`, `perform_species_chore`, `get_species_status`, `manage_predation` or wildlife entry. Poultry and dog chores are invisible in the default mode.
- `choreId` is a free-text field in Manual. `perform_species_chore`'s fallback schema includes `choreId`/`chore`, but there is no enum, picker or helper list; the player must know `check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, `walk_guardian_dogs`, `mortality_pickup`.
- Chore effects are not shown. Litter condition, brooder temperature, egg units, care stamps and health deltas live in tool output; no card or badge consumes them.
- Due chores are not surfaced outside `get_species_status`; `speciesChoreAlerts` reaches the player only as generic alerts, with no chore chip.
- Predation is a separate opt-in with its own tools; the UI gives no indication that a dog walk and a predator control are different systems.
- The Guided collect shortcut submits `{action:'collect', herd_id}` without product/unit, so it cannot harvest eggs even though eggs are the persona's main output.
- No seed input in either human form; the AI cockpit cannot be configured with this chore policy.

## Recommended UX

- Add a Species chores card per eligible herd: species detail registered?, due chores with interval/cost/next-due, and a Perform button per chore.
- Render `choreId` as an enum select with human labels and species-compatible filtering.
- Show litter condition, brooder temperature, egg units and care/welfare stamps on the herd tile and card.
- Add a Predation panel: risk, installed controls, guardian dogs, and the walk effect.
- Fix the generic collect action (product/unit) so eggs become a saleable lot.

## Priority

P1: species chore card plus `choreId` select. P2: chore-effect display and egg collection. P3: predation panel and seed input.

## Acceptance script

1. Start a farm with a layer herd (or buy poultry) and open Manual.
2. Run `register_species_detail` on the herd; confirm success and repeat-registration rejection.
3. Run `get_species_status`; confirm due chores and intervals are listed.
4. Perform `check_brooder`, `manage_litter` and `collect_eggs`; confirm cash/labour posts and effects persist.
5. Buy a guardian dog and perform `walk_guardian_dogs`; confirm the walk records and check whether predation risk changes.
6. Inspect `get_welfare_report`; confirm care stamps reach welfare.
7. Repeat one interval cycle. Record that no chore is reachable from Guided Farm.

## Core dependencies (out of scope)

- F1 remains open: the `performSpeciesChore` walk writes a `guardian_dog` control that `predationRisk` filters out; only `assignedGuardianReduction` consumes the walk.
- Whether `advanceSpeciesChoresNight` has an owner-only and hired-crew caller is a core scheduling question.
- Chore intervals, costs and effects are engine rules.
