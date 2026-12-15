# Bee-foraging-weather farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/32-bee-foraging-weather-farmer.md`. Focus: the Guided Farm experience of weather-gated bee flight, nectar collection and harvest timing.

## Player fantasy

You stand at the hive on a warm, still morning and the bees are already out. You want to feel that window - and the sting when wind or rain closes it - as you plan feeding, harvest and pollination around the days the colony can actually fly. Not a weather report: a flight report for your bees.

## Goals

- **Read the flight window at a glance:** per hive, show temperature against the min/optimal/max band, rain, wind and the current forage index, so "can they fly today?" is one look, not a spreadsheet.
- **Make non-flyable days legible:** a cold, hot, wet or windy day should say which gate closed and by how much, not just drop honey gain silently.
- **Reward timing:** honey gain rises on optimal days and falls on blocked days; the player should plan harvest, inspection and feeding around that rhythm and feel the payoff.
- **Show the pollination overlap:** when an active contract's crop is blooming in bad forage weather, the contract card should show the risk before settlement.
- **Harvest honestly:** weather-depressed nectar must show up in extractable honey and the harvest ticket, with grade and capacity limits visible.
- **Learn the year:** the season recap should separate "the weather was bad" from "I planned badly", so next season's placement and harvest dates are informed.

## Where it appears

- **Guided Farm:** the Apiary desk hive cards (forage index, flyable badge), the Forage window strip on the Weather card, the harvest dialog and the pollination contract card.
- **Guided Farm:** a first-run "flight day" tutorial card when the first hive is placed, and a Journal alert whenever a flight gate closes or reopens.
- **Manual:** the apiary tool group - `get_apiary_quality`, `get_bee_treatment_guard`, and the `manage_bees` place/feed/harvest forms with hive pickers.
- **AI cockpit:** the apiary job view with the forage calls, the weather inputs they read, the honey delta and any rejected call with its code.

## Core loop

1. **Notice** the hive card: forage index, the temperature band marker, rain and wind, and whether today is flyable.
2. **Choose** what the window is good for - harvest, inspect, feed a blocked colony, or move a hive closer to bloom.
3. **Confirm** the work order with the flyable forecast, the expected honey delta and the capacity limit in view.
4. **See** the day settle: honey gain posted (or zero), the reason for any loss, and the journal line naming the gate.
5. **Plan** the next window: queue the harvest for the first optimal day, or schedule feeding through the blocked stretch.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the hive | Apiary desk > hive card | Hive | Temperature band position, rain, wind, forage index and flyable state |
| Open the forage window | Weather card > Forage | Hive or all hives | 7-day flyable band with each gate's confidence |
| Place a hive | Apiary desk > Place | Hive, site, bloom source | Siting and bloom baseline previewed before the move |
| Feed a colony | Hive card > Feed | Hive, feed amount | Stores increase; cost and days of cover previewed |
| Harvest | Hive card > Harvest | Hive, frames, capacity | Extractable honey preview, grade, and the settled ticket |
| Check the guard | Manual or hive card | Hive | Treatment window and withdrawal state |
| Review overlap | Contract card | Contract | Bloom stage against the forage forecast |
| Review the season | Season recap | - | Weather-gated days, honey gained and lost, harvest timing vs outcome |

- The hive picker lists hives by site and flyable state, never a hive id; feed amount is bounded by the store gap and defaults to the days-of-cover target, and harvest frames are bounded by what the hive holds.
- Forage-strip day cells are buttons that open the same gate detail for every gate, so no gate is hover-only; the "first optimal day" chip can be overridden from the harvest dialog.

## Screens and panels

- **Hive card forage block:** a temperature band with the min/optimal/max zones marked and a "you are here" marker; rain and wind as numbers with units; a flyable / not flyable badge with the gate that decided it.
- **Forage window strip:** seven days, each a small gate summary - flyable, marginal, grounded - with an uncertainty hatch on forecast days and a solid fill on settled days.
- **Hive list:** sortable by forage index, with blocked hives grouped and the reason shown.
- **Harvest dialog:** extractable honey estimate, capacity meter, grade preview, and a note when the estimate is weather-depressed.
- **Pollination overlap card:** the contract's bloom stage beside the forage forecast, with a plain "weather risk: high / moderate / low" read or an honest unavailable state when the engine does not publish the factor.
- **Season chart:** daily honey gain bars against flyable days, so the correlation is visible without a spreadsheet.
- **Empty state:** "No hives yet. Place a hive near bloom to start a forage record." with the Place action.

## Feedback and consequences

- **Before commitment:** the flyable forecast with its uncertainty, the expected honey delta as an estimate, the harvest capacity limit, and the cost of any feed or move.
- **After commitment:** the settled honey gain, the gate that limited it, the hive's new stores, and a journal line such as "Hive 2: rain 6 mm - no flight; honey gain 0 kg."
- **Warnings:** a flight window closing in 2 days, a colony with low stores entering a blocked stretch, a harvest planned on a marginal day, a contract blooming during bad forage weather.
- **Never hide:** that a zero-honey day was weather-gated rather than a colony problem, that the forecast is an estimate, or that the harvest estimate is below capacity because of weather.
- **Receipt:** a harvest receipt shows the frames taken, extractable kg, grade and capacity used, and a feed receipt shows stores before → after and the days of cover bought; a grounded day posts a line naming the gate ("wind 34 km/h above the 25 limit") rather than a silent zero.
- **The deal before commitment:** the harvest preview shows the extractable estimate, the grade and the capacity limit with the weather-depressed note before it is confirmed.

## Progression and unlocks

- **New player:** one hive and the temperature gate; the forage index appears after the first flyable day.
- **Mid game:** rain and wind gates, feeding during blocked stretches, and the harvest capacity meter.
- **Later:** pollination overlap, multi-hive window planning, and the season chart comparing planned vs actual harvest days.

## Failure and recovery

- "The bees stayed in today: wind above the flight limit." -> the card offers Feed or Wait, not a dead end.
- "Harvest is queued for tomorrow, but the window is forecast to close." -> Move the harvest to today or keep the queue with the risk shown.
- "No pollination weather factor is published yet." -> the contract card says so plainly and shows the bloom stage only.
- "This hive has no stores left and the next flyable day is in 3 days." -> Feed is promoted to the primary action.

## Workers and automation

- Apiary work orders run only on flyable days by default; the queue shows the pause reason and the next window instead of failing silently.
- A harvest order can be set to "first optimal day", with the auto-pick shown as a chip the player can override.
- The crew panel shows which beekeeper is free and what the weather is holding up.

## Accessibility and comfort

- Keyboard path: hive list -> hive card -> forage strip -> action dialog -> confirm, with focus restored on close.
- The temperature band is readable without color: labelled zones, a marker with a text position ("below optimal"), and numeric values with °C.
- Rain (mm) and wind (km/h) always carry units; honey is shown in kg with tabular figures.
- Forecast uncertainty is a pattern plus the word "forecast", never a color alone.
- Reduced motion: the day's honey count snaps to its value; the window strip updates without sliding.
- Sound is opt-in; a flight-window chime is never the only signal.
- At 360 px the hive card, forage strip and harvest dialog stack in one column with no horizontal overflow; Harvest and Feed are 44 px targets.
- Axe clean on the Apiary desk with the harvest dialog open; the flyable badge's name includes the deciding gate and matches its visible text.

## Player mental model and learnability

- **Prerequisites:** bees fly only in a temperature range and are grounded by rain and wind; flowers must be blooming to give nectar.
- **Likely misconception:** "A warm sunny day means a good foraging day." Wind and rain can close the window on the warmest day - the hive card shows all three gates side by side so no single number gets the blame.
- **First success:** reading a marginal day correctly and moving the harvest onto the optimal day before the window closes.
- **Teaching order:** temperature band -> rain gate -> wind gate -> forage index -> feeding through a blocked stretch -> harvest timing -> pollination overlap.
- **Safe practice:** Practice mode with the window always shown; feeding and inspecting are reversible, and the first harvest is previewed with no penalty for waiting.

## Usability risks

- **The forecast is read as a promise** - prevention: every forecast day carries an uncertainty hatch and the word "forecast"; recovery: the settled day replaces it and the journal shows the miss.
- **A weather loss is blamed on the colony** - prevention: the hive card names the gate that closed and the journal repeats it; recovery: the season chart separates gated days from colony events.
- **Harvesting on a marginal day wastes capacity** - prevention: the harvest dialog shows the flyable state and warns when the estimate is below capacity; recovery: the ticket explains the shortfall.
- **Trust risk: the forage index looks like a measured value** - prevention: label it as an estimate derived from weather and bloom, and never show a decimal the engine does not publish; recovery: the detail drawer lists the inputs.
- **A grounded day is shaded with no explanation** - prevention: each non-flyable day names its gate and how far past the limit; recovery: the day detail lists all three gates.
- **A hive with no stores reading appears empty** - prevention: "not measured" is shown instead of 0 kg; recovery: an inspection supplies the reading and the feed action uses the gap.

## Emotional experience and pacing

- **Before:** morning optimism - the hive is strong, the forecast is warm.
- **During:** a small tension as you check the gates and decide whether to wait or act.
- **After:** satisfaction when the harvest lands on the good day; a fair, non-punishing disappointment when the weather turns - the colony is fine, the day was not.
- **Peak and ending:** the peak is a harvest on a peak-flow day; the ending is the season chart showing whether your timing beat the weather. Remove the feeling of being punished by a hidden rule.

## Juice and feedback moments

- **Flight window opens** (level 2): the hive card's flyable badge flips and the forage index eases to its new value; reduced motion: badge and value swap instantly; sound: a short bee hum, opt-in.
- **Honey gain posts** (level 2): the day's kg ticks into stores and the season chart adds its bar; reduced motion: final value with a 150 ms highlight; sound: none.
- **Harvest settles** (level 3): the extractor meter fills to the settled litres and the ticket rows land in order; reduced motion: final numbers; sound: one extractor spin, opt-in.

## Open questions

- Should the forage index be shown as a 0-100 score, a band name, or both - and which teaches the temperature gate faster?
- How many blocked days in a row before the game should proactively suggest feeding?
- Is the pollination overlap worth a card at all while the weather factor is not published by the engine?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each hive card shows temperature against its band, rain, wind and the forage index.
- [ ] Flyable and non-flyable days are distinguished, with the deciding gate named.
- [ ] Honey gain visibly rises on optimal days and falls on cold, hot, wet or windy days.
- [ ] The harvest preview uses weather-depressed nectar, and the ticket shows grade and capacity.
- [ ] Pollination overlap shows a weather effect only when the engine publishes one; otherwise an honest unavailable state.
- [ ] The season recap answers whether weather was consequential or cosmetic.
- [ ] Hive, site and bloom source are pickers; feed amount and harvest frames are bounded by the hive's stores and capacity.
- [ ] Every non-flyable day names the gate that closed and the value against its limit.
- [ ] The harvest estimate is labelled weather-depressed and an estimate until the ticket settles, and the ticket keeps the preview's rows.
- [ ] The Apiary desk and harvest dialog at 360 px have no horizontal overflow, with 44 px action targets.
- [ ] Axe reports no serious or critical violations with the harvest dialog open.

## Core dependencies (out of scope)

- The forage index, the temperature bands, and rain/wind suppression are engine-owned; the UI displays them and never recomputes them.
- The daily honey-gain mutation and its weather factor belong to the apiary simulation.
- Applying forage weather to pollination efficacy and to honey grade is engine work; until it ships, the UI shows an unavailable state rather than an estimate.
- Harvest capacity, grade and settlement remain engine authority.
