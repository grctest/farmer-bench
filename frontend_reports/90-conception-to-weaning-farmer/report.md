# The conception-to-weaning farmer

## Verdict
**Needs core work** - reproduction reads and the sync/colostrum tools are reachable through More tools, but weaning is still absent from the advertised `manage_livestock` action enum, the non-curated `manage_livestock` actions (assist birth, parturition, reserves, growth curve) are not in More tools, and no reproduction dashboard exists.

## Player loop
- Orient: species, age, condition, health, feed/water, breeding status, gestation day, calving risk, neonatal state.
- Condition the herd into breeding, then breed naturally or via timed AI/sync protocol.
- Track gestation, cover dystocia at calving, hit the two-day colostrum window, and wean the maximum live calves.
- Sell or process weaned stock through the gated outlets.
- Compare managed versus neglected reproduction under the same seed.

## Required actions
- Reads/orientation: `get_herd_status`, `get_observation`, `manage_livestock action=inspect`, `growth_curve`, `reserves`.
- Conception: `manage_livestock action=breed` (natural/AI), `schedule_sync_protocol`, `get_advanced_reproduction_status`.
- Calving/neonatal: `manage_livestock action=assist_birth` (jack/vet/section), `give_colostrum` (or `manage_livestock action=colostrum`), minerals, shelter.
- Weaning/sale: `manage_livestock action=wean` (handler exists), `manage_livestock action=sell`, `sell_product`, `send_to_processing`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Herd status | Yes | Yes | Partial | No gestation/calving detail |
| Inspect/reserves/growth curve | No | Yes (action select) | Partial | `manage_livestock` is covered only by curated chores in Guided |
| Breed | Yes (fixed action) | Yes | Partial | Guided cannot pick method/semen/sire |
| Sync protocol | Partial (More tools) | Yes | Partial | No protocol calendar |
| Assist birth | No | Yes (in action enum) | Partial | No assist-window alert |
| Colostrum | Partial (More tools `give_colostrum`) | Yes (`give_colostrum`; action enum) | Partial | No countdown or newborn list |
| Wean | No | No | Partial | `wean` handler exists but is not in the action enum/description |
| Sell/process | Yes (`manage_livestock sell`) | Yes | Partial | Sale gates only in result text |
| Reproduction dashboard | No | No | Partial | No due dates, risk, newborn state |

## Critical gaps
1. **Weaning is not exposed.** `MANAGE_LIVESTOCK_ACTIONS` (`src/farmbench/tools/livestock/registry-livestock.ts:3496-3527`) and the tool description do not list `wean`/`wean_calves`, even though follow-up handlers exist and the fallback key surface admits a `wean` argument. The Manual `action` control is an enum derived from the description, so the player cannot select weaning; Guided has no wean action either.
2. **No reproduction dashboard.** Gestation day, due date, calving risk, assist window, colostrum countdown, newborn calves, and weaning readiness are not rendered anywhere. They appear only in `get_herd_status`/observation prose.
3. **Guided breeding is a fixed action.** It sends `action=breed` with no method, semen/tank, sire, technician, or gestation input; the rich schema is Manual-only.
4. **No assist-birth prompt.** `assist_birth` is Manual-only with no alert when the final-week assist window opens; More tools does not add it because `manage_livestock` is already covered by curated chores (`action-catalog.ts:624-640`).
5. **No colostrum workflow.** `give_colostrum` is reachable through More tools, but the two-day window, litres/calves units, reserve consumption, and missed-calf accounting are invisible in Guided.
6. **No BCS/reserves/growth display.** The condition-to-conception and calf-growth reads are Manual-only actions buried in the `manage_livestock` action list.
7. **Sale gates are opaque.** Standstill, quarantine, withdrawal, movement certificate, deadstock, head-count, and price authority appear only as rejection text.

## Recommended UX
- Add a **Reproduction card** to Guided: breeding herd, days bred, due date, calving risk, assist window with Jack/Vet/Section buttons, newborns with colostrum countdown and Feed action, and weaning readiness with a Wean button.
- Add a sync-protocol scheduler row with the published AI date.
- Surface BCS trend and reserves beside the breeding action.
- Extend the Guided breed dialog with method, semen/tank, sire, and technician.
- Expose the rest of `manage_livestock` as an action browser, or add the missing actions as chores.
- Show sale-gate status before the sell action.

## Priority
**P0 for the wean action (core)**, then **P1** for the reproduction card. The chain is strong until the last stage, where the UI simply has no wean control.

## Acceptance script
1. Start Guided Farm; confirm the animal chores include breed/feed/water/treat/collect/sell but no assist birth or wean; confirm sync and `give_colostrum` appear only in More tools.
2. In Manual, breed a herd, then run `manage_livestock action=inspect`, `reserves`, and `growth_curve`.
3. Run `schedule_sync_protocol`; advance to the AI date and check `get_advanced_reproduction_status`.
4. At calving, run `manage_livestock action=assist_birth` with each method and then `give_colostrum`.
5. Attempt to wean: the `action` dropdown has no `wean` option; only the handler supports it.
6. Sell the herd via Guided `sell` and read the gate text.

## Core dependencies (out of scope)
- **Advertise weaning:** add `wean`/`wean_calves` to `MANAGE_LIVESTOCK_ACTIONS` (and the tool description) so the existing follow-up handler is selectable; a Guided "Wean" chore can follow.
- Known core issue from the scenario notes (not a frontend fix): C-01 `mortalityCheck` is a compatibility stub with no caller; live neonatal mortality runs through `dailyMortality`/`colostrumMortalityInputs`.

## Post-pass update
- **What changed since the first pass:** More tools reaches `schedule_sync_protocol`, `get_advanced_reproduction_status` and `give_colostrum`, Records/entity pickers supply herd ids, and both creation forms accept a seed. **The verdict did not move**: wean is still not selectable, the remaining `manage_livestock` actions are still Manual-only, and there is no reproduction board.
- **What still blocks it:** *Frontend-fixable:* reproduction card, assist/colostrum prompts, breed-dialog fields, a `manage_livestock` action browser, pre-sale gate status. *Core dependencies:* `wean` in the action enum, C-01 mortality ownership, and gestation/calving observation detail.
