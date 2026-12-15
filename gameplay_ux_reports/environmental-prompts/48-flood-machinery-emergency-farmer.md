# Flood machinery emergency - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/48-flood-machinery-emergency-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Security desk already shows open flood incidents with severity, deadline and daily loss, yard assets with protection windows, flood watch rain and emergency verbs, but there is no water gauge, exposure band before response, night preview, per-asset damage receipt with a NAV delta, or protection duration in the response planner.

## What the prompt asks for

- The threat: flood risk, incident status, and the equipment and cold stores in the water's path.
- The trigger: the flood attributed to the weather extreme that opened it, not a mystery event.
- Action under pressure: move machines and protect stores with response actions whose effects and limits are stated.
- Progression: unmitigated incidents worsen overnight, and the player sees what will happen before the night resolves.
- Settlement: flooded assets lose value, the cold store's damage or protection is itemised, and NAV moves visibly.
- Learning: the recap compares mitigation spend with damage avoided.
- Priced responses: cost, hands, hours, expected protection and how long it lasts, before Confirm.
- An in-dialog night receipt with the same line items the preview promised, not a toast.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flood watch with trigger attribution | partial | partial | partial | The Security desk shows today's rain in mm with its basis, active incident count and protected counts (`security-desk.tsx:445-580`), and each incident shows its event id (`security-desk.tsx:208-212`); no return period or water level is published (`:572-576`) |
| Incident board with severity and progression | partial | partial | partial | Incidents list id, kind, status, severity, opened day, deadline, loss/day, response score and late-response escalation (`security-desk.tsx:167-282`; `protocol.ts:2375-2399`); no "will worsen tonight" line or progression arrow |
| Assets in the path with exposure | partial | partial | partial | Machines, cold stores and protected assets are listed with condition, protection window and resale (`security-desk.tsx:290-395`); any machine in the yard is listed, not only those in the path, and there is no exposure band |
| Cold store shown separately from produce | no | no | no | Building value shows; produce value is explicitly not itemised (`security-desk.tsx:404-407`) |
| Response with cost | partial | partial | partial | Incident playbook options show cost per action (`security-desk.tsx:246-277`); `protect_flood_assets` is offered as a generic verb with asset picker (`entity-options.ts:452-470`) |
| Hands, hours, protection and duration stated | no | no | no | The sandbagging price is `SANDBAGGING_COST_CENTS = 25_000` (`infrastructure-assets.ts:157`) and protection is consumed by the first exposure night (`glossary.ts:323-328`), but neither the duration nor any hands/hours figure is on screen |
| Night preview | no | no | no | Explicitly not projected: `Night preview and per-asset receipt ... not published` (`security-desk.tsx:400-403`) |
| Damage and protection itemised, NAV moved | no | partial | partial | NAV is an aggregate (`office-dialog.tsx:deskKpis`; `finance-desk.tsx:1297-1318`); postings are listed without flood attribution (`integrity-desk.tsx:544-561`) |
| Mitigation versus damage recap | no | no | no | The recap has no emergency panel (`season-recap.ts:355-415`) |
| Honest unavailable values | yes | yes | yes | `NotPublishedLine` keeps water level, return period, night preview and produce value honest (`security-desk.tsx:396-407,572-576`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The "Yard desk with an Emergency tab" does not exist as such: the flood material lives on the **Security** desk reachable through the Office dialog (`office-dialog.tsx:260-269`), while the Disaster desk is a separate tab (`:155-160`). A player at 2 a.m. has no single emergency board.
- No water level or gauge, and no severity visual beyond a badge; the engine carries severity but no water level, and the desk says so (`security-desk.tsx:572-576`).
- No exposure band per asset before a response - only condition, protection and resale. A machine in the low shed is indistinguishable from one on high ground.
- No night preview and no per-asset receipt: the desk states both are unprojected (`security-desk.tsx:400-403`), so the player cannot see what the night will do before resolving it, nor reconcile after.
- No NAV delta for a flood loss on any asset, and the cold store's produce value is not itemised (`security-desk.tsx:404-407`).
- The response planner is a row of buttons; protection duration ("tonight only"), hands, hours and expected protection are absent, so the one-night nature of sandbagging is learned from the glossary, not the deal.
- `protect_flood_assets` opens a generic form with no exposure, no cost preview (the tool has no dry run, `infrastructure.ts:847-940`) and no protection duration; `NO_FLOOD` explains the pay-for-sandbags override only after a failed submit (`language.ts:360-362`).
- The flood watch lists every machine in the yard rather than assets in the path (`security-desk.tsx:143`), which inverts the priority the prompt wants.
- No mitigation-versus-damage recap, and the emergency panel has no empty state linking to the asset list.
- No `will worsen tonight` warning on an unmitigated incident, even though the day loss is shown (`security-desk.tsx:221-238`).

## Proposed UX

- Rename the working surface to **Yard desk · Emergency tab**, moving the flood cards out of Security and keeping Security for theft, gates and alarms. A single header: `Flood watch · Severity 2 · Night 1 of 3`.
- **Water gauge** at the top: a labelled value plus bar (`Water level: not published` when the engine has none, with a plain risk sentence), `Rain today 42.1 mm (estimate · engine band)`, and the incident's severity gauge with nights open and a progression arrow `will worsen tonight` when unmitigated.
- **Asset list** sorted by exposure: machine, cold store or structure name, an exposure chip (`in path - low shed`, `high ground`), current damage, protection state with its window, and resale value. The cold store row splits `Building $24,000 · Produce $18,400` when the engine publishes it, or says `Produce value unavailable`.
- **Response planner** as one small table: action, asset, cost, hands, hours, `Protection 60% · tonight only`, and a disabled row with its reason (`no operator free`, `route flooded`). Sandbags are a bounded whole number stepper with stock as max and the protection it buys shown live beside it.
- **Night preview** before the resolve verb: `Cold store - protected 60% -> damage $0. Old baler - unprotected -> damage $840 (estimate)`, each line honest about uncertainty.
- **Resolve night** is an explicit verb; the night never resolves while the planner is open.
- **Night receipt** as a stage on the incident board: per asset `protected` or `damaged`, water level used, damage factor, protection factor, value lost and the NAV delta, with a journal link and `Next night`.
- **Recap panel:** `Mitigation $1,250 · Damage avoided $3,100 · Damage taken $840`, each labelled estimate or settled.
- **Empty state:** `No flood incidents. Low-lying yards and cold stores are the assets to watch.` with a link to the asset list.

## Data and server needs

- Publish an exposure band per asset (in path / high ground) and the water level with its basis; today only `floodProtected` and condition are projected (`observe-views.ts:2861-2874`; `protocol.ts:2142-2156`).
- Publish protection duration and factor per asset as structured fields, not only a through-day pair (`protocol.ts:2145-2147`).
- Publish a night preview: per asset expected damage and remaining protection, labelled estimate - the desk currently declares it unpublished (`security-desk.tsx:400-403`).
- Publish a night receipt: per-asset damage, protection applied, value lost and NAV delta, with the water level used.
- Give `protect_flood_assets` a dry-run returning cost, protection, duration and the assets that would be left exposed (`infrastructure.ts:847-940`).
- Publish cold-store produce value separately from building value, or keep the honest unavailable state.
- Publish mitigation spend and damage avoided for the recap.

## Accessibility

- Keyboard path: Yard desk -> Emergency tab -> incident -> response planner -> confirm; the planner's table becomes cards at narrow widths.
- Severity and exposure use numbers, words and icons, never colour alone; the water level is a labelled gauge.
- Money uses the farm currency with tabular figures; water uses mm or m consistently; protection is a percent with its duration.
- Reduced motion: the water gauge is static per night; the incident board does not flash.
- Plain copy on first use: `incident` ("an emergency that is tracked until it is resolved"), `protection factor` ("how much of the damage the sandbags stop").
- Escape returns to the planner before the cost posts, focus returns to the chosen asset, and Confirm names the asset and action.
- At 360 px the planner is one card per action with no horizontal overflow, and each severity chip is at least 44 px tall; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** floods damage property, and machines can be moved.
- **Likely misconception:** that one response protects everything for the whole flood. The planner shows protection per asset and its duration, and the preview shows what remains exposed.
- **First success:** saving the cold store through a night while accepting a cheaper loss on a machine.
- **Teaching order:** watch -> incident -> asset exposure -> response -> night progression -> receipt -> recap.
- **Safe practice:** practice mode; the first flood is shallow, and responses are previewed before the night resolves.

## Usability risks

- **The cold store's value hides behind the building's damage** - prevention: the asset card splits produce and building figures; recovery: the receipt itemises both.
- **One night's protection is assumed to last the incident** - prevention: the planner states the duration and the preview subtracts it; recovery: the board shows each night's protection state.
- **The player is punished without a chance to act** - prevention: the watch warns before the incident opens; recovery: the night preview precedes resolution.
- **Damage and protection factors look exact** - prevention: label them engine factors with the water level they used; state unpublished return periods.
- **An unpublished value reads as zero risk** - prevention: `not published` with the reason beside the value, and an honest risk sentence; recovery: the preview shows what is known.
- **The night resolves while the player is deciding** - prevention: the night waits for the Resolve verb; recovery: the receipt itemises anything that settled.

## Emotional experience and pacing

- **Before:** tense, focused alertness as the water rises.
- **During:** fast, consequential choices with visible trade-offs.
- **After:** relief for what was saved and an honest accounting for what was not.
- **Peak and ending:** the peak is the night resolving on the cold store; the ending is the receipt and the recap. Remove cheap panic: no siren loop, no red flashing, no auto-response.

## Juice and feedback moments

- **Flood watch opens** (level 1): the gauge shows the level and assets dim into the path; reduced motion: static gauge; sound: none.
- **Night resolves** (level 2): the gauge settles at the new level and each asset stamps protected or damaged; reduced motion: stamps only; sound: a low water rumble, opt-in.
- **Cold store saved** (level 3): the protection stamp lands and the produce value line holds steady; reduced motion: final stamp; sound: one relieved note, opt-in.

## Open questions

- Should the night resolve automatically at a fixed hour, or wait for the player's Resolve verb?
- Is a percentage protection factor the clearest language, or is "sandbags stop most of it tonight" better?
- How much of the asset list should be visible before an incident opens?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A flood extreme opens a visible incident attributed to the weather that caused it.
- [ ] At-risk machines and cold stores are listed with their exposure before a response.
- [ ] Moving a machine and protecting a store both mutate the asset's state and state their limits.
- [ ] The night preview shows expected progression before the night resolves.
- [ ] Damage and protection are itemised on the asset and reflected in NAV.
- [ ] Any water level, return period or factor the engine does not publish shows an honest unavailable state.
- [ ] No raw tool name, JSON or incident code appears on a player surface; the response preview shows cost, hands, protection and duration before commitment and the night ends in an itemised receipt.
- [ ] Protection is a bounded percentage with its duration and unit, the water level is labelled, and unpublished values are stated, never zero.
- [ ] The cold store's produce value and building damage are separate figures, and no default destination or response is already unavailable.
- [ ] The incident board and response planner have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: sandbagging protects the store for one night only, an unprotected asset takes its stated damage, and the receipt's NAV delta reconciles with the asset card.

## Core dependencies (out of scope)

- Flood extremes, incident opening, playbooks, nightly progression and damage settlement are engine systems; the UI displays their state.
- Cold-store damage and protection factors and compound loss are engine authority.
- Asset values and NAV settlement remain engine authority.
