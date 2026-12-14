# Solar and wind electricity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/53-solar-wind-electricity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The core has a real field-to-energy conversion with capital, contracted floor, weather-linked settlement, a metered export leg and a booked decommission liability, but the dashboard shows none of it: there is no energy hub or project card, the payback and decommission numbers are dropped or mis-signed in the generic preview, the annual settlement tool is not a guided action, and the prompt's "flat contract" honesty rule no longer matches an engine whose revenue tracks the season's sun and wind above a 40% floor.

## What the prompt asks for

- Build an energy asset on a field with a clear capital cost, contract terms and annual revenue.
- Be honest about what drives revenue - a flat contracted payment, not the weather, unless the core links generation to weather.
- Show payback: years to recover capital, cumulative revenue and remaining contract term.
- Carry the decommission liability as a real future obligation, visible in net worth and settled at end of life.
- Make it a diversification decision: compare energy income with cropping the same field.
- An Energy hub with project cards, a conversion dialog with a crop comparison, a project detail timeline, a payment ticket, and a weather note.
- Warnings when decommission exceeds remaining payments and when the field is the best corn ground.
- Manual: Diversify > Energy and field detail. AI cockpit: the model's conversion, contract and revenue.
- A failed build leaves the field and cash unchanged with a reason.
- An empty state inviting a first array on a spare field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Energy hub with project cards and terms | no | no | no | Only a count badge `water-desk.tsx:446`; `ENERGY_RECORD` `water-desk.tsx:32` |
| Compare crop income with energy income | no | no | no | No crop-vs-energy comparison in `diversified-enterprises.ts:637-810` or the UI |
| Convert a field with capital, revenue, payback and decommission shown | partial | partial | no | Action `action-catalog.ts:843-851`; generic preview `action-dialog.tsx:264-357`; data `diversified-enterprises.ts:780-800` |
| Payback meter and cumulative revenue | no | no | no | `paybackYears` returned `diversified-enterprises.ts:792`; never rendered |
| Annual payment ticket in the inbox | partial | partial | no | `settle_energy_contracts` exists `diversification.ts:258-297`; only a generic specialist action `action-catalog.ts:1262-1277`, no ticket |
| Decommission liability in net worth and settled at end of life | partial | partial | no | Liability posted at build `diversified-enterprises.ts:724-740`; NAV buckets `finance-desk.tsx:773-800`; retire is only a specialist action `diversification.ts:641-726` |
| Weather note that is honest about revenue drivers | no | no | no | Weather summary only `farm-summary.tsx:83-87`; revenue is weather-linked `diversified-enterprises.ts:885-935` |
| Project detail with timeline and payment history | no | no | no | Site economics only through `get_enterprise_status` `diversification.ts:453-504` |
| Export leg credited and sellable | partial | partial | no | `sell_power_export` `action-catalog.ts:852-858`; export slice `observe-views.ts:1346-1356`; `market-desk.tsx:730` |
| Empty state | no | no | no | No energy empty state anywhere in `water-desk.tsx` |
| Model's conversion, contract and revenue | no | no | no | Transcript tool names only `protocol.ts:270-277` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- There is no Diversify hub and no energy hub. The Water & Energy desk is a water/irrigation desk with an energy count badge (`water-desk.tsx:26-32,446`); the only energy economics live in `get_enterprise_status` (`diversification.ts:453-504`), which no frontend file references.
- The conversion's best numbers never reach a player-facing surface. `convertFieldToEnergy` returns capital, annual revenue, `paybackYears`, `navDeltaCents`, decommission liability and its total (`diversified-enterprises.ts:780-800`), but the guided preview only builds a cents waterfall (`action-dialog.tsx:264-357`; `settlement-preview.ts:246-279`), so `paybackYears` (not cents) is dropped entirely.
- The decommission liability is shown as if it were income. `decommissionLiabilityCents` is a positive number in the result, so the waterfall renders it as a credit line next to capital (`settlement-preview.ts:224-229,262-279`), and Manual's grouped ticket puts every cents key under Money as a positive value (`preview-ticket.tsx:105-137,140-201`).
- Settlement has no designed entry: `settle_energy_contracts` (`diversification.ts:258-297`) is not a guided definition (`action-catalog.ts:48-947`); it is reachable only as a generic specialist action (`action-catalog.ts:1262-1277`) with a raw form and no payment ticket, so the annual cheque has no moment.
- Weather honesty has inverted. Revenue is `max(floor, contracted kWh x buy tariff)` with `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`, `ENERGY_GRID_EXPORT_SHARE = 0.5`, and a season solar total or wind multiplier passed from state (`diversified-enterprises.ts:885-935`; constants `108-110,284-301`). A card saying "this contract pays a flat annual amount" would now be false; the honest version is a floor plus weather-linked contract revenue plus a separate export meter.
- End of life has only a generic entry: `retire_enterprise` (`diversification.ts:641-726`) is a specialist action, not a guided definition, and the liability sits in `accounts_payable` (`diversified-enterprises.ts:724-740`) without any reserve card naming the amount against cash.
- The export leg is unexplained: `sell_power_export` is a one-click action (`action-catalog.ts:852-858`) with no note that half of generation is metered for export (`diversified-enterprises.ts:905-920`) and settled at the export tariff.
- No glossary terms for payback, capital recovery, capacity factor, decommission or contracted floor (`glossary.ts:18-427`).

## Proposed UX

- **Energy card** (Water & Energy tab, top): a `Projects (n)` strip of project chips - sun or turbine icon, field id, `48 kW`, `$X/yr contract`, `payback 6.4 yr` - plus a `Decommission reserve $Y` chip and a `Build` button. No card when there are no projects, only the invitation `A solar array can fit on a spare field.`
- **Conversion sheet** (Review of `Convert a field to energy`): field picker with soil and current use; a Solar/Wind toggle showing capital and contract per acre for each; a stacked money block - `Capital -$X`, `Contracted floor $Y/yr`, `Expected this season $Z/yr (estimate)`, `Export credit $E/yr (estimate)`, `Payback 6.4 years`, `Decommission liability -$D (reserve)`; a comparison row `Cropping this field earned $C last year`; and an amber note when the field's soil class is the farm's best.
- **Project detail**: a horizontal timeline from build day to contract end with settlement stamps, a payment history table, a cumulative-revenue-against-capital bar labeled `capital recovered`, a decommission reserve card (`$D reserved · cash $X · covered/uncovered`), and `Retire project` at end of life with its cash consequence.
- **Settlement ticket**: site, period, contracted kWh, export kWh, contract revenue, export credit, total posted, and the floor note when the floor was the payer.
- **Weather note** beside the project: today's sun or wind, then the honest sentence - `Your contract pays a 40% floor; above it, revenue follows this season's sun. Half of generation is metered for export.` - never "flat" unless the engine is flat.
- **Primary flow**: Water & Energy > Energy > Build > field > technology > conversion sheet > Confirm > project card > settlement day > payment ticket > project detail > end-of-life reserve.
- **Failure states**: `This field is under a growing crop` with `Harvest first` and `Choose another field`; `Not enough cash` with cash, the smaller staged-acreage option and `Borrow on the operating line`; `Already converted` linking to the project card.

## Data and server needs

- Surface `get_enterprise_status` (`diversification.ts:421-559`) as a typed `energy` desk view: project list, economics, weather, site status and total decommission liability.
- Type and render `sales.energyExport` (`protocol.ts:814` is `unknown`) so the export quote and digester revenue are readable, not a collapsed slice (`observe-views.ts:1346-1356`).
- Add `settle_energy_contracts` and `retire_enterprise` to the guided action definitions with previews, or accept that energy stays a specialist-tool feature.
- Give the conversion result a typed ticket that signs capital as a debit and decommission as a liability, and carries `paybackYears` as its own row (`diversified-enterprises.ts:780-800`).
- Expose the settlement breakdown (contracted kWh, export kWh, floor applied, weather inputs) from `settleEnergyContracts` (`diversified-enterprises.ts:970-995`).
- Report the decommission payable as a named NAV bucket so it is legible beside land and equipment (`finance-plan.ts:397-471`).
- Add glossary entries for payback, contracted floor, capacity factor and decommission (`glossary.ts:18-427`).

## Accessibility

- Keyboard path: Water & Energy > Energy > Build > field select > technology toggle > Review > Confirm > project card > payment ticket.
- Payback is text (`6.4 years`) plus a meter, never meter-only; the decommission liability is a signed number with the word `liability`.
- Capacity shows `kW` and `acres`, money is tabular, and the estimated season revenue is marked `estimate` in both modes.
- The weather note pairs the icon with the sentence; the turbine has no motion under `prefers-reduced-motion`.
- The timeline and project list have real list/table semantics, and the solar/wind toggle is operable without a mouse.
- Mode labels stay visible: `Guided Farm` on the card, `Manual · Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, knows a field can grow a crop or hold an asset, and knows net worth includes assets and liabilities.
- **Likely misconception:** the array is free money and the weather is just decoration - or the reverse, that the cheque is entirely weather. The truth is a floor plus weather-linked contract revenue plus an export leg, and the card must say it.
- **First success:** convert a spare low-value field into a tiny array, see the project card with its payback, and receive the first settlement ticket.
- **Teaching order:** compare crop income with energy income > read the contract and floor > convert > track payback > meet the decommission reserve > decide at end of life.
- **Safe practice:** the first array is small and guided on a low-value field, with the dry-run conversion sheet shown before confirmation.

## Usability risks

- **Converting the best crop ground for a thin contract** - prevention: the comparison row and a soil warning sit on the conversion sheet; recovery: cancel leaves the field unchanged.
- **Forgetting the decommission liability** - prevention: it is a signed row on the conversion sheet and a reserve card in project detail; recovery: the end-of-life card names the amount, the cash position and the retire action.
- **Misreading payback as profit** - prevention: the meter is labeled `capital recovered`, not income; recovery: project detail shows cumulative revenue against capital.
- **Misreading the decommission line as a credit** - prevention: it is styled and signed as a liability in a dedicated reserve row, never a generic Money line; recovery: the project card repeats `reserved` against cash.

## Emotional experience and pacing

- **Before:** sensible optimism about turning a spare corner into steady income.
- **During:** calm satisfaction as the payback meter fills year by year.
- **After:** security from the contract, then a sober beat at the decommission reserve.
- **Peak and ending:** the first settlement ticket is the peak; the end-of-life decommission decision is the ending. Remove any feeling that the array is free money.

## Juice and feedback moments

- **Build confirm** (level 2): the array assembles on the field tile while the payback ring zeroes in; reduced motion: instant tile with the payback number; sound: soft electrical hum, opt-in.
- **Settlement ticket** (level 2): the inbox ticket opens and cash counts up by the settled amount; reduced motion: final amount with the period highlighted; sound: none.
- **Payback milestone** (level 3, first time only): the meter crosses 100% with a `capital recovered` badge; reduced motion: badge appears without the sweep; sound: single chime, opt-in.
- **Decommission due** (level 2): the reserve card turns amber with the amount against cash; reduced motion: static card; sound: none.

## Open questions

- Should the game allow converting prime ground at all, or warn harder when soil is best-in-class?
- Is a floor-plus-weather contract understandable after two payments, or is a simple fixed contract the better teaching model?
- How should the decommission liability be shown in net worth so students grasp it without alarm?

## Acceptance criteria

- [ ] A student can compare crop income and energy income before converting a field.
- [ ] Conversion shows capital, annual payment, payback and decommission liability, each correctly signed, before confirmation.
- [ ] Settlements land in cash on the stated dates and produce a readable ticket.
- [ ] The decommission liability is visible in net worth and can be settled at end of life.
- [ ] The UI does not claim the payment is flat or fully weather-driven; it states the floor, the weather link and the export leg.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A failed build leaves the farm unchanged and names the blocker.

## Core dependencies (out of scope)

- Energy capital costs, annual revenue, contract terms and decommission amounts are engine/catalog values (`diversified-enterprises.ts:86-110`).
- Weather-linked generation and the contracted floor are engine settlement rules (`diversified-enterprises.ts:850-1000`); the UI can only explain them.
- Field conversion and energy-asset state come from the diversification engine.
- NAV treatment of energy assets and liabilities comes from scoring.
- Retiring an enterprise and discharging the payable is engine lifecycle work (`diversified-enterprises.ts:1360-1480`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Diversify hub and no energy hub. The Water & Energy desk is a water/irrigation desk with an energy count badge (`water-desk.tsx:26-32,446`); the only energy economics live in `get_enterprise_status` (`diversification.ts:453-504`), which no frontend file references.
  - The conversion's best numbers never reach a player-facing surface. `convertFieldToEnergy` returns capital, annual revenue, `paybackYears`, `navDeltaCents`, decommission liability and its total (`diversified-enterprises.ts:780-800`), but the guided preview only builds a cents waterfall (`action-dialog.tsx:264-357`; `settlement-preview.ts:246-279`), so `paybackYears` (not cents) is dropped entirely.
  - The decommission liability is shown as if it were income. `decommissionLiabilityCents` is a positive number in the result, so the waterfall renders it as a credit line next to capital (`settlement-preview.ts:224-229,262-279`), and Manual's grouped ticket puts every cents key under Money as a positive value (`preview-ticket.tsx:105-137,140-201`).
  - Settlement has no designed entry: `settle_energy_contracts` (`diversification.ts:258-297`) is not a guided definition (`action-catalog.ts:48-947`); it is reachable only as a generic specialist action (`action-catalog.ts:1262-1277`) with a raw form and no payment ticket, so the annual cheque has no moment.
  - Weather honesty has inverted. Revenue is `max(floor, contracted kWh x buy tariff)` with `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`, `ENERGY_GRID_EXPORT_SHARE = 0.5`, and a season solar total or wind multiplier passed from state (`diversified-enterprises.ts:885-935`; constants `108-110,284-301`). A card saying "this contract pays a flat annual amount" would now be false; the honest version is a floor plus weather-linked contract revenue plus a separate export meter.
  - End of life has only a generic entry: `retire_enterprise` (`diversification.ts:641-726`) is a specialist action, not a guided definition, and the liability sits in `accounts_payable` (`diversified-enterprises.ts:724-740`) without any reserve card naming the amount against cash.
  - The export leg is unexplained: `sell_power_export` is a one-click action (`action-catalog.ts:852-858`) with no note that half of generation is metered for export (`diversified-enterprises.ts:905-920`) and settled at the export tariff.
  - No glossary terms for payback, capital recovery, capacity factor, decommission or contracted floor (`glossary.ts:18-427`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
