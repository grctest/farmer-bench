# Solar array - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/energy-01-solar-array.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. A converted field's installation is listed in the Water & Energy office desk with technology, field, a condition gauge, capacity, performance ratio, capital, engine annual revenue, decommission liability and last settled kWh (`water-desk.tsx:1282-1366`, `water-plan.ts:1267-1337`), and the export block shows metered kWh, the export tariff, the credit and a Settle export button backed by real state-metered settlement (`water-desk.tsx:1371-1426`, `observe-views.ts:1790-1801`, `power-system.ts:597-618,632-757`). Since the previous report, code copy now exists for `ALREADY_SETTLED`, `ALREADY_CONVERTED`, `FIELD_HAS_CROP`, `NO_ENERGY_SITES` and `SCALE_NOT_MET` (`language.ts:396-397,419,589-592,797-798,894-895`), storm damage raises a `STRUCTURE_STORM_DAMAGE` notice with a `repair_structure` path (`infrastructure-assets.ts:1428-1441`), and `retire_enterprise` discharges the decommission payable (`diversification.ts:641-726`, `diversified-enterprises.ts:1407-1548`). Still missing: an Energy Shop card, field eligibility in the picker, a formatted build preview with a kWh band, any map presence for a converted field, the generation breakdown from the already-published `solarMj` (`protocol.ts:3693`), a settlement due/settled state, a contract-settlement verb and receipt, the 50% export share, and a storm/repair path on the site card itself.

## What the prompt asks for

- Convert an eligible field into a solar site deliberately, knowing the capital and the decommission obligation.
- Understand generation: capacity, performance ratio and daily solar radiation.
- See the two income streams separately: the annual contracted settlement and the grid export.
- Learn why weather regimes change a season's output.
- Keep the site healthy through storms and condition loss.
- Guided Farm: a Shop Energy card, a farm-map energy overlay, and an Energy Site card in holdings with Settle contract and Sell export.
- Manual: the field action "Convert to energy site", the power panel, the export meter and the enterprise status record.
- AI cockpit: field choice, conversion, settlement and export calls with generation and cash side by side.
- A conversion form whose field picker lists ineligible fields with their reason, and one-click Settle and Export buttons that carry the amount, the due date and the already-settled state.
- A build preview with capital, decommission estimate, expected kWh band and payback, and receipts that stay in the dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop Energy card | no | no | no | `shop-dialog.tsx:17-32` has no Energy tab; `ENERGY_ECONOMICS` (`diversified-enterprises.ts:82-91`) is engine-only and unread in `src/_astro`. |
| Farm-map energy overlay | no | no | no | `view-model.ts:163-221` field tiles read crop/stage only and `302-321` maps housings as buildings; `field.energyUse` (`field-state.ts:238-243`) is not in `FieldObservation` (`observe.ts:1019-1138`). |
| Energy Site card | partial | partial | no | `water-desk.tsx:1296-1369` lists each site with condition, capacity, PR, capital, annual revenue, decommission and last settled kWh, read by `water-plan.ts:1267-1337` from entity records. |
| Convert with eligibility | partial | partial | partial | Curated at `action-catalog.ts:1262-1270`, but the target select is every field (`action-catalog.ts:1605-1640`; `action-dialog.tsx:591-610`) with no eligibility, and refusals come from the engine only (`diversified-enterprises.ts:695-708`). |
| Build preview: capital, decommission, kWh band, payback | partial | partial | partial | Review dry run returns capital, annual revenue, payback, NAV delta and decommission (`diversified-enterprises.ts:824-843`) as raw rows (`outcome-banner.tsx:596-609`); the Deal section shows only the selected field (`action-summary.ts:452-465`) because there is no energy case (`445-485`); no kWh band or land-replacement note exists. |
| Settle annual contract | partial | partial | partial | `settle_energy_contracts` (`diversification.ts:258-297`) has no curated verb; a generic specialist button can appear in the Water desk Quick actions (`water-desk.tsx:561-570,2216-2237`) and always under More tools (`action-catalog.ts:2694-2716`); the site card has no Settle button (`water-desk.tsx:1296-1369`). |
| Sell export | yes | partial | partial | Meter, tariff, credit and Settle export button at `water-desk.tsx:1371-1426`; quote is `power-system.ts:597-618` projected at `observe-views.ts:1790-1801`; the button carries no amount. |
| Generation breakdown (capacity x PR x solar) | no | no | no | `solarMj` is published (`protocol.ts:3685-3707`, line 3693) and no frontend file reads it; the chain is engine-only at `diversified-enterprises.ts:956-960`. |
| Daily generation meter or sparkline | no | no | no | No component renders daily kWh; the card shows only last settled kWh (`water-desk.tsx:1360-1365`). |
| Settlement receipt with floor explanation | no | partial | partial | Receipt lines keep only keys matching `SETTLEMENT_KEY` (`settlement-preview.ts:37-50,63-64`), so metered kWh, floor applied and multiplier are dropped; the floor is engine-only (`diversified-enterprises.ts:969-984`). |
| Decommission liability visible | partial | partial | no | Shown after conversion (`water-desk.tsx:1354-1359`) and in the raw dry-run rows; nothing on the shop or picker shows it before the dialog. |
| Storm damage and repair path | partial | partial | no | Condition gauge only on the card (`water-desk.tsx:1311-1328`); a generic notice and `repair_structure` exist (`infrastructure-assets.ts:1428-1441`, `machinery-repair.ts:502`). |
| Already settled / duplicate state | no | no | no | `EnergySiteRow` has no settled flag or due date (`water-plan.ts:1267-1280`); `ALREADY_SETTLED` copy exists (`language.ts:419`) but names no year and links no receipt. |
| Two income streams side by side | partial | partial | no | Annual revenue and export meter share one card (`water-desk.tsx:1348-1353,1371-1426`), but the 50% export share is never stated. |
| Generation and cash side by side for the AI | no | no | partial | Transcript lists tool names (`RunDetail.tsx:71-96`) and the frame shows cash/NAV badges (`RunDetail.tsx:524-550`); `convert_field_to_energy` still falls to domain `other` (`decision-trace.ts:94-103`). |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- Energy still lives under the Water & Energy office desk, not Shop, Holdings or the map: `water-desk.tsx:1282-1428` is the only site surface, and `office-dialog.tsx:156-161` only names the tab.
- No Shop card: 12 kW/acre, $9,000/acre capital, $1,200/acre expected revenue and the 10% decommission (`diversified-enterprises.ts:82-91,266-271`) are invisible until after conversion.
- The field picker has no eligibility state; `fieldTargets` lists every field with acres, crop or "fallow", stage and pH (`action-catalog.ts:1605-1640`), and "standing crop" / "already an energy site" appear only as engine refusals after submit (`diversified-enterprises.ts:695-704`).
- The technology select shows bare `solar`/`wind` (`action-catalog.ts:2187-2201`); no kW/acre, performance ratio, capital or payback sits beside the choice, and no compare sheet exists.
- Partly fixed: the Review dry run now returns `paybackYears`, `navDeltaCents` and `decommissionLiabilityCents` (`diversified-enterprises.ts:824-843`) and prints them as unformatted receipt rows (`outcome-banner.tsx:596-609`), but there is no expected kWh band, no "replaces crop land" sentence, and the Deal section shows only the selected field (`action-summary.ts:452-465`).
- No map presence: `field.energyUse` is written (`diversified-enterprises.ts:785-793`) but never projected into `FieldObservation` (`observe.ts:1019-1138`), so a converted field still reads as cropland/fallow in `view-model.ts:163-221`.
- Contract settlement has no site-card verb and no receipt; the only paths are the generic specialist form under More tools (`action-catalog.ts:2694-2716`, `GameScreen.tsx:1250-1258`) and the same action when it clears the Water desk Quick-action filter (`water-desk.tsx:561-570,2216-2237`), and it settles every due site at once (`diversification.ts:258-297`).
- No due date and no settled chip: `EnergySiteRow` drops `lastSettledYearIndex` (`water-plan.ts:1267-1280`) even though the raw record carries it before truncation (`records.ts:216-231`); `settlementDueDay` exists only in `get_enterprise_status` (`diversification.ts:496-497`).
- Fixed: refusal and duplicate codes now have copy (`language.ts:396-397,419,589-592,797-798`). `ALREADY_SETTLED` remains generic ("a replay posts nothing new") and does not open the prior receipt.
- The generation chain is nowhere: `capacityKw * performanceRatio * solarMj` (`diversified-enterprises.ts:956-960`) is engine-only; `solarMj` is published (`protocol.ts:3693`) and the weather card renders only temperature, rain, wind and humidity (`weather-card.tsx:77-103`).
- The export block has no zero state: when the meter is 0 the `energyExport` slice is omitted (`observe-views.ts:1790-1801`) and the card prints "Not published - the market desk slice carries no metered export or digester credit" (`water-desk.tsx:1373-1377`) instead of "0 kWh - settle a contract first".
- The 50% export share and the contracted floor are never explained: the block shows meter, tariff, credit and digester revenue only (`water-desk.tsx:1380-1403`), while `ENERGY_GRID_EXPORT_SHARE` (`diversified-enterprises.ts:282-283`) and `ENERGY_CONTRACTED_FLOOR_SHARE` (`104-105`) are engine constants.
- Fixed (partly): storm damage now posts `STRUCTURE_STORM_DAMAGE` with a `repair_structure` path (`infrastructure-assets.ts:1428-1441`) and retirement discharges the liability (`diversified-enterprises.ts:1407-1548`), but the notice is engine-worded with raw cents and tool names (`infrastructure-assets.ts:1439`), the site card shows only condition, and no repair link sits on the row.
- (new) The site record is silently capped at 14 fields (`records.ts:15,167,216-231`): a settled solar site has 15 primitive keys, so `lastSettledConditionFactor` never reaches the card, and any future field added after it would vanish without a trace.
- (new) The Settle export button is `size="sm"` (`water-desk.tsx:1416-1422`), which renders 28 px tall (`button.tsx:21-26`), below the prompt's 44 px touch target.

## Proposed UX

- **Shop Energy card.** A solar glyph, "12 kW/acre", "$9,000/acre capital", "$1,200/acre expected annual", "Requires an empty field" and "10% decommission liability", with a wind card beside it and a payback line.
- **Eligibility in the field picker.** Keep every field listed; green "Eligible - empty", amber "Has a standing crop" with a link to the field, amber "Already an energy site" with a link to its site row.
- **Technology cards instead of a bare select.** Solar and wind side by side with kW/acre, PR, capital, expected revenue and one weather note, so the choice is a real decision.
- **Build preview.** Capital, decommission estimate, expected annual kWh as a labelled band, payback years, cash after and "This replaces crop land on field F-12"; the confirm names the field.
- **Conversion receipt.** Cash and NAV before/after, capital, decommission line, site id and "Back to site".
- **Energy Site card.** Condition with a text band, capacity, PR, today's solar (MJ/m2) with the regime name, today's kWh, season-to-date kWh, settlement due date or "Already settled", export balance and two primary verbs: Settle contract and Sell export.
- **Generation breakdown popover.** "12 kW/ac x 0.8 x 14.2 MJ/m2 = X kWh today · clear sky", each factor labelled and the result marked an estimate until settled.
- **Export meter card.** Metered kWh, "50% exported", $/kWh, the dollar quote and a Sell button that carries it; a zero state that says "Nothing to export yet - settle your energy contract first".
- **Settlement receipt.** Per-site metered kWh, multiplier, floor applied yes/no in plain words, payment and ledger line; a duplicate reopens the prior receipt.
- **Map presence.** A panel glyph on the field tile with capacity on focus, and a conversion beat that updates cash and NAV.
- **Storm and repair.** A "storm · condition 62%" chip on the site row with Inspect and Repair, plus Retirement for the decommission liability.
- Primary flow: notice an empty field -> open the Shop card -> compare solar and wind -> preview -> convert -> see it on the map and in the desk -> settle the contract -> sell the export.

## Data and server needs

- Extend `EnergySiteRow` (`water-plan.ts:1267-1337`) with `lastSettledYearIndex`, `settlementDueDay`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, today's `solarMj`, export share, buy/export prices and a storm/repair state; the engine already stores most of them (`diversified-enterprises.ts:217-235,1048-1053`).
- Project `field.energyUse` (`field-state.ts:238-243`) into `FieldObservation` (`observe.ts:1019-1138`) so the map and picker can show a converted field.
- Publish `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, the floor share and the export share as a catalog slice (`diversified-enterprises.ts:82-105`) instead of engine-only constants.
- Type `energyExport` in `SalesDeskView` (`protocol.ts:1526`, currently `unknown`) with meter, tariff, credit, export share, grid-up, outage days, cumulative exported kWh and credit, last export and lien status.
- Keep the slice present when the meter is 0 (`observe-views.ts:1790-1801`), so zero is a value, not "Not published".
- Return per-site settlement rows (the engine already builds them at `diversified-enterprises.ts:947-985`) through the tool data (`1066-1078`), and add `language.ts` copy that names the year and prior receipt.
- Raise or replace the 14-field entity-record cap (`records.ts:167`) or project a typed site slice.
- `solarMj` is already on `WeatherDayView` (`protocol.ts:3685-3707`); the breakdown needs it in the site context, not a new weather field.

## Accessibility

- The generation number is announced with units and the regime name; the breakdown is a labelled list, not a formula image.
- Charts have a data table and a text summary; a sparkline is decorative beside the number.
- Keyboard path from the map tile to the site card to settlement; the dialog traps focus and returns it to the opener on close (`use-focus-trap.ts:7-59`, used at `action-dialog.tsx:166`).
- Condition and eligibility use text, icon and colour; reduced motion keeps a sparkline static.
- Money and kWh use tabular figures; estimates are marked and settled values are not.
- The export and settlement controls must be at least 44 px: the current Settle export button is 28 px (`water-desk.tsx:1416-1422`, `button.tsx:21-26`).
- The generation figure's accessible name includes its unit and regime ("38 kWh today, clear sky"), matching the visible line.

## Player mental model and learnability

- **Prerequisites:** the student owns a spare empty field, has seen the Energy shop card, and can read a record row.
- **Likely misconception:** the panels pay whatever the weather gives. The site card must separate contracted settlement from export and show capacity x performance x radiation.
- **First success:** convert one field, see the structure on the map, and collect a first annual settlement receipt.
- **Teaching order:** eligible field, capital and decommission liability, generation breakdown, the two income streams, weather regimes, then condition and storms.
- **Safe practice:** the build preview shows payback and the decommission estimate before confirmation, and wind can be compared in the same dialog.

## Usability risks

- **Converting without seeing the decommission liability** - prevention: the preview lists it beside capital; recovery: the receipt and site row keep it visible.
- **Reading the meter as profit** - prevention: the export card labels metered kWh, the 50% share and $/kWh; recovery: the settlement receipt reconciles what was paid.
- **Expecting a settlement twice** - prevention: the site card shows the due date and "Already settled"; recovery: the duplicate attempt opens the receipt with a friendly sentence.
- **Ignoring storm damage** - prevention: a condition warning on the site row; recovery: the notice and `repair_structure` restore the structure, and the site never pays full output meanwhile.
- **Trust risk: the expected annual revenue read as settled** - prevention: the shop and preview label it "expected" and pair it with a kWh band; recovery: the settlement receipt reconciles the metered number.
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
- [ ] Every interactive control in the energy card is at least 44 px tall.

## Core dependencies (out of scope)

- Solar radiation, weather regimes and the clear-sky curve must be exposed by the server.
- The contracted floor and buy price are server constants; the UI can only display the resulting receipt.
- Site condition loss, storm damage and decommission discharge are engine-side.
- Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle.
