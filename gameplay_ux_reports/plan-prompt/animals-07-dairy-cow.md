# Dairy cow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-07-dairy-cow.md` against the current FarmBench dashboard.

## Verdict

Partially supported - dairy actions exist (`manage_dairy`, milking collect, TMR feed, breeding, sell) and the herd observation already carries tank temperature and lactation day, but no dairy screen or tank widget renders any of it.

## What the prompt asks for

- Buy 6-40 dairy cows and assign a parlor/freestall.
- A Dairy barn card and Herd detail screen plus a **bulk-tank HUD widget** with a thermometer gauge marked at 3/4/9 °C, a dump-risk state, litres, and one-click Cool/Ship.
- Milk on a 2x or 3x schedule with labour and mastitis-hazard differences; the tank warms each tick without cooling.
- A four-slot TMR (hay, silage, grain, mineral); a missing component cuts yield and health.
- Mastitis treatment with cost, withdrawal clocks (injectable, feed, milk discard) and milk discard.
- Dry-off at the right day (305-day lactation, 60-day dry period, dry-off at day 245), rebreed with 283-day gestation, calving history and a lactation chart.
- A milk-check inbox card: grade, fat %, protein %, SCC band, base price, every dock and net.
- Blocked shipment reasons in plain words (OK / WITHDRAWAL / TEMPERATURE / SCC) with the enabling action.
- Warnings for tank warming, dump threshold, SCC rising, mastitis, HPAI hold, dry-off overdue, missing TMR component and heat stress.
- Daily milking rhythm; tank as a real object; milk check honest.
- Tutorial chain, chores and crew coverage of 2x vs 3x, robotic-milker machine card that never hides manual milking, AI decision view.
- Keyboard path, text temperature ("3.2 °C - good") plus gauge, tabular figures, lactation chart alternatives, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy dairy cows and assign parlor/freestall | partial | partial | partial | `buy-livestock` generic dialog (`buy_livestock` species `dairy_cow`, head, housingId, lactating); no parlor/freestall guidance |
| Dairy barn card and Herd detail | no | no | no | `farm-board.tsx` generic herd tile; `selected-entity.tsx` single summary line |
| Bulk-tank HUD widget with 3/4/9 °C marks | no | no | no | No tank widget anywhere; `Hud` shows only day/cash/weather |
| Tank temperature visible at all | no | partial | no | `HerdObservation` has `tankTempC`, `coolerWorking`, `dumpShare`, but `view-model.ts` discards them |
| Milk on 2x/3x schedule | partial | partial | partial | `manage_livestock` collect and `manage_dairy` exist; no schedule choice or labour/mastitis comparison |
| Four-slot TMR | partial | partial | partial | "Feed a herd" over `manage_livestock` components; raw fields, no 4-slot card or missing warning |
| Mastitis treatment and three withdrawal clocks | partial | partial | partial | Treat and `manage_dairy` actions exist; only `WITHDRAWAL_ACTIVE` text appears post-hoc |
| Dry-off prompt, lactation calendar, breed | partial | partial | partial | `manage_dairy` / `manage_livestock` actions exist; no days-in-milk, dry-off chip or lactation chart |
| Milk-check inbox card with docks | no | no | no | Inbox shows informational tool output only; no milk-check settlement card |
| Blocked shipment reason and action | partial | partial | partial | Codes render generically; no plain WITHDRAWAL/TEMPERATURE/SCC banner |
| Chores/crew, robotic-milker card | partial | partial | no | `workforce-panel.tsx` lists workers; automation assets are not in the context |
| AI milking/dry-off decisions | no | no | no | `AIScreen.tsx` raw log; transcript tool names only |

## Gaps

- `view-model.ts` discards `tankTempC`, `lactationDay`, `coolerWorking`, `dumpShare`, `breeding`, `healthPct` and `welfare` from `HerdObservation`.
- There is no tank widget, no milk-check card and no three-clock withdrawal display.
- `action-catalog.ts` has no milk/cool/ship/dry-off verbs; `manage_dairy` appears only as a specialist tool with its tool name in `tool-index-dialog.tsx`.
- `schema-form.tsx` renders TMR components and milking schedule as raw arguments without a recipe card or risk explanation.
- `journal-panel.tsx` can't show a settlement with docks or a persistent blocked-shipment banner.
- `suggestions.ts` never nudges "cool the tank" or "ship milk"; `tutorial.ts` has no dairy objectives.

## Proposed UX

- **Bulk-tank widget (HUD):** a thermometer gauge with 3/4/9 °C marks, a state label ("3.2 °C - good", "4.5 °C - cooling late", "9.1 °C - dump risk"), litres, and "Cool" / "Ship" buttons. The gauge is redrawn from `tankTempC`; text always accompanies color.
- **Dairy barn card and Herd screen header:** cows in milk, average days in milk, tank °C, SCC band, milk today and health.
- **Milking tab:** 2x/3x choice cards with labour estimate, mastitis-risk band and today's litres; a link to the tank.
- **Feed tab:** four-slot TMR recipe with stock and missing states, intake, water demand and a heat-intake note.
- **Breeding tab:** days in milk, dry-off-due chip, gestation countdown, calving history and a lactation curve with the current point and peak band.
- **Health tab:** mastitis cards, SCC trend, antibiotic screen, withdrawal list with each clock separately (injectable, feed, milk discard), HPAI hold banner.
- **Sell tab:** milk-check preview (grade, fat, protein, SCC band, base price, docks, net), calf card and cull-cow quote.
- **Ship dialog:** a confirm that repeats the net and lists every dock; if blocked it shows "WITHDRAWAL - milk discard 72 h remaining" with "View withdrawal".
- **Flow:** milk -> cool -> ship preview -> milk-check inbox card -> tank reset -> repeat tomorrow.

## Data and server needs

- Type and expose the dairy fields already present in `HerdObservation` (`tankTempC`, `lactationDay`, `coolerWorking`, `dumpShare`) plus SCC, components, withdrawal clocks and dry-off date.
- Add a milk-check settlement `InboxEntryView` with grade, fat, protein, SCC, base price, docks and net.
- Add a `tank` block to `TurnContext` (temperature, litres, cooling state, dump threshold) so the HUD widget is server-authoritative.
- Include preview details for milking, treatment and shipping (net check, all three clocks, dry-off consequence).
- Add a blocked-shipment reason enum (WITHDRAWAL / TEMPERATURE / SCC / HPAI) with plain sentences.
- Project automation assets/power for the robotic-milker card.

## Accessibility

- Keyboard path map -> barn -> tabs; the ship-milk dialog traps focus and returns it.
- Tank temperature is text plus gauge, never color alone.
- Components, prices and SCC use tabular figures with units.
- The lactation chart has a text summary and a data table.
- Reduced motion disables the milk-flow animation.
- The dump-risk warning is announced as text, not by flashing.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tank gauge shows the 3/4/9 °C thresholds and the dump consequence.
- [ ] The TMR shows all four components as required.
- [ ] Mastitis and SCC are visible and drive price before shipping.
- [ ] All three withdrawal clocks are shown separately.
- [ ] A blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain language.
- [ ] Dry-off at the right day is prompted and its consequence explained.

## Core dependencies (out of scope)

- Lactation curves, mastitis probabilities, SCC price bands and component yields are engine calibration.
- Class III and component prices are catalog/engine market truth.
- HPAI hold and withdrawal durations are engine compliance rules.
- Heat and cold stress come from the weather system; the UI displays the signal.
