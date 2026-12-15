# Wind turbine site - gameplay UX prompt

> Adapted from `prompts/plan-prompt/energy-02-wind-turbine.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You plant a turbine on a windy rise and let the prairie do the work. The appeal is the long game: a big capital outlay, a slow annual rhythm, and a cheque that follows the wind. It should feel like owning a small power station - visible, weather-driven, and worth checking every season.

## Goals

- Convert an eligible field into a wind site with eyes open about capital and decommission.
- Show that wind output comes from capacity, performance ratio and the season's wind resource.
- Separate the annual contracted settlement from grid export revenue.
- Make the wind resource and the applied multiplier legible, not mysterious.
- Keep the site healthy through storms and condition loss.

## Where it appears

- **Guided Farm:** a Shop card under Energy ("Wind turbine"), a map energy overlay, and a Wind Site card in holdings with "Settle contract" and "Sell export" suggested actions.
- **Manual:** "Convert to energy site" field action, power panel, export meter and enterprise status.
- **AI cockpit:** conversion, settlement and export calls with generation, wind multiplier and cash shown together.

## Core loop

1. **Notice:** the Energy card shows wind specifics - 6 kW/acre, 35% performance ratio, higher capital, expected revenue - and highlights empty fields.
2. **Choose:** convert a field, or compare wind vs solar before committing.
3. **Confirm:** a build preview with capital, decommission, expected annual kWh range and a wind-resource note.
4. **See:** the site card with capacity, condition, the season's wind multiplier, kWh and meter.
5. **Next:** settle annually, sell export, and respond to storm damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare energy types | Shop energy card | - | Side-by-side solar vs wind profile |
| Convert field | Field action or Shop | Field, technology | Posts capital and creates the wind site |
| View site | Holdings -> Energy | - | Capacity, condition, wind resource, meter |
| Settle contract | Site card "Settle" | - | Annual contracted payment, once per year |
| Sell export | Export meter card | - | Exports the metered share |
| Inspect generation | Site card "Breakdown" | - | Capacity x performance x 8,760 h x wind multiplier |

- **Compare and convert:** the compare sheet uses identical rows for solar and wind (capital, revenue, land use, weather dependence); the conversion field is a picker that keeps ineligible fields listed with their reason, and technology is a choice - never a typed id.
- **Settle and export:** both are one-click with the due date, "already settled" state and the metered share on the face of the button; no kWh or price field exists to type into.

## Screens and panels

- **Shop energy card:** wind icon, 6 kW/acre, 35% PR, $14,000/acre capital, $1,600/acre expected annual revenue, decommission note.
- **Compare sheet:** solar vs wind in capital, revenue, land use and weather dependence, so the choice is a real decision.
- **Build preview:** capital, decommission, expected kWh band, payback, and "replaces crop land" note.
- **Site card:** condition, capacity, season wind multiplier with a wind rose or sparkline, kWh, settlement due, export meter.
- **Generation breakdown:** "6 kW/ac x 0.35 x 8,760 h x 1.05 wind = X kWh" with the regime named (drought, wet, heat, cool).
- **Settlement receipt:** metered kWh, floor applied or not, payment, and an "already settled" state.
- **Export meter card:** meter, share, price and quote.

## Feedback and consequences

- **Before conversion:** the full cost preview and a field-naming confirmation.
- **Daily:** the wind resource indicator moves with weather; the player can see why a season is strong or weak.
- **Settlement:** the receipt explains the contracted floor in plain words.
- **Storm:** condition drops, an alert appears, and repair has a path. A storm must never pay out as if nothing happened.
- **Export:** the quote is always derived from the meter; the player cannot type a kWh or a price.
- **Deal before commitment:** the build preview shows capital, decommission, the expected kWh band and payback, with the wind-resource note labelled a long-run assumption, before the field is converted.
- **Receipt stage:** settlement ends inside the dialog with metered kWh, the multiplier applied, whether the floor applied, the payment and the ledger line; the export receipt resolves the quote into cash.

## Progression and unlocks

- Wind unlocks with solar at the Energy tutorial, framed as the higher-capital, weather-different alternative.
- The export meter tutorial appears after the first settlement.
- Advanced comparison unlocks after the player has built one of each.

## Failure and recovery

- Occupied field, site cap, insufficient cash and duplicate settlement all get a specific sentence and a link to the fix.
- Storm damage shows the lost condition and the repair action.
- A missing enabling tool ("settle the contract first") is shown as a greyed action with a reason, not a hidden button.

## Workers and automation

- No standing crew; conversion may book a construction machine or contractor.
- The plan queue can schedule annual settlement; the advisor can remind, and the copilot can propose it for approval.

## Accessibility and comfort

- The wind multiplier is announced with units and regime name.
- Charts provide a data table and a text summary.
- Keyboard path from map to site to settlement; condition uses text plus color; reduced motion keeps the wind rose static.
- The compare sheet stacks to one column at 360 px with no horizontal overflow, and the wind rose keeps its data table and text summary.
- Axe reports no serious or critical violations in the site card; the multiplier's accessible name includes its regime ("1.05 wind multiplier, cool season").

## Player mental model and learnability

- **Prerequisites:** the student has seen the solar card, owns an empty field, and knows a settlement is annual.
- **Likely misconception:** wind is just solar at night. The compare sheet and generation breakdown must show the season wind multiplier and the 35% performance ratio.
- **First success:** compare solar and wind, build one turbine, and read the first settlement with the wind multiplier named.
- **Teaching order:** the resource profile, capital versus solar, the generation formula, multiplier and regimes, settlement versus export, storm repair.
- **Safe practice:** the side-by-side compare sheet shows both profiles before conversion, and the build preview shows payback with the decommission estimate.

## Usability risks

- **Choosing wind blind** - prevention: the compare sheet sets capital, revenue, land use and weather dependence side by side; recovery: the site card shows the season multiplier so the choice can be judged.
- **Reading the multiplier as a price** - prevention: the breakdown reads "6 kW/ac x 0.35 x 8,760 h x 1.05 wind = X kWh"; recovery: the settlement receipt reconciles metered kWh to payment.
- **Missing storm damage** - prevention: condition drops and an alert appears; recovery: the repair action is offered, and the site never pays as if nothing happened.
- **Settling twice** - prevention: the due date and "already settled" state; recovery: the receipt opens with a specific sentence.
- **The expected kWh band read as a promise** - prevention: every pre-settlement figure is labelled a band and the receipt shows the settled kWh; recovery: the receipt names the wind regime that made the difference.
- **A missing wind reading shown as zero** - prevention: the multiplier chip says "no reading" instead of 0.00 and the breakdown explains it; recovery: the site card retries at the next phase.

## Emotional experience and pacing

- **Before:** the long-game appeal of a big capital bet on a windy rise.
- **During:** patient watching; the wind rose and multiplier make the season feel alive.
- **After:** either a strong cheque or an honest weak-wind year.
- **Peak and ending:** the settlement receipt is the peak; the export sale is the ending. Remove the feeling that the turbine is a lottery ticket.

## Juice and feedback moments

- **Turbine built** (level 3): the tower appears on the rise and the NAV line updates; reduced motion: map marker and cash update; sound: opt-in construction clunk.
- **Wind multiplier shifts** (level 1): the wind rose turns and the multiplier updates with its regime name; reduced motion: static rose with the number; sound: none.
- **Settlement receipt** (level 2): metered kWh resolves into the floor or the payment; reduced motion: final numbers; sound: opt-in register chime.

## Open questions

- Is the 6 kW/acre versus 12 kW/acre difference clear enough to make solar-versus-wind a real choice?
- Do players notice the wind multiplier before the first settlement, or only in the receipt?
- How much should storm repair cost before a windy site feels cursed?

## Acceptance criteria

- [ ] A student can build a wind site and see it on the map without reading JSON.
- [ ] The build preview shows capital, decommission and expected revenue before confirmation.
- [ ] The applied wind multiplier is visible in the site status or generation breakdown.
- [ ] Settlement and export are separate, labelled actions with receipts.
- [ ] Duplicate settlement is refused with a friendly explanation.
- [ ] Storm damage is visible and repairable, never silently ignored.
- [ ] Site NAV, cash and meter survive save and year boundary.
- [ ] The compare sheet shows solar and wind on identical rows and stacks without overflow at 360 px.
- [ ] Capital, decommission and the expected kWh band are labelled estimates before conversion.
- [ ] The site card at 360 px is axe clean and the generation formula is unit-labelled end to end.
- [ ] Settlement and export receipts stay in the dialog and reconcile to the meter.
- [ ] No player surface accepts a typed kWh, price or technology id.

## Core dependencies (out of scope)

- The wind resource multiplier and its regime values must be exposed by the server and applied at settlement; the UI can only show what is published.
- Contracted floor and buy price are server constants.
- Site condition, storm damage and decommission discharge are engine-side.
- Whether the power-continuity NAV bucket has a producer is a core question.
