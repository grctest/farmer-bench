# Drought-heat-at-bloom farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md`. Focus: the Guided Farm experience of drought-desiccated nectar and heat blasting pollination at anthesis.

## Player fantasy

You are farming through a hot, dry summer and the bees tell you the truth first. You want to feel the heat dome building, watch the nectar dry up and a bloom get blasted, and make one or two hard calls - move the hives, feed, harvest early, or hold - with honest numbers behind them.

## Goals

- **See the regime:** dry-hot climate state, drought severity and the heat outlook with uncertainty before committing hives.
- **Feel the heat dome:** a hot-day counter against its threshold (5 hot days arms the dome), so the event is a building threat rather than a surprise.
- **Watch nectar desiccate:** a dry regime cuts honey gain toward the desiccation floor instead of leaving a flat constant.
- **See anthesis heat:** per-crop flowering heat thresholds (35 °C for corn) and whether the bloom was blasted or spared.
- **Connect pollination:** heat-scaled pollination should show on active contracts before settlement.
- **Harvest honestly:** drought-depressed nectar changes extractable honey, grade and cash.
- **Learn hedging:** the season recap compares held, moved, fed and harvested-early hives.

## Where it appears

- **Guided Farm:** the Weather strip Heat dome card, Apiary desk hive cards, the bloom heat row on the field card, the pollination contract card and the harvest dialog.
- **Guided Farm:** Journal alerts at each hot day and when the dome arms or breaks, plus a suggestion card when a hive sits beside a crop at heat risk.
- **Manual:** `get_apiary_quality`, `get_field_status`, the climate regime control in scenario setup, and `manage_bees` place/feed/harvest.
- **AI cockpit:** the apiary job view with regime inputs, heat thresholds, honey and contract deltas, and rejected calls.

## Core loop

1. **Notice** the regime banner and the heat dome counter: "3 of 5 hot days".
2. **Choose** a hedge: move hives to a cooler bloom, feed, harvest early, or hold.
3. **Confirm** with the desiccation estimate, contract risk and cost in view.
4. **See** the day: nectar floor, bloom heat result, contract efficacy and the journal line.
5. **Plan** the recovery: when the dome breaks, rebuild stores or take the next contract.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the regime | Weather strip | - | Regime name, drought severity, heat outlook |
| Track the dome | Heat card | - | Hot-day count against the threshold, peak temperatures |
| Set the regime | Scenario setup | Regime | Applies dry/hot weather with a nectar-effect preview |
| Place or move a hive | Apiary desk | Hive, site | Heat and bloom exposure at the destination |
| Feed | Hive card | Hive, amount | Stores up; cost and days of cover |
| Harvest | Hive card | Hive, frames | Extractable honey under desiccation |
| Inspect a contract | Contract card | Contract | Bloom stage, heat risk, expected settlement |
| Review the season | Season recap | - | Held vs hedged outcomes |

- Hive move and feed take hive and site pickers with the destination's heat and bloom exposure shown; feed amount is bounded by days of cover and defaults to the store gap, and harvest frames are bounded by the hive.
- The regime control is a select with a one-line effect preview; the dome counter is read-only text ("3 of 5 hot days"), never an input.

## Screens and panels

- **Regime banner:** name, a drought gauge, and one line of "what this means for nectar".
- **Heat dome card:** the counter to 5 hot days, daily max temperature with forecast bands, and an "arming / armed / broken" state.
- **Bloom heat row:** each flowering crop with its heat threshold (35 °C for corn), today's peak, and "blasted / at risk / safe" with the reason.
- **Hive card:** nectar flow estimate, stress badges and stores.
- **Pollination contract card:** heat-scaled efficacy or an honest unavailable state, and the expected settlement range.
- **Harvest dialog:** honey estimate, grade, capacity, and a note that the estimate is drought-depressed.
- **Season chart:** daily honey against hot days and drought severity.
- **Empty state:** "No flowering crops yet. A heat event only matters at bloom."

## Feedback and consequences

- **Before commitment:** the regime effect as an estimate, the dome counter, per-crop heat risk, contract risk and the harvest estimate.
- **After commitment:** the day's nectar result, heat kill confirmation with the crop and stage, the contract delta, and journal lines.
- **Warnings:** dome about to arm, a crop entering anthesis above its heat threshold, a contract whose settlement is at risk, low stores.
- **Never hide:** that the forecast is a band, that the desiccation floor is an engine value, or that a below-threshold day did not cause heat kill.
- **Receipt:** a move receipt shows the heat exposure before → after at the destination and the settle day; a harvest receipt keeps the drought-depressed estimate, grade and settled kg; a hot-day receipt names the day count and any bloom result.
- **The deal before commitment:** the hedge preview shows the desiccation estimate, contract risk and cost together before the move, feed or early harvest commits.

## Progression and unlocks

- **New player:** one hive, the drought gauge, and the first hot spell.
- **Mid game:** the heat dome, anthesis heat on one crop, and contract risk.
- **Later:** multi-crop bloom heat, hedging across hives, and the season comparison.

## Failure and recovery

- "The heat dome is armed: 5 hot days reached. Peak 38 °C forecast tomorrow (± 3 °C)." -> Move, Feed or Harvest early.
- "Corn is flowering at 34 °C - below its 35 °C heat-kill threshold. No bloom loss recorded." -> explain rather than alarm.
- "No pollination weather factor is published." -> honest unavailable on the contract card.
- "Hive 3 stores are below 2 days of cover." -> Feed is promoted to the primary action.

## Workers and automation

- Moving hives and feeding are work orders; hot days change the safe work window and the queue says so.
- The crew panel shows which tasks are heat-gated and the next cool window.
- A "harvest before the dome" order can be queued, with the auto-timing shown as an overrideable chip.

## Accessibility and comfort

- Heat risk is icon + text + threshold number, never red alone.
- Temperatures in °C, rainfall in mm, honey in kg, money with currency.
- Forecast uncertainty is a range or band, never a bare point value.
- The dome counter is readable as text: "3 of 5 hot days".
- Reduced motion: the dome card does not pulse; heat shimmer is optional and off by default.
- Keyboard path: regime -> dome -> hive -> action dialog -> confirm.
- At 360 px the regime banner, dome card and hive cards stack with no horizontal overflow; Feed, Move and Harvest are 44 px targets.
- Axe clean on the Weather strip and hive card with the harvest dialog open; the dome counter reads as text and the bloom heat row's name includes the crop and threshold.

## Player mental model and learnability

- **Prerequisites:** heat and drought stress plants and bees, and flowering is when pollination happens.
- **Likely misconception:** "Hot, sunny weather is good for bees and pollination." Extreme heat at anthesis can blast pollen and dry nectar - the bloom heat row shows the threshold and the result.
- **First success:** shielding one hive from a heat dome and seeing its nectar hold while another falls.
- **Teaching order:** drought gauge -> nectar desiccation -> hot-day counter -> bloom heat threshold -> contract risk -> hedging.
- **Safe practice:** Practice mode with a mild regime; moves are previewed with stress and are reversible.

## Usability risks

- **Heat dome panic: the counter reads as certain loss** - prevention: show what arming changes and what the player can still do; recovery: the hedge card lists the available actions.
- **Trust risk: a below-threshold day is blamed for bloom loss** - prevention: the row says "below threshold - no heat kill"; recovery: the journal records the actual cause.
- **Drought is mistaken for no nectar at all** - prevention: show the desiccation floor and the remaining flow.
- **Moving hives during extreme heat** - prevention: the move preview shows heat stress at the destination and the time of day.
- **A move is disabled in extreme heat with no reason** - prevention: the disabled option says "heat stress 14:00-18:00 at the destination"; recovery: the queue offers the next cool window.
- **The desiccation floor is read as zero nectar** - prevention: show the floor value with "lowest flow", never 0 kg; recovery: the season chart separates floor days from no-bloom days.

## Emotional experience and pacing

- **Before:** unease as the forecast climbs.
- **During:** focus and a little pressure as the dome counter rises.
- **After:** relief if hedged; a fair, inspected loss if not.
- **Peak and ending:** the peak is the dome breaking after a hedge; the ending is the season chart showing whether hedging paid. Remove: helplessness - there must always be a next action.

## Juice and feedback moments

- **Heat dome arms** (level 2): the heat card's counter locks and the sky tint deepens one step; reduced motion: counter text only; sound: a low, dry wind, opt-in.
- **Bloom heat hit** (level 2): the crop row stamps "blasted" and the pollination chip greys; reduced motion: static stamp; sound: none.
- **First rain after the drought** (level 3): the drought gauge eases and the hive card's flow number climbs; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Is the hot-day threshold best shown as a counter, a forecast bar, or both?
- How early should the heat dome be forecast for hedges to be meaningful?
- Should a below-threshold heat day still warn, and how loudly?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The regime is visible with drought severity before hives are committed.
- [ ] The heat dome shows its hot-day counter and forecast uncertainty.
- [ ] A dry regime visibly reduces nectar, with the desiccation floor explained.
- [ ] Each flowering crop shows its heat threshold and whether heat kill occurred.
- [ ] Heat-scaled pollination appears on contracts only where the engine publishes it; otherwise an honest unavailable state.
- [ ] Harvest reflects drought-depressed nectar.
- [ ] Hive, site, feed amount, frames and regime are bounded controls with units; the dome counter is text, not an input.
- [ ] The bloom heat row shows each crop's threshold and result, with a reason on below-threshold days.
- [ ] The hedge preview shows the desiccation estimate, contract risk and cost before commitment, and receipts keep the settled values.
- [ ] At 360 px the banner, dome card and hive cards have no horizontal overflow, with 44 px action targets.
- [ ] Axe reports no serious or critical violations with the harvest dialog open.

## Core dependencies (out of scope)

- Climate regime mutation, drought zeroing, flowering heat curves and calibrated extremes are engine-owned.
- Whether heat reaches apiary honey and pollination settlement is engine wiring; the UI shows the published values or an unavailable state.
- Honey grade and settlement remain engine authority.
