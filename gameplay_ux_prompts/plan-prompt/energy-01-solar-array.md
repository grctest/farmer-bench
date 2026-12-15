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

- **Conversion form:** the field is a picker filtered to empty fields, and ineligible fields stay listed with their reason ("standing crop", "already an energy site"); technology defaults to solar with its kW/acre and capital shown beside the choice - no typed technology id.
- **Settle and export controls:** both are one-click actions whose buttons carry the amount, the due date and the "already settled" state on their face; the export button shows the metered share and the price before it is pressed.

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
- **Deal before commitment:** the build preview puts capital, the decommission liability, the expected annual kWh band (labelled a band) and payback in years on one card before the field is converted.
- **Receipt stage:** conversion and settlement each end on a receipt inside the dialog - cash and NAV before/after, the decommission line, metered kWh and whether the floor applied - with "Back to site".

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
- The build preview and site card fit 360 px with no horizontal overflow; the convert, settle and export buttons are at least 44 px targets.
- Axe reports no serious or critical violations in the site card; the generation figure's accessible name includes its unit and regime ("38 kWh today, clear sky"), matching the visible line.

## Player mental model and learnability

- **Prerequisites:** the student owns a spare empty field, has seen the Energy shop card, and can read a Holdings row.
- **Likely misconception:** the panels pay whatever the weather gives. The site card must separate contracted settlement from export and show capacity × performance × radiation.
- **First success:** convert one field, see the structure on the map, and collect a first annual settlement receipt.
- **Teaching order:** eligible field, capital and decommission liability, generation breakdown, the two income streams, weather regimes, condition and storms.
- **Safe practice:** the build preview shows payback and the decommission estimate before confirmation, and wind can be compared in the same shop.

## Usability risks

- **Converting without seeing the decommission liability** - prevention: the preview lists it beside capital; recovery: the receipt and enterprise record keep it visible.
- **Reading the meter as profit** - prevention: the export card labels metered kWh, the 50% share and $0.08/kWh; recovery: the settlement receipt reconciles what was paid.
- **Expecting a settlement twice** - prevention: the site card shows the due date and "already settled"; recovery: the duplicate attempt opens the receipt with a friendly message.
- **Ignoring storm damage** - prevention: a condition warning and alert appear after a storm; recovery: a repair or inspect action restores the path, and the site never pays full output meanwhile.
- **The expected annual revenue read as settled** - prevention: the shop and preview label it "expected" and pair it with the kWh band; recovery: the settlement receipt reconciles the metered number.
- **A Settle button disabled with no visible reason** - prevention: it reads "Settles 1 May" or "Already settled this year"; recovery: the same line opens the prior receipt.

## Emotional experience and pacing

- **Before:** quiet ambition - a marginal field becoming a money-maker.
- **During:** calm monitoring; the daily meter is the small heartbeat.
- **After:** satisfaction at a traceable cheque - sunshine to cash.
- **Peak and ending:** the annual settlement receipt is the peak; the export sale is the ending. Remove the feeling that the site is passive income with nothing to watch.

## Juice and feedback moments

- **Conversion completes** (level 3): the field flips to a panel array on the map and the NAV line updates; reduced motion: map marker and cash update; sound: opt-in construction clunk.
- **Daily generation meter** (level 1): the meter advances with today's MJ/m2 and a "why" tooltip; reduced motion: static number with the regime name; sound: none.
- **Settlement receipt** (level 2): metered kWh and the applied floor resolve into the payment; reduced motion: final numbers; sound: opt-in register chime.

## Open questions

- Is a 12 kW/acre site small enough that the first one feels affordable after the tutorial?
- Does the contracted-floor explanation land when the student sees it only once a year?
- Should the decommission liability be shown as a number, as a future task, or both?

## Acceptance criteria

- [ ] A student can convert a field and see the site on the map without reading JSON.
- [ ] The build preview shows capital, decommission liability and expected revenue before confirmation.
- [ ] Generation is explained as capacity x performance x weather, with today's value visible.
- [ ] Contract settlement and export are separate, labelled actions with receipts.
- [ ] Ineligible fields explain why and link to the fix.
- [ ] Duplicate settlement is refused with a friendly message, not a code.
- [ ] The site, its NAV and its cash survive a save and a year boundary.
- [ ] The field picker lists ineligible fields with their reason instead of hiding them.
- [ ] Capital, decommission liability and the expected kWh band are labelled estimates and visible before conversion.
- [ ] Settle and export are separate one-click actions whose receipts stay in the dialog.
- [ ] The site card at 360 px has no horizontal overflow and no serious or critical axe violations.
- [ ] The generation line is unit-labelled and its accessible name matches the visible text.

## Core dependencies (out of scope)

- Solar radiation, weather regimes and the clear-sky curve must be exposed by the server.
- The contracted floor and buy price are server constants; the UI can only display the resulting receipt.
- Site condition loss, storm damage and decommission discharge are engine-side.
- Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle.
