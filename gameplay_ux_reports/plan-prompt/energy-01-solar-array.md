# Solar array - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-01-solar-array.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a student can convert an empty field to solar, settle the annual contract and sell the export through generic tool forms, but the shop card, eligibility chip, site card, generation breakdown and separately labelled export cheque the prompt is built around have no dashboard representation.

## What the prompt asks for

- Convert an eligible field into a solar site deliberately, knowing the capital and the decommission obligation.
- Understand generation: capacity, performance ratio and daily solar radiation.
- See the two income streams separately: the annual contracted settlement and the grid export.
- Learn why weather regimes change a season's output.
- Keep the site healthy through storms and condition loss.
- Provide a Shop energy card, a farm-map energy overlay, a site card with Settle and Sell export, a build preview with payback, a generation breakdown, an export meter and a settlement receipt.
- Refuse ineligible fields, the site cap, insufficient cash and duplicate settlement with a friendly sentence and a fix.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Convert a field to solar | partial | partial | partial | "Convert a field to energy" is a market-verb action with a field target (`src/_astro/src/game/action-catalog.ts:843-849`); the technology enum and dry-run come from the hand-written schema (`src/farmbench/tools/registry/diversification.ts:190-250`). |
| Shop energy card | no | no | no | `shop-dialog.tsx:1-195` lists catalog products only; energy conversion is not a product and has no card, price or "what this unlocks" text. |
| Eligibility chip and field state | no | no | no | The field's `energyUse` is never projected into the field observation; a converted field still appears as a fallow tile (`view-model.ts:129-148`). Refusals come only from the work-order choke (`registry-work-orders.ts:528-529`, `FIELD_IS_ENERGY_SITE`) and are humanized by `language.ts` fallback. |
| Map overlay and site marker | no | no | no | `farm-board.tsx` draws fields, herds and buildings only; energy sites are a count in one infrastructure view (`observe.ts:3891`). |
| Site card with capacity, condition, kWh | no | no | no | `get_enterprise_status` already returns per-site condition, capacityKw, performanceRatio, conditionFactor, floor share, export share, settlement due, last settled year, wind multiplier and decommission (`diversification.ts:469-515`), but none of it is in `TurnContext`. |
| Build preview with payback and decommission | partial | partial | no | The generic action preview returns primitive details (`action-dialog.tsx:55-160`, `protocol.ts:1240-1248`); the conversion quote has capital, annual revenue and affordability (`diversified-enterprises.ts:168-230`) but no payback or decommission line in the form. |
| Daily generation meter | no | no | no | `WeatherView.days` carries `solarMj` (`protocol.ts:1160`, `observation.ts:1132`), but the site's meter and today's kWh are not projected. |
| Settle annual contract | yes | yes | partial | `settle_energy_contracts` tool (`diversification.ts:261-300`); no receipt card. |
| Sell export separately | partial | partial | partial | `sell_power_export` (`diversification.ts:301-324`) settles the state meter once at the engine tariff; the `energyExport` slice is dumped as unlabeled facts in the Market desk (`market-desk.tsx:730`, `market-depth.tsx:614-640`, `observe-views.ts:1348-1359`). |
| Generation breakdown | no | no | no | Formula exists (`energyKwhForDay`, `diversified-enterprises.ts:110-121`) but is never rendered. |
| Storm damage and repair | partial | partial | no | Structure condition derates output (`diversified-enterprises.ts:123-127,901`); generic structure repair tools exist, but no site warning or inspect action names the energy site. |
| Duplicate settlement refusal | partial | partial | no | Engine returns `ALREADY_SETTLED` with a once-key (`diversified-enterprises.ts:862-880`); `language.ts` has no sentence for it, so the student sees a humanized code. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No place to even see the offer: the Shop has no energy section, so a student meets the conversion only by browsing "market" actions or the tool index.
- The decision is blind: the form shows a technology select and acres, but not the $9,000/acre capital, $1,200/acre expected annual revenue, 10% decommission liability, 12 kW/acre capacity, 0.8 performance ratio or a payback estimate (`diversified-enterprises.ts:86-105,270`).
- Converted land disappears into a fallow-looking tile: there is no eligibility chip, no "already an energy site" state and no map marker.
- The two income streams are not separated in the UI: `settle_energy_contracts` and `sell_power_export` are unrelated forms, and the export meter numbers sit in a generic fact list with no quote, button or receipt.
- The weather story is absent: solar radiation is in the forecast but never connected to a site's season kWh or to the contracted floor ("your output was below the floor, so you were paid the floor", `diversified-enterprises.ts:912-930`).
- Condition loss is invisible: the site's condition factor can silently cut output to zero, and no alert or inspect action names the site.
- The site cap (20, `diversified-enterprises.ts:259`) and duplicate settlement are codes, not sentences with a fix.
- The export slice is typed `unknown` (`protocol.ts:814`), so `EngineSlice` can only print `exportMeterKwh`, `tariffCentsPerKwh` and `creditCents` as raw keys.

## Proposed UX

- **Energy card** in the Shop (or a "Put land to work" card on the farm board): solar icon, "12 kW/ac · $9,000/ac capital · about $1,200/ac a year", "requires an empty field" and "10% decommission liability", with a Compare link to wind.
- **Field eligibility chip** on the field card and map: green "Eligible - empty", amber "Has a standing crop - harvest or terminate first", amber "Already an energy site"; each links to the fix.
- **Build preview dialog**: field named, acres, capital, decommission estimate, expected annual kWh band, payback in years, and a plain note that the site replaces crop land. Confirm is a deliberate two-step.
- **Site card** in Holdings → Energy: condition gauge, capacity kW, performance ratio, today's solar (MJ/m²) with a sparkline, season-to-date kWh, settlement due date with "already settled" state, export meter balance, and the verbs Settle, Sell export, Inspect.
- **Generation breakdown popover**: "12 kW/ac × 0.8 × 14.2 MJ = X kWh today", with the weather regime named and a text summary.
- **Export meter card**: metered kWh, "50% exported", "$0.08/kWh", a read-only quote in dollars and a Sell button disabled with the reason ("Grid is down", "Nothing metered yet").
- **Settlement receipt**: metered kWh, contracted floor applied or not in plain words, payment, and the ledger line.
- **Storm alert**: condition drop with the cause and a Repair or Inspect action.
- Primary flow: Energy card → eligibility → build preview → confirm → site on the map → daily meter → annual settle → export → receipt → storm response.

## Data and server needs

- Project energy sites into `TurnContext` as an `EnergySiteView` (id, fieldId, technology, acres, capacityKw, performanceRatio, condition, conditionFactor, annualRevenueCents, decommissionLiabilityCents, lastSettledYearIndex, meterKwh) from the same data `get_enterprise_status` returns (`diversification.ts:469-515`).
- Project `energyExport` (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`) as a typed `PowerView` in `protocol.ts` instead of `unknown`.
- Add `energyUse` (or an `isEnergySite` flag) to the field projection so eligibility and map markers are honest.
- Expose the conversion quote (capital, annual revenue, payback, decommission) through `PreviewResult.details`; `energyConversionQuote` already computes most of it.
- Derive the export quote from `powerExportQuoteCents` (`power-system.ts:596-616`), never recomputed in React; keep the tool as the only writer.
- Add named sentences for `ALREADY_SETTLED`, `NO_ENERGY_SITES`, `FIELD_IS_ENERGY_SITE`, `RECORD_CAP_EXCEEDED` and `GRID_DOWN` to `language.ts`.

## Accessibility

- The generation number is announced with units and the regime name; the sparkline has a data table and a text summary.
- Keyboard path from map to site card to settlement; the export Sell confirm returns focus to the meter.
- Colour is not the only signal for condition or eligibility (text chip + icon); reduced motion keeps the sparkline static.
- Units (kW, kWh, MJ/m², $/kWh, $) are tabular and explicit; the quote is read as "Your exported power is worth $X".

## Player mental model and learnability

- **Prerequisites:** the student owns a spare empty field, has seen the Energy card, and can read a Holdings row.
- **Likely misconception:** the panels pay whatever the weather gives, or the meter is a building you buy. The site card must separate contracted settlement from export and show capacity × performance × radiation.
- **First success:** convert one field, see the structure on the map, and collect a first annual settlement receipt.
- **Teaching order:** eligible field, capital and decommission liability, generation breakdown, the two income streams, weather regimes, condition and storms.
- **Safe practice:** the build preview shows payback and the decommission estimate before confirmation, and wind can be compared in the same shop.

## Usability risks

- **Converting without seeing the decommission liability** - prevention: the preview lists it beside capital; recovery: the receipt and enterprise record keep it visible.
- **Reading the meter as profit** - prevention: the export card labels metered kWh, the 50% share and $0.08/kWh; recovery: the settlement receipt reconciles what was paid.
- **Expecting a settlement twice** - prevention: the site card shows the due date and "already settled"; recovery: the duplicate attempt opens the receipt with a friendly message.
- **Ignoring storm damage** - prevention: a condition warning and alert appear after a storm; recovery: a repair or inspect action restores the path, and the site never pays full output meanwhile.
- **Treating expected revenue as settled income** - prevention: the shop card labels revenue as an estimate with a kWh band, distinct from the settled receipt; recovery: the receipt prints metered kWh, floor applied and payment with units.

## Emotional experience and pacing

- **Before:** quiet ambition - a marginal field becoming a money-maker.
- **During:** calm monitoring; the daily meter is the small heartbeat.
- **After:** satisfaction at a traceable cheque - sunshine to cash.
- **Peak and ending:** the annual settlement receipt is the peak; the export sale is the ending. Remove the feeling that the site is passive income with nothing to watch.

## Juice and feedback moments

- **Conversion completes** (Guided Farm level 3 on the first site, level 2 after): the field flips to a panel array on the map and the NAV line updates; reduced motion: map marker and cash update; sound: opt-in construction clunk.
- **Daily generation meter** (Guided Farm level 1, Manual level 1): the meter advances with today's MJ/m² and a "why" tooltip; reduced motion: static number with the regime name; sound: none.
- **Settlement receipt** (Guided Farm level 2): metered kWh and the applied floor resolve into the payment, ending exactly on the settled value; reduced motion: final numbers; sound: opt-in register chime.

## Open questions

- Is a 12 kW/acre site small enough that the first one feels affordable after the tutorial?
- Does the contracted-floor explanation land when the student sees it only once a year?
- Should the decommission liability be shown as a number, as a future task, or both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can convert a field and see the site on the map without reading JSON.
- [ ] The build preview shows capital, decommission liability and expected revenue before confirmation.
- [ ] Generation is explained as capacity × performance × weather, with today's value visible.
- [ ] Contract settlement and export are separate, labelled actions with receipts.
- [ ] Ineligible fields explain why and link to the fix.
- [ ] Duplicate settlement is refused with a friendly message, not a code.
- [ ] The site, its NAV and its cash survive a save and a year boundary.

## Core dependencies (out of scope)

- Solar radiation, weather regimes and the clear-sky curve must be exposed by the server (`regimeWeatherForDay`, `energySeasonSolarMjTotal`).
- The contracted floor and buy price are server constants; the UI can only display the resulting receipt.
- Site condition loss, storm damage and decommission discharge are engine-side (`diversified-enterprises.ts:123-127,270`).
- Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - energy site card
- **Still open** (this report's own Gaps):
  - No place to even see the offer: the Shop has no energy section, so a student meets the conversion only by browsing "market" actions or the tool index. - still open
  - The decision is blind: the form shows a technology select and acres, but not the $9,000/acre capital, $1,200/acre expected annual revenue, 10% decommission liability, 12 kW/acre capacity, 0.8 performance ratio or a payback estimate (`diversified-enterprises.ts:86-105,270`). - still open
  - Converted land disappears into a fallow-looking tile: there is no eligibility chip, no "already an energy site" state and no map marker. - _likely addressed - verify_ (wave: "energy site card")
  - The two income streams are not separated in the UI: `settle_energy_contracts` and `sell_power_export` are unrelated forms, and the export meter numbers sit in a generic fact list with no quote, button or receipt. - _likely addressed - verify_ (wave: "energy site card")
  - The weather story is absent: solar radiation is in the forecast but never connected to a site's season kWh or to the contracted floor ("your output was below the floor, so you were paid the floor", `diversified-enterprises.ts:912-930`). - still open
  - Condition loss is invisible: the site's condition factor can silently cut output to zero, and no alert or inspect action names the site. - still open
  - The site cap (20, `diversified-enterprises.ts:259`) and duplicate settlement are codes, not sentences with a fix. - still open
  - The export slice is typed `unknown` (`protocol.ts:814`), so `EngineSlice` can only print `exportMeterKwh`, `tariffCentsPerKwh` and `creditCents` as raw keys. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Water desk now renders an Energy & export card per energy site from records (`water-desk.tsx:488,1280-1330`; `water-plan.ts:1266`) with technology, field link and structure condition; the Shop still has no energy tab (`shop-dialog.tsx:16-23`), so the offer is still only reachable through tools.
