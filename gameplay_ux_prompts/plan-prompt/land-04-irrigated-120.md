# Irrigated 120 - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-04-irrigated-120.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is the ground that can make corn in a drought: 120 acres of A+ soil under a pivot, if you keep the water flowing and the pipe intact. You check the moisture, set the irrigation schedule by growth stage, and race the first hard freeze to winterise before the pipe bursts.

## Goals

- Present the premium irrigated parcel: A+ soil, pivot feature, high price and high rent.
- Make water the central resource: water rights must be secured, irrigation scheduled by stage, and the pivot maintained.
- Show the seasonal deadline: winterisation before the freeze, with a visible countdown.
- Let a burst pipe be a costly, repairable event, not a silent loss.
- Keep the economics honest: the premium price is paid for a reason, and the reason must be visible.

## Where it appears

- **Guided Farm:** irrigated parcel card with `A+ soil` and `Pivot` chips; `Irrigation` card in the field drawer; `Winterize pivot` alert with a countdown; burst-pipe event in the Inbox; water-right status card.
- **Manual:** `More tools` -> `Water` -> `Irrigate` / `Winterize` / `Inspect pivot`; water-right form; field drawer tabs.
- **AI cockpit:** an irrigation view with stage weights, pivot runtime, water use and the model's scheduling decisions.

## Core loop

1. **Inspect** - the parcel card shows `120 ac - A+ soil - Irrigation pivot - $6,800/ac`, and the water card shows the right and its status.
2. **Secure** - lease or buy the parcel and confirm the water right.
3. **Schedule** - the crop stage card suggests a depth; the player sets a pivot run and sees the water used and expected stress relief.
4. **Watch** - the weather panel shows rain, wind and the first freeze date; the pivot runs, and a pressure alert or burst pipe appears if something fails.
5. **Close the season** - winterise before Day 280, repair if needed, then harvest and compare with a dry-land field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View parcel | Farm map / Holdings | - | Acres, A+ soil, pivot, price, tenure |
| Secure water right | Water card | Confirm | Activates irrigation for the parcel |
| Irrigate | Field -> Irrigation | Acres, depth, stage | Runs the pivot and counts water use |
| Inspect pivot | Field -> Water | - | Condition, last service, pressure |
| Repair pivot | Alert | Confirm | Restores the pivot after damage |
| Winterize | Irrigation card | Confirm | Protects the pivot before the freeze |
| Buy or lease | Parcel card | Down payment / term | Secures the parcel |
| Sell parcel | Parcel card | Confirm | Net cash, lien, capital gain |

- **Irrigation depth:** a bounded number in `mm` (or the setting's unit), defaulted to the stage's recommended depth, with the acres fixed to the field and the water use computed live; a slider is offered because the range is small and bounded.
- **Stage picker:** the growth stage is chosen from the strip of stages the engine knows, with the recommended depth per stage beside each; no free-text stage.
- **Winterize and repair:** both are confirms that state the cost and what they protect before they post; the water right is chosen by parcel, not by right id.

## Screens and panels

- **Parcel card:** acres, `A+ soil`, `Irrigation pivot`, market value, rent, mortgage and tenure.
- **Water-right card:** right id, status (`Active`, `Pending`, `Needs renewal`), the fields it covers and the next step.
- **Irrigation card:** stage name, recommended depth, days since last irrigation, soil moisture, pivot runtime and water used this season.
- **Stage schedule:** a strip of growth stages with the suggested depth per stage and a `Today` marker.
- **Pivot panel:** condition bar, last service, pressure, coverage map and `Winterize` before the freeze.
- **Freeze countdown:** `First freeze expected Day 290 - winterize by Day 280`, with a red state after the deadline.
- **History and zones:** the last four seasons and up to six zones with yield potential.
- **Auction row and quotes:** reserve per acre, A+ rent multiplier in words, bids, and the purchase/sale breakdown.

## Feedback and consequences

- **Before buying:** price, closing costs, down payment, mortgage and why the ground is premium (A+ soil, pivot, water).
- **Before irrigating:** expected water use, stage need, rain forecast and the wind window.
- **After irrigating:** the soil moisture rises, the stress indicator falls and a journal line posts the water use.
- **Burst pipe:** `Pivot pipe burst on 20 acres - repair $X` with a repair action and a stress warning if ignored.
- **Warnings:** `Water right pending - irrigation unavailable`, `Winterize within 5 days`, `Working the field may damage the pivot`.
- **At sale:** price paid, improvements, revenue and the capital gain.

- **In-dialog receipt:** an irrigation run ends in a receipt with the stage, depth, acres, water used and the stress indicator before -> after; winterisation and repair end in receipts with cost and protected state.
- **Deal before commitment:** the irrigation confirm shows water use, stage need, rain forecast and wind before the pivot runs, and the purchase quote shows the premium's reasons (A+ soil, pivot, water) beside the price.
- **Water honesty:** the water-right card states `Active`, `Pending` or `Needs renewal` in words with the next step, and water used is shown against the right's allowance rather than as an unqualified total.

## Progression and unlocks

- Unlocks when the parcel is listed or through the `Keep the water on` objective.
- Tutorial 1: read the water right. Tutorial 2: irrigate one stage. Tutorial 3: winterise before the freeze.
- Later layers: a pivot controller automation, zone-variable irrigation, and a `Water manager` badge.

## Failure and recovery

- `No active water right - irrigation unavailable.` Offers to secure it.
- `The pivot is damaged.` Shows the acres, cost and `Repair`.
- `Winterisation deadline missed - the pivot may burst.` Offers an emergency winterise with a cost.
- `This field is not planted - nothing needs water.` Offers another field.
- A rejected action changes no water, cash or ownership.

## Workers and automation

- Pivot service and winterisation run as work orders with a crew and machine.
- A pivot controller automation can irrigate on a moisture threshold; the player sets the policy.
- In AI mode the cockpit shows the model's irrigation depths, timing and the water budget it saw.

## Accessibility and comfort

- Water use shows litres, mm or acre-feet per the setting, with the unit.
- Stage and moisture states carry words as well as colour.
- The freeze countdown is text plus a date, not just a red bar.
- The coverage map has a table equivalent with acres and depth.
- Reduced motion keeps the pivot map static.

- Keyboard path: parcel card -> irrigation card -> depth field and stage picker -> confirm -> receipt, returning focus to the irrigation card; the freeze countdown is readable text in the tab order.
- At 360 px the stage strip scrolls as a labelled list (not a clipped bar) with no page overflow, the depth slider keeps a 44 px thumb and a numeric twin, axe is clean for serious/critical, and the coverage map's table equivalent is reachable without the map.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that irrigation equipment exists.
- **Likely misconception:** the pivot makes water unlimited. The water-right card must show the right's status before irrigation, and the irrigation card must show water used against the stage need.
- **First success:** secure the water right, irrigate one stage at the suggested depth, and see the stress indicator fall.
- **Teaching order:** read the water right, irrigate by stage, inspect the pivot, winterise before the freeze, repair a burst pipe.
- **Safe practice:** the irrigation card previews water use, rain forecast and wind before the pivot runs.

## Usability risks

- **Irrigating with a pending right** - prevention: the water-right status gates the action and explains the next step; recovery: the card offers to secure or renew the right.
- **Missing the winterisation deadline** - prevention: the freeze countdown is text plus a date with a red state after Day 280; recovery: an emergency winterise is offered at a cost and burst-pipe repair stays available.
- **Trusting the pivot condition bar as enough** - prevention: pressure and last service sit beside condition; recovery: a burst pipe alert names the acres and the repair cost with a stress warning if ignored.
- **A pending water right that looks active** - prevention: the status is a word plus a chip, and `Irrigate` is disabled with `Secure the water right first` and a link; recovery: the card offers to secure or renew it.
- **Water used read against nothing** - prevention: water used is shown against the right's allowance and the stage need, with the unit (`mm`, `acre-ft`); recovery: the season line reconciles the total.
- **The freeze countdown mistaken for a forecast certainty** - prevention: the date is labelled fixed or forecast (`expected`) with the uncertainty stated; recovery: emergency winterisation is offered at a cost after the deadline.

## Emotional experience and pacing

- **Before:** awe at A+ ground under a pivot.
- **During:** control - stage, depth, weather, pressure.
- **After:** the satisfaction of a drought-proofed field, or the scramble of a freeze.
- **Peak and ending:** the freeze countdown before winterisation is the peak; the harvest comparison with dry-land is the ending.

## Juice and feedback moments

- **Irrigation runs** (level 2): soil moisture rises and the stress indicator falls with the water-used line; reduced motion: instant values; sound: none.
- **Winterisation confirmed** (level 2): the pivot panel shows protected and the countdown clears; reduced motion: same; sound: none.
- **Burst pipe** (level 2): the damage overlay shows the affected acres with a repair action; reduced motion: static overlay; sound: optional alert with a visual equivalent.

## Open questions

- Should the water right ever be denied, or always obtainable at a price?
- How does a student learn the stage-specific depths without feeling quizzed?
- Is the freeze date fixed, forecast, or both, and how much uncertainty should the player see?

## Acceptance criteria

- [ ] A student can explain why A+ irrigated ground costs more than dry-land parcels.
- [ ] The water right, its status and the next step are visible before irrigation.
- [ ] Irrigation choices are tied to growth stage, moisture and weather, with water use shown.
- [ ] The winterisation deadline is visible and missing it has a real consequence.
- [ ] A burst pipe is an actionable repair, not a silent loss.
- [ ] Purchase, sale and water costs settle exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] The irrigation and parcel dialogs share one shell, and no water-right id, stage code or tool name appears on a player surface.
- [ ] Depth is bounded, unit-labelled and defaulted to the stage recommendation, and water used is shown against the right's allowance.
- [ ] An irrigation run ends in a receipt with water used and stress before -> after; the freeze date is labelled fixed or forecast.
- [ ] 360 px has no horizontal overflow with the stage strip as a list, axe is clean for serious/critical, and a test names "irrigation is unavailable while the water right is pending".

## Core dependencies (out of scope)

- The parcel catalog values, water-right rules, irrigation physics, soil moisture, stage weights, pivot failure and frost dates are engine-owned.
- Whether a pivot controller exists as an automation asset is a separate automation feature.
- A+ rent multipliers, auction bids and NAV are engine scoring.
- The setback and water permit rules around the pivot are engine and community rules.
