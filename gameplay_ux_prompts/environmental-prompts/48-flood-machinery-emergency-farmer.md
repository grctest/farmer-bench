# Flood-machinery emergency farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/48-flood-machinery-emergency-farmer.md`. Focus: the Guided Farm experience of rising water threatening machines and cold stores - opening, responding to, and living with a flood incident.

## Player fantasy

It is the second night of the storm and the yard is under water. You have a tractor in the low shed, a cold store with a season's produce, and a finite number of hours and hands. You want the incident board to feel like the yard at 2 a.m.: what is at risk, how fast the water is rising, what you can still move, and what it will cost if you choose wrong. Saving the cold store by sandbagging while the old baler drowns should feel like a real, legible trade.

## Goals

- **See the threat:** flood risk, incident status, and the equipment and cold stores in the water's path.
- **Understand the trigger:** the flood that opened the incident is attributed to the weather extreme that caused it, not to a mystery event.
- **Act under pressure:** move machines and protect stores with response actions whose effects and limits are stated.
- **Watch it progress:** unmitigated incidents worsen overnight, and the player sees what will happen before the night resolves.
- **Settle the damage:** flooded assets lose value, the cold store's damage or protection is itemized, and NAV moves visibly.
- **Learn the cost:** the recap compares mitigation spend with damage avoided, so the next flood is a better decision.

## Where it appears

- **Guided Farm:** the Yard desk with an Emergency tab - a Flood watch card, an Incident board, an asset list with flood exposure, a Response planner, and a Night card that previews progression; the season recap's emergency panel.
- **Manual:** incident and emergency work-order forms, with incident pickers, asset lists and response options.
- **AI cockpit:** the incident, response and asset calls the model made, the state deltas returned, and any rejected call with its code.

## Core loop

1. **Notice** the flood watch: the extreme forecast, the water level, and the assets in the path.
2. **Choose** a response: move a machine, sandbag a store, or accept the loss.
3. **Confirm** with the cost, the hands and hours, and the expected protection - including how long it lasts.
4. **See** the night resolve: water level, incident progression, and damage or protection stamped on each asset.
5. **Plan** the next night and the recap's mitigation-versus-damage comparison.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the watch | Emergency tab | - | Flood risk, water level, assets at risk |
| Read an incident | Incident board | Incident | Kind, severity, assets, played actions |
| Move a machine | Response planner | Machine, destination | Machine out of the flood path if a route and operator exist |
| Protect a store | Response planner | Cold store, sandbags | Protection factor applied; duration stated |
| Preview the night | Night card | - | Expected progression, damage and remaining protection |
| Read the damage receipt | Asset card | Asset | Damage, protection, NAV delta |
| Review the emergency panel | Season recap | - | Mitigation spend vs damage avoided |

- Machine, destination and cold store are pickers with exposure and protection state shown; a destination in the flood path is disabled with its water level as the reason.
- Sandbags are a bounded whole number (stock as max) with the protection and its duration shown live beside it, so the response is priced before Confirm.
- The response planner is a single table of actions with cost, hands, hours and protection; the night preview is one summary line per asset, not a second copy of the planner.

## Screens and panels

- **Flood watch card:** the extreme that produced the flood (rain mm, return period if published), the water level, and a plain risk sentence.
- **Incident board:** one card per incident - severity gauge, nights open, assets in the path, and a progression arrow; unmitigated incidents show "will worsen tonight".
- **Asset list:** machines and cold stores with a flood exposure band, current damage, and protection state; the cold store shows its produce value separately from the building.
- **Response planner:** a table of actions with cost, hands, hours, expected protection and its duration - "sandbags: protects the cold store tonight only" when that is what the engine applies.
- **Night preview:** the water level forecast with uncertainty, the damage each unprotected asset would take, and a "resolve night" verb.
- **Damage receipt:** per asset - water level, damage factor, protection factor, value lost, NAV delta.
- **Empty state:** "No flood incidents. Low-lying yards and cold stores are the assets to watch." with a link to the asset list.

## Feedback and consequences

- **Before commitment:** the response preview names the machine or store, the cost, the hands, the protection and its duration; moving a machine previews the destination's exposure.
- **After commitment:** a journal line such as "Sandbagged cold store: 60% protection tonight. Old baler left in the low shed - damage expected." and the asset card updating.
- **Warnings:** an incident unmitigated for a night, a cold store in the path without protection, and a machine with no route out - each with the asset and the water level.
- **Never hide:** the protection's duration, the one-shot nature of an incident loss when that is the engine's behavior, or the NAV delta.
- **The deal is visible before commitment:** the response preview names the asset, the cost, the hands and hours, the protection with its duration, and the exposure it leaves behind, before Confirm.
- **In-dialog receipt:** the night's result is a receipt stage on the incident board - per asset protected or damaged, NAV delta - with the same line items the preview promised, not a toast.

## Progression and unlocks

- **New player:** one incident, two assets and a single response action.
- **Mid game:** the response planner and the night preview unlock after the first flood night.
- **Later:** multi-incident boards and the recap's mitigation comparison appear once the yard has a cold store and a fleet.

## Failure and recovery

- "No operator is free to move this machine tonight." -> the planner shows the crew and offers a different asset or a hire.
- "The sandbags are already placed." -> the card shows the protection and the night it covers.
- "The route to high ground is flooded." -> the planner names the blocked route and the next option.
- "Return period is unavailable for this extreme." -> the watch card keeps the mm and says the statistic is not published.

## Workers and automation

- Moving machines and sandbagging are work orders: the crew panel shows the hands, the hours and the phase, and the incident board links each action to its asset.
- The night card lists the actions that will complete before the water rises, so the player knows what protection will actually count.

## Accessibility and comfort

- Keyboard path: Yard desk -> Emergency tab -> incident -> response planner -> confirm.
- Severity and exposure use numbers, words and icons, not colour alone; the water level is a labelled gauge.
- Money uses the farm's currency with tabular figures; water uses mm or m consistently; protection uses percent with its duration.
- Reduced motion: the water gauge is static per night; the incident board does not flash.
- Plain copy: "incident" is explained as "an emergency that is tracked until it is resolved", and "protection factor" as "how much of the damage the sandbags stop".
- The response dialog is keyboard complete: Escape returns to the planner before the cost posts, focus returns to the chosen asset, and the Confirm names the asset and action.
- At 360 px the planner table becomes one card per action with no horizontal overflow, the water gauge is a labelled value plus bar, and each severity chip is at least 44 px tall with an accessible name matching its visible word (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** the student knows floods damage property and that machines can be moved.
- **Likely misconception:** that one response protects everything for the whole flood. The planner shows protection per asset and its duration, and the night preview shows what remains exposed.
- **First success:** saving the cold store through a night while accepting a cheaper loss on a machine.
- **Teaching order:** watch -> incident -> asset exposure -> response -> night progression -> damage receipt -> recap.
- **Safe practice:** Practice mode; the first flood is a shallow one, and responses are previewed before the night resolves.

## Usability risks

- **The cold store's value is hidden behind the building's damage** - prevention: the asset card splits produce value and building damage; recovery: the receipt itemizes both.
- **One night's protection is assumed to last the incident** - prevention: the planner states the duration and the night preview subtracts it; recovery: the incident board shows each night's protection state.
- **The player is punished without a chance to act** - prevention: the watch card warns before the incident opens; recovery: the night preview is shown before resolving.
- **Trust risk:** damage factors and protection percentages can look exact - prevention: they are labelled engine factors with the water level they used; unpublished return periods are stated.
- **An unpublished value reads as zero risk** - prevention: "not published" with the reason beside the water level or return period, and the risk sentence stays honest; recovery: the night preview shows what the engine does know.
- **The night resolves while the player is still deciding** - prevention: the night waits for the Resolve verb and the preview shows the outcome before it; recovery: the receipt itemizes any damage that did settle.

## Emotional experience and pacing

- **Before:** a tense, focused alertness as the water rises.
- **During:** fast, consequential choices with visible trade-offs.
- **After:** relief for what was saved and an honest accounting for what was not.
- **Peak and ending:** the peak is the night resolving on the cold store; the ending is the damage receipt and the recap. Remove cheap panic: no siren loop, no red flashing, no auto-response.

## Juice and feedback moments

- **Flood watch opens** (level 1): the water gauge shows the level and the assets dim into the path; reduced motion: static gauge; sound: none.
- **Night resolves** (level 2): the water gauge settles at the new level and each asset stamps protected or damaged; reduced motion: stamps only; sound: a low water rumble, opt-in.
- **Cold store saved** (level 3): the protection stamp lands and the produce value line holds steady; reduced motion: final stamp; sound: one relieved note, opt-in.

## Open questions

- Should the night resolve automatically at a fixed hour, or wait for the player's "resolve" verb?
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
- [ ] Damage and protection are itemized on the asset and reflected in NAV.
- [ ] Any water level, return period or factor the engine does not publish shows an honest unavailable state.
- [ ] No raw tool name, JSON or incident code appears on a player surface; the response preview shows cost, hands, protection and duration before commitment and the night ends in an itemized receipt.
- [ ] Protection is a bounded percentage with its duration and unit, the water level is labelled, and unpublished values are stated, never zero.
- [ ] The cold store's produce value and building damage are separate figures, and no default destination or response is already unavailable.
- [ ] The incident board and response planner have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: sandbagging protects the store for one night only, an unprotected asset takes its stated damage, and the receipt's NAV delta reconciles with the asset card.

## Core dependencies (out of scope)

- Flood extremes, incident opening, playbooks, nightly progression and damage settlement are engine systems; the UI displays their state.
- Cold-store damage and protection factors and compound loss are engine authority.
- Asset values and NAV settlement remain engine authority.
