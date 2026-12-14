# Wind turbine site - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-02-wind-turbine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a student can convert an empty field to wind, settle the annual contract and sell the export through generic tool forms, but the wind site card, the wind-resource explanation, the solar-vs-wind comparison and the designed settlement receipt do not exist.

## What the prompt asks for

- Convert an eligible field into a wind site with capital and decommission obligations stated before commitment.
- Explain wind output as capacity x performance ratio x 8,760 h x the season's wind multiplier.
- Keep the annual contracted settlement and the grid-export cheque as two separate, traceable income streams.
- Make the season wind resource and the applied multiplier legible, with its weather regime named.
- Keep the site healthy through storms and condition loss, with a visible alert and a repair path.
- Guided Farm: a Shop Energy card, a map energy overlay and a Wind Site card with Settle and Sell export actions.
- Manual: a convert action, power panel, export meter and enterprise status.
- AI cockpit: conversion, settlement and export calls with generation, wind multiplier and cash shown together.
- Explain occupied fields, the site cap, insufficient cash and duplicate settlement with a specific sentence and a next action.
- Keep site NAV, cash and meter durable across save and year boundary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Convert an empty field to wind | partial | partial | partial | `Convert a field to energy` action with a Field target and a Technology select (`action-catalog.ts:843`); `convert_field_to_energy` schema (`diversification.ts:190`) |
| Discover wind in the Shop | no | no | no | Shop > Equipment is one button to `buy_machine` (`shop-dialog.tsx:124-131`); no Energy tab or wind card |
| Compare solar vs wind | no | no | no | No compare component; `ENERGY_ECONOMICS` exists only server-side (`diversified-enterprises.ts:86-95`) |
| Build preview: capital, decommission, payback | partial | partial | no | Generic dry-run preview (`manager.ts:697-760`); quote has `capitalCents`/`annualRevenueCents` but no expected kWh band or payback line |
| Wind site card (capacity, condition, multiplier, meter) | no | no | no | No site card; `energySiteStatus` is only returned by `get_enterprise_status` (`diversification.ts:476-504`) and is not projected |
| Generation breakdown with wind regime | no | no | no | `windResourceMultiplier` is server-only (`diversified-enterprises.ts:143-150`); seven-day `windMs` exists (`protocol.ts:1150-1165`) but is not shown |
| Settle the annual contract | yes | yes | partial | `settle_energy_contracts` specialist tool (`diversification.ts:261`) |
| Settlement receipt and already-settled state | no | partial | no | Details are a collapsed raw list (`journal-panel.tsx:202-220`); no ticket is built because there is no net field (`settlement-preview.ts:148-200`) |
| Sell the export separately | yes | yes | partial | `Sell surplus power` action (`action-catalog.ts:852`); `sell_power_export`/alias (`diversification.ts:301-323`) |
| Grid outage and lien states | partial | partial | partial | `powerExportLienBlock` (`diversification.ts:90-96`); `GRID_DOWN` in `power-system.ts:664`; no banner in the game |
| Storm damage, repair, map presence | partial | partial | no | Structure records carry condition; `get_structure_status` (`infrastructure.ts:448`) and `repair_structure` exist as tools; map shows housings only (`view-model.ts:227-245`) |
| Persist site, NAV, cash and meter | yes | yes | partial | Session persistence (`manager.ts`); cockpit shows job logs, not farm state |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- There is no Energy shop card at all: `shop-dialog.tsx:124-131` sends the player to a machinery purchase, so wind is discoverable only by opening the market chore list or More tools.
- The farm map has no energy overlay. `fieldTiles` ignores `field.energyUse` (`view-model.ts:130`) and `buildingTiles` maps only housings (`view-model.ts:227-245`), so a converted field keeps looking like a fallow field.
- No Wind Site card: sites exist as generic `energySite` records and a raw `Energy export` engine slice (`market-desk.tsx:730`), never as an entity with capacity, condition, multiplier and meter together.
- The wind resource is invisible. Guided Farm shows no wind at all; the seven-day `windMs` in `WeatherView.days` is unused, and the applied multiplier appears only once a year inside collapsed settlement details.
- No solar-vs-wind compare sheet: the 6 kW/acre vs 12 kW/acre capacity, 35% vs 80% performance ratio, $14,000 vs $9,000 capital and different weather dependence are never shown side by side.
- The settlement receipt is undressed: `revenueCents`, `kwhGenerated`, `windMultiplier` and `contractedKwh` arrive in `details` (`diversified-enterprises.ts:1005-1025`) but only as a raw `<details>` table with camelCase keys.
- The export meter is split from the power panel: `energyExport` (meter, tariff, credit) renders in the Market Desk (`observe-views.ts:1345-1358`) while `PowerPanel` shows generator fuel and backup (`power-panel.tsx:112-285`); neither shows the other.
- Storm and condition loss have no energy-specific surface: the derated capacity factor exists (`infrastructure.ts:453-480`) but there is no alert, no repair call to action on the site, and no "this settlement was reduced" line.
- Codes such as `ALREADY_SETTLED`, `GRID_DOWN` and `NO_POWER_EXPORT` fall through to title-cased sentences (`language.ts:36-43`), so the player reads "Grid down." with no cause or next step.
- The field target picker lists every field with only crop and stage (`action-catalog.ts:951-966`), so an energy site is selectable and fails with `ALREADY_CONVERTED` instead of being filtered or explained.

## Proposed UX

- **Shop > Energy tab** with Solar and Wind cards side by side. The wind card shows a turbine glyph, "6 kW/acre", "35% performance ratio", "$14,000/acre capital", "$1,600/acre expected annual revenue (estimate)", a decommission note, and a `Compare` button; the solar card mirrors it.
- **Compare sheet**: capital, acres needed, expected annual revenue band, payback years, capacity and performance ratio, land use, weather dependence in one sentence ("wind earns from the season mean, solar from sunshine"), and NAV delta. No column is styled as the winner; the summary names the tradeoff.
- **Eligibility in the field picker and map**: each field row shows `empty - eligible`, `standing crop - terminate first`, or `wind site - inspect`; ineligible rows stay visible with the reason and a link, never silently dropped.
- **Build preview dialog** (`Review` stage): field name and acres, capital, decommission liability, expected kWh band using the 0.4-1.6 multiplier range, payback, cash after, "this field stops cropping" note, and a confirm that names the field.
- **Wind Site card** in the Office Water & Energy tab and in a small Guided Farm holdings rail: condition ring with a number, capacity kW, performance ratio, season wind mean and multiplier with a small wind rose, last settled kWh and multiplier, settlement due day, export meter kWh, quote in dollars, and `Settle contract`, `Sell export`, `Breakdown`, `Repair` actions.
- **Generation breakdown** popover: "6 kW/ac x 160 ac = 960 kW; x 0.35 = 336 kW; x 8,760 h = 2,943,360 kWh; x 1.05 wind = 3,090,528 kWh; x 0.97 condition = 2,997,812 kWh", with the regime named (drought, wet, heat, cool) and the 6 m/s reference stated.
- **Settlement receipt** in the inbox: metered kWh, condition factor, the 50% export split, contracted kWh, the applied floor (shown as a dollar guarantee with "applied" or "not needed"), the payment, and an "already settled this year" state that links to the receipt.
- **Export meter card** inside PowerPanel: meter kWh, "50% of generated power is exported", "$0.08/kWh", "worth $X now", and a Sell button whose disabled reason is grid down, lien, or nothing metered; the receipt itemizes gross, lien held, and net.
- **Storm state** on the site card: condition drop with cause, capacity derated %, repair quote and downtime, and a line in the next settlement receipt saying how many dollars the damage cost.
- Primary flow: notice an empty field -> Shop > Energy -> compare -> choose wind -> preview and confirm the named field -> site appears on the map -> daily wind rose -> annual settle -> receipt -> export meter -> sell -> export receipt.

## Data and server needs

- Project an `EnergySiteView` into `TurnContext` (id, fieldId, technology, acres, capacityKw, performanceRatio, condition, capacityFactor, annualRevenueCents, decommissionLiabilityCents, settlementDueDay, lastSettledYearIndex, lastSettledWindMultiplier, lastSettledKwhGenerated) from the payload already built in `get_enterprise_status` (`diversification.ts:476-504`); add it to `protocol.ts`.
- Project the power state and quote (gridUp, cause, outageDaysRemaining, exportMeterKwh, tariffCentsPerKwh, creditCents, exportedKwh, lastExportDay) from `get_power_status` (`operations.ts:877-948`) so PowerPanel and Market Desk read one source.
- Project `energyExport` as a typed slice rather than `unknown` (`protocol.ts:814`), and move it next to the power panel.
- Expose a running season wind mean or a labelled estimate; the settlement multiplier is computed from 365 days at settlement (`diversified-enterprises.ts:152-168`), so today the UI can honestly show only the seven-day `windMs` and the last settled multiplier.
- Name the technology in the structure record: `convertFieldToEnergy` stores `${technology} energy installation` (`diversified-enterprises.ts:735-742`); a wind site should read "Wind turbine".
- Add `energyUse` to the field projection so map tiles and the field picker can show an energy state, and render diversified structures as map tiles.
- Add named preview details for `convert_field_to_energy`: payback years, expected kWh band, decommission, and cash after (`energyConversionQuote` already returns most of it, `diversified-enterprises.ts:170-200`).
- Extend `settlement-preview.ts` with an energy receipt shape (metered kWh, floor applied, payment) instead of relying on a `netCents` key it will never see.
- Keep seed redaction in `observation.ts#redactSeeds`; no new route is needed because `GET /api/sessions/:sessionId` already returns the context.

## Accessibility

- The multiplier is announced as "wind multiplier 1.05, regime cool", with units and the 6 m/s reference, not as a bare number.
- The wind rose has a data table and a one-line text summary; charts never carry meaning alone.
- Keyboard path: Shop tab -> compare -> field picker -> preview -> site card -> settle -> export, with focus returned to the site card after each receipt.
- Condition and eligibility pair text with an icon; color is never the only signal.
- Reduced motion freezes the rose and the meter sweep; numbers are tabular so count-ups do not shift the layout.

## Player mental model and learnability

- **Prerequisites:** the student has seen the solar card, owns an empty field, and knows a settlement is annual rather than daily.
- **Likely misconception:** wind is just solar at night, or the wind multiplier is a price per kWh. The compare sheet and the breakdown must show the 35% performance ratio, the season mean and the multiplier as an output factor.
- **First success:** compare solar and wind, build one turbine, and read the first settlement receipt with the multiplier named and the floor explained.
- **Teaching order:** resource profile -> capital versus solar -> generation formula -> multiplier and regimes -> settlement versus export -> storm repair.
- **Safe practice:** the compare sheet shows both profiles before conversion, and the build preview shows the kWh band, payback and decommission before a field is committed.
- **Mode clarity:** the advisor may remind and the copilot may propose settlement, always labelled as advice with the player approving; the AI cockpit shows the model's calls under its own autonomy label and never borrows the Guided Farm voice.

## Usability risks

- **Choosing wind blind** - prevention: the compare sheet puts capital, revenue, land use and weather dependence side by side; recovery: the site card shows the season multiplier so the choice can be judged later.
- **Reading the multiplier as a price** - prevention: the breakdown writes the formula with units and ends in kWh, not dollars; recovery: the receipt reconciles metered kWh to payment and names the floor.
- **Missing storm damage** - prevention: condition drops with a cause chip and a repair action on the site card; recovery: the next receipt states the dollars lost, and the site never pays as if nothing happened.
- **Settling twice** - prevention: the due date and "settled for this year" state on the card; recovery: the duplicate opens the prior receipt with a friendly sentence.
- **Treating expected revenue as settled income** - prevention: the shop card and preview label the annual revenue as an estimate with a kWh band; recovery: the receipt prints the actual payment and the applied floor.

## Emotional experience and pacing

- **Before:** the long-game appeal of a big capital bet on a windy rise.
- **During:** patient watching; the wind rose and multiplier make the season feel alive rather than idle.
- **After:** either a strong cheque or an honest weak-wind year, both traceable to the season.
- **Peak and ending:** the settlement receipt is the peak; the export sale is the ending. Remove the feeling that the turbine is a lottery ticket by always showing what drove the number.

## Juice and feedback moments

- **Turbine built** (level 3 on the first site, level 2 after): the tower appears on the map tile and the NAV line updates; reduced motion: map marker and cash update; sound: opt-in construction clunk.
- **Wind multiplier shifts** (level 1): the wind rose turns and the multiplier updates with its regime name; reduced motion: static rose with the number; sound: none.
- **Settlement receipt** (level 2): metered kWh resolves into the floor or the payment, line by line, ending on the settled value; reduced motion: final numbers; sound: opt-in register chime.

## Open questions

- Is 6 kW/acre versus 12 kW/acre and 35% versus 80% performance ratio clear enough to make solar-versus-wind a real decision rather than a color choice?
- Do players notice the wind multiplier before the first settlement, or only in the receipt?
- How much storm repair cost can a windy site carry before it feels cursed rather than risky?

## Acceptance criteria

- [ ] A student can convert an empty field to wind and see the site on the map without reading JSON or a tool name.
- [ ] The build preview shows capital, decommission and an expected kWh band before the confirm.
- [ ] Solar and wind can be compared on capital, revenue, capacity, performance ratio and weather dependence.
- [ ] The applied wind multiplier is visible with units and a regime name before and in the settlement.
- [ ] Settlement and export are separate, labelled actions with receipts that reconcile.
- [ ] Duplicate settlement is refused with a friendly sentence and a link to the prior receipt.
- [ ] Storm damage is visible, priced and repairable, never silently ignored.
- [ ] Site NAV, cash and meter survive save and year boundary.

## Core dependencies (out of scope)

- The wind resource multiplier and its regime values must be exposed by the server and applied at settlement; the UI can only show what is published.
- Contracted floor, buy price and export tariff are server constants (`diversified-enterprises.ts:108`, `power-system.ts:56-59`).
- Site condition, storm damage and decommission discharge are engine-side.
- Whether the power-continuity NAV bucket has a producer is a core question the UI cannot settle.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
  - energy site card
- **Still open** (this report's own Gaps):
  - There is no Energy shop card at all: `shop-dialog.tsx:124-131` sends the player to a machinery purchase, so wind is discoverable only by opening the market chore list or More tools. - still open
  - The farm map has no energy overlay. `fieldTiles` ignores `field.energyUse` (`view-model.ts:130`) and `buildingTiles` maps only housings (`view-model.ts:227-245`), so a converted field keeps looking like a fallow field. - still open
  - No Wind Site card: sites exist as generic `energySite` records and a raw `Energy export` engine slice (`market-desk.tsx:730`), never as an entity with capacity, condition, multiplier and meter together. - still open
  - The wind resource is invisible. Guided Farm shows no wind at all; the seven-day `windMs` in `WeatherView.days` is unused, and the applied multiplier appears only once a year inside collapsed settlement details. - still open
  - No solar-vs-wind compare sheet: the 6 kW/acre vs 12 kW/acre capacity, 35% vs 80% performance ratio, $14,000 vs $9,000 capital and different weather dependence are never shown side by side. - still open
  - The settlement receipt is undressed: `revenueCents`, `kwhGenerated`, `windMultiplier` and `contractedKwh` arrive in `details` (`diversified-enterprises.ts:1005-1025`) but only as a raw `<details>` table with camelCase keys. - still open
  - The export meter is split from the power panel: `energyExport` (meter, tariff, credit) renders in the Market Desk (`observe-views.ts:1345-1358`) while `PowerPanel` shows generator fuel and backup (`power-panel.tsx:112-285`); neither shows the other. - _likely addressed - verify_ (wave: "power & backup card")
  - Storm and condition loss have no energy-specific surface: the derated capacity factor exists (`infrastructure.ts:453-480`) but there is no alert, no repair call to action on the site, and no "this settlement was reduced" line. - still open
  - Codes such as `ALREADY_SETTLED`, `GRID_DOWN` and `NO_POWER_EXPORT` fall through to title-cased sentences (`language.ts:36-43`), so the player reads "Grid down." with no cause or next step. - still open
  - The field target picker lists every field with only crop and stage (`action-catalog.ts:951-966`), so an energy site is selectable and fails with `ALREADY_CONVERTED` instead of being filtered or explained. - _likely addressed - verify_ (wave: "energy site card")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
