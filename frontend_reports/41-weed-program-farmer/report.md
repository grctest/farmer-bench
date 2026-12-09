# The weed-program farmer

## Verdict
**Playable with manual fallback.** Guided Farm covers the generic crop chores (scout, spray, till, tillage, plant, harvest), but resistance-aware weed control - mechanical weed work orders, order activation, scouting history and mode rotation - exists only in the Manual tool browser.

## Player loop
- Scout each field for weeds; read seedbank, herbicide carryover, spray history and resistance before the next pass.
- Choose chemistry (rotating mode of action, correct rate and tank mix), mechanical control (weeder/hoe), or a tillage/rotation break.
- Queue the operation as a work order, activate it with a capable machine and operator, and confirm completion.
- Respect label windows (growth stage, rate, wind, rainfast, PHI/REI) and recover non-destructively from a rejection.
- Harvest, grade, sell, and carry the seedbank/resistance state into the next season.

## Required actions
- Read and scout: `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history`, `get_observation`.
- Chemistry: `spray_field` (mode, rate, tank mix), `activate_work_order` when the spray is queued.
- Mechanical: `start_work_order operation=weed tool=weeder|hoe`, `activate_work_order`.
- Tillage and rotation: `set_tillage_system`, `start_work_order operation=till`, `plant_field`.
- Settlement: `harvest_field`, `sell_product`, `sell_spot`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Field status, seedbank, resistance | Yes - "Check a field", output in Journal Inbox | Yes | Generic run only | Plain text only; no seedbank or resistance panel |
| Weed scouting | Partial - "Scout a field" (`scout_field`) | Yes - `scout_field_visit focus=weed` | Generic run only | No weed focus or scouting history in Guided |
| Spray with mode rotation | Partial - `spray_field`; only required args shown | Yes - full schema incl. mode, rate, tank mix | Generic run only | Mode streak and resistance are not surfaced; optional args are hidden in Guided |
| Mechanical weed pass | No | Yes - `start_work_order operation=weed` | Generic run only | No weed-tool action in the Guided catalog |
| Activate a queued order | No | Yes - work-order picker exists | Generic run only | Guided tillage leaves the order inactive |
| Tillage and rotation | Yes - `till`, `tillage`, `plant` | Yes | Generic run only | No rotation-diversity or weed-pressure readout |
| Label windows | Partial - rejection message only | Yes - buffer and override fields | Generic run only | No PHI/REI/wind card before committing |
| Harvest and sell | Yes - harvest, sell product | Yes - plus `sell_spot` | Generic run only | Spot channels are Manual-only |
| Advance the clock | Yes - Finish phase / Next day | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided has no weed-specific work order: `start_work_order` is fixed to `operation: till` (src/_astro/src/game/action-catalog.ts:52-61), and `activate_work_order` is not in the catalog at all, so a Guided player cannot run a weeder/hoe pass or activate a queued tillage order.
- Guided spray hides strategic optional fields (mode, rate, tank mix) because action inputs come only from required schema keys plus hard-coded extras (src/_astro/src/game/action-catalog.ts:576-593); mode rotation is the persona's core and cannot be expressed.
- No surface tracks seedbank, herbicide carryover, same-mode streak or resistance state; `get_field_status` and `get_scouting_history` output only lands in the Journal Inbox as truncated text (src/_elysia/app/src/sessions/manager.ts:828-861).
- Manual entity options cover field, herd, work order, machine, worker, housing, crop and product (src/_astro/src/islands/PlayScreen.tsx:239-274); inventory lots and any other id outside that set have no picker and must be retyped from Inbox output.
- The Shop dialog is mounted but unreachable - nothing ever sets `shopOpen` true (src/_astro/src/islands/GameScreen.tsx:112, 760-769) - so seed and chemical purchases have no guided flow.
- Session creation exposes no seed or opening scenario, so this persona cannot be reproduced exactly from the UI.

## Recommended UX
- Add Guided chores **Cultivate weeds** (`start_work_order operation=weed` with a tool select) and **Activate work order** (work-order picker); keep `till` as its own chore.
- Add an optional-fields disclosure to the action dialog for strategic schema keys (mode, rate, tank mix, buffer, supervisor override) instead of rendering only required keys.
- Add an **Agronomy** card: per-field seedbank trend, last mode and same-mode streak, carryover days, resistance flag, last scout summary, with Spray / Cultivate / Scout buttons per row.
- Render `get_scouting_history` as a table (date, weeds, pressure, recommendation) rather than Inbox prose, and keep a per-field history that survives Inbox trimming.
- Wire the Shop trigger (or remove the dead dialog) and add seed/chemical purchasing there.
- Add seed and opening-scenario fields to New Farm and Play session creation.

## Priority
P2 - Guided already covers the generic crop chores; a weed work-order action, an activation step and a resistance card would complete the persona without any new core tools.

## Acceptance script
1. Start a Manual session on a fixed seed; confirm field, machine, worker and work-order pickers in the tool browser.
2. Call `scout_field_visit focus=weed` and `get_scouting_history`; confirm weed pressure, resistance and history appear in the Inbox.
3. `spray_field` with a chosen mode, then read `get_field_status` and confirm the mode is recorded.
4. `start_work_order operation=weed tool=weeder`, then `activate_work_order` with the returned order id; confirm seedbank changes after completion.
5. `set_tillage_system`, `start_work_order operation=till`, plant, harvest, sell.
6. Open Guided Farm: confirm spray/scout/till/tillage exist, no weed-tool or activation chore exists, and the spray dialog has no mode field.
7. Confirm the Shop dialog cannot be opened from any button.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`spray_field`, `start_work_order`, `activate_work_order`, `scout_field_visit`, `get_scouting_history`, `set_tillage_system`); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: M-41-1 (Medium) - `weedCompletionCharges` suppresses a pass charge when any ledger memo merely contains `(<order.id>)`.
