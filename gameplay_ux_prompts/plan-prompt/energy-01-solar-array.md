# Solar array - gameplay UX prompt

> Adapted from `prompts/plan-prompt/energy-01-solar-array.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are turning a marginal field into a quiet money-maker: rows of panels drinking the sun while the rest of the farm does its seasonal work. The pleasure is watching a daily meter move with the weather, then cashing a settlement and an export cheque that you can trace back to sunshine.

## Goals

- Convert an eligible field into a solar site deliberately, knowing the capital and the decommission obligation.
- Understand generation: capacity, performance ratio and daily solar radiation.
- See the two income streams separately: the annual contracted settlement and the grid export.
- Learn why weather regimes change a season's output.
- Keep the site healthy through storms and condition loss.

## Where it appears

- **Guided Farm:** a Shop card under Energy ("Solar array"), a farm-map energy overlay, and an Energy Site card in holdings with "Settle contract" and "Sell export" suggested actions.
- **Manual:** the field action "Convert to energy site", the power panel, the export meter, and the enterprise status record.
- **AI cockpit:** the model's field choice, conversion, settlement and export calls, with generation and cash shown side by side.

## Core loop

1. **Notice:** an empty field is highlighted and the Energy card shows the site's capital, expected annual revenue and decommission note.
2. **Choose:** convert this field or compare another; build now or wait.
3. **Confirm:** a build preview with capital, decommission liability, expected kWh range and payback estimate.
4. **See:** the site card with capacity, condition, today's solar radiation, season-to-date kWh and meter.
5. **Next:** settle the annual contract, sell exported power, and watch condition and storm risk.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Convert field | Field action or Shop | Field, technology | Posts capital, creates the site and structure |
| View site | Holdings -> Energy | - | Capacity, condition, meter, due dates |
| Settle contract | Site card "Settle" | - | Annual contracted payment once per year |
| Sell export | Export meter card | - | Exports the metered share at the buy price |
| Inspect generation | Site card "Breakdown" | - | Capacity x performance x solar radiation |

## Screens and panels

- **Shop energy card:** solar icon, 12 kW/acre, $9,000/acre capital, $1,200/acre expected annual revenue, "requires an empty field", "10% decommission liability".
- **Field eligibility chip:** green "Eligible - empty", amber "Has a standing crop", amber "Already an energy site".
- **Build preview dialog:** capital, decommission estimate, expected annual kWh band, payback in years, and a plain note that the site replaces crop land.
- **Site card:** condition gauge, capacity, performance ratio, today's solar (MJ/m2), season kWh, settlement due date, export meter balance.
- **Generation breakdown popover:** "12 kW/ac x 0.8 x 14.2 MJ = X kWh today" with the weather regime named.
- **Export meter card:** metered kWh, 50% export share, $0.08/kWh, quote, and a Settle button.
- **Annual settlement receipt:** metered kWh, contracted floor applied or not, payment, and "already settled" state.

## Feedback and consequences

- **Before conversion:** full cost preview including the decommission liability, and a confirmation that names the field.
- **On conversion:** cash and NAV update visibly; the field disappears from crop planning and appears on the map as an energy site.
- **Daily:** the site card shows generation moving with weather, with a sparkline and a "why" tooltip.
- **Settlement:** the receipt explains the contracted floor in plain words ("your output was below the contracted floor, so you were paid the floor").
- **Storm event:** condition drops and an alert appears with a repair or inspect action.

## Progression and unlocks

- The first solar site unlocks at the Energy tutorial, after the player has a spare field.
- Wind unlocks alongside so the player can compare resource profiles.
- The export meter tutorial appears after the first settlement.
- Later, the digester unlocks for players with a herd.

## Failure and recovery

- Occupied field: "This field has a standing crop. Harvest or terminate it first." with a link to the field.
- Site cap reached: "You can run up to 20 energy sites. Retire one to build another." with a link to retirement.
- Insufficient cash: shows the shortfall and a link to finance options.
- Duplicate settlement: "This year's contract is already settled" with the receipt.
- Storm damage: a condition warning and a repair path; the site never silently pays full output.

## Workers and automation

- The site needs no crew, but a construction work order may reserve a machine or contractor for the conversion.
- The plan queue can schedule settlement each year; the advisor can remind, and the copilot can propose it for approval.

## Accessibility and comfort

- The generation number is announced with units and the regime name.
- Charts have a data table and a text summary.
- Keyboard path from map to site card to settlement.
- Color is not the only signal for condition or eligibility; reduced motion keeps the sparkline static.

## Acceptance criteria

- [ ] A student can convert a field and see the site on the map without reading JSON.
- [ ] The build preview shows capital, decommission liability and expected revenue before confirmation.
- [ ] Generation is explained as capacity x performance x weather, with today's value visible.
- [ ] Contract settlement and export are separate, labelled actions with receipts.
- [ ] Ineligible fields explain why and link to the fix.
- [ ] Duplicate settlement is refused with a friendly message, not a code.
- [ ] The site, its NAV and its cash survive a save and a year boundary.

## Core dependencies (out of scope)

- Solar radiation, weather regimes and the clear-sky curve must be exposed by the server.
- The contracted floor and buy price are server constants; the UI can only display the resulting receipt.
- Site condition loss, storm damage and decommission discharge are engine-side.
- Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle.
