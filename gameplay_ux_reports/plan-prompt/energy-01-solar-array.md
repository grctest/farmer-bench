# Solar array - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-01-solar-array.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a converted field's site already shows capacity, performance ratio, condition, capital, annual revenue, decommission liability and last settled kWh in the Water desk, and export settles from a real meter, but conversion has no shop card, eligibility, preview or map presence, and the annual contract settlement has no dashboard verb or receipt.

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
| Shop Energy card | no | no | no | `shop-dialog.tsx` has no energy entry; the only verb is `action-catalog.ts:1259-1268`. |
| Farm-map energy overlay | no | no | no | `farm-board.tsx` renders fields, not energy sites, and `field.energyUse` is not projected to any observation. |
| Energy Site card | partial | partial | no | `water-desk.tsx:1280-1426` shows technology, field, condition gauge, capacity, PR, capital, annual revenue, decommission liability and last settled kWh, read by `water-plan.ts:1266-1334`. |
| Convert with eligibility | partial | partial | no | Convert is curated (`action-catalog.ts:1259-1268`), but the field picker lists every field (`entity-options.ts:160-176`) and refusals come only after submit (`diversified-enterprises.ts:651-681`). |
| Build preview: capital, decommission, kWh band, payback | partial | partial | no | The generic dialog previews a dry run (`action-dialog.tsx:467-510`) and the engine returns capital, revenue, payback and decommission (`diversified-enterprises.ts:780-799`), but no curated energy fields exist (`action-fields.ts`) and there is no band or "replaces crop land" note. |
| Settle annual contract | partial | partial | no | `settle_energy_contracts` exists (`diversification.ts:261-296`) but has no curated verb; only the specialist fallback could offer it (`action-catalog.ts:2656-2688`), with no site context, amount or receipt. |
| Sell export | yes | partial | no | The export card shows metered kWh, tariff and credit with a Settle export button (`water-desk.tsx:1369-1421`) and the verb is curated (`action-catalog.ts:1270-1276`); the quote is projected at `observe-views.ts:1775-1787`. |
| Generation breakdown (capacity x PR x solar) | no | no | no | Today's `solarMj` is published (`protocol.ts:3210-3232`) but no component reads it; the site shows only last settled kWh (`water-desk.tsx:1358-1363`). |
| Daily generation meter or sparkline | no | no | no | No component shows daily kWh. |
| Settlement receipt with floor explanation | no | no | no | No receipt surface exists; the floor is engine-only (`diversified-enterprises.ts:911-930`). |
| Decommission liability visible | yes | partial | no | Shows on the site card (`water-desk.tsx:1352-1357`) from the engine's 10% share (`diversified-enterprises.ts:270,684-686`); nothing shows it before conversion. |
| Storm damage and repair path | partial | partial | no | The condition gauge derates the display (`water-desk.tsx:1309-1326`); there is no storm alert, inspect or repair verb on the site. |
| Already settled / duplicate state | no | no | no | `EnergySiteRow` has no settled flag or due date (`water-plan.ts:1266-1334`); `lastSettledYearIndex` exists only in the enterprise-status tool (`diversification.ts:497`). |
| Two income streams side by side | partial | partial | no | Annual revenue and export meter are on the same card (`water-desk.tsx:1346-1351,1369-1401`), but the 50% export share is never stated. |
| Generation and cash side by side for the AI | no | no | partial | The transcript lists calls (`RunDetail.tsx:642-669`) and a ledger panel exists (`RunDetail.tsx:713-930`); `convert_field_to_energy` has no domain mapping and falls through to "other" (`decision-trace.ts:92-103`). |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- Energy lives under the Water desk, not Shop, Holdings or the map: `water-desk.tsx:1280-1426` is the only site surface.
- There is no shop card, so 12 kW/acre, $9,000/acre capital, $1,200/acre expected revenue and the 10% decommission are invisible until after conversion (`diversified-enterprises.ts:86-105,270`).
- The field picker has no eligibility state; "standing crop" and "already an energy site" appear only as engine codes after the player commits (`diversified-enterprises.ts:651-681`).
- The technology enum is a select but shows no kW/acre, performance ratio or capital beside solar vs wind (`diversified-enterprises.ts:97-105`), and no payback comparison.
- The preview is generic: no expected annual kWh band, no payback in years, no decommission estimate and no plain note that the site replaces crop land.
- There is no map presence and no field marker: `field.energyUse` is written (`diversified-enterprises.ts:741-749`) but never observed, so the field looks empty after conversion.
- Contract settlement has no Guided Farm verb or receipt; only export has a button (`water-desk.tsx:1409-1421`).
- There is no due date, no "already settled" state and no duplicate-settlement message in the site card.
- The generation chain is nowhere: capacity x performance ratio x solar radiation is engine-only (`diversified-enterprises.ts:110-120,893-906`), while `solarMj` is published and unused in the dashboard.
- The export card is hidden entirely when the meter is zero (`observe-views.ts:1774-1787`), so a new site shows no export section at all.
- The 50% export share and the contracted floor are never explained; the export card shows kWh, tariff and credit only (`water-desk.tsx:1378-1401`).
- A storm is only a lower condition percentage; there is no alert, inspect or repair action, and no retirement path for the decommission liability.

## Proposed UX

- **Shop Energy card.** A solar glyph, "12 kW/acre", "$9,000/acre capital", "$1,200/acre expected annual", "Requires an empty field" and "10% decommission liability", with a wind card beside it for comparison and a payback line.
- **Eligibility chip in the field picker.** Green "Eligible - empty"; amber "Has a standing crop" with a link to the field; amber "Already an energy site" with a link to its site card; ineligible fields stay listed rather than hidden.
- **Build preview dialog.** Capital, decommission estimate, expected annual kWh band, payback years, cash after, and one sentence: "This replaces crop land on field F-12." Confirm names the field.
- **Conversion receipt.** Cash and NAV before/after, the decommission line, the site id and "Back to site".
- **Energy Site card in Holdings.** Condition gauge, capacity, performance ratio, today's solar (MJ/m2) with the regime name, today's generated kWh, season-to-date kWh, settlement due date or "Already settled", export balance, and two primary verbs: Settle contract and Sell export.
- **Generation breakdown popover.** "12 kW/ac x 0.8 x 14.2 MJ/m2 = X kWh today · regime: clear sky", each factor labelled and the result marked an estimate until settled.
- **Export meter card.** Metered kWh, 50% export share, $/kWh, quote and Settle.
- **Annual settlement receipt.** Metered kWh, contracted floor applied or not in plain words, payment, and the already-settled stamp; a duplicate attempt reopens it with a friendly line.
- **Map presence.** A small panel glyph on the field tile with capacity on hover/focus, and a conversion beat that updates cash and NAV.
- **Storm alert.** A condition warning chip with Inspect and Repair; the site never silently pays full output.
- Primary flow: notice an empty field -> open the shop card -> compare solar and wind -> preview -> convert -> see the site on the map and in Holdings -> settle the contract -> sell the export.

## Data and server needs

- Extend `EnergySiteRow` with `settlementDueDay`, `lastSettledYearIndex`, `exportShare`, `buyCentsPerKwh`, `exportCentsPerKwh`, today's and season-to-date kWh, and any storm or repair alert (`water-plan.ts:1266-1334`).
- Project `field.energyUse` into the field observation so the map and field card can show the conversion.
- Curate the convert action's preview fields and add `settle_energy_contracts` to the action catalog with a receipt (`action-catalog.ts:1259-1268`; `diversification.ts:261-296`).
- Add a shop entry for solar and wind with the published economics (`diversified-enterprises.ts:86-105`).
- Add an energy-site kind to the map layout.
- `solarMj` is already in `WeatherDayView` (`protocol.ts:3210-3232`); the breakdown needs it in the site context, not a new field.
- Expose the 50% export share and the floor share as labelled constants read from the engine, never copied into the UI.
- Decommission discharge and retirement need an engine task and a status the card can show.

## Accessibility

- The generation number is announced with units and the regime name; the breakdown is a labelled list, not a formula image.
- Charts have a data table and a text summary; the sparkline is decorative beside the number.
- Keyboard path from the map tile to the site card to settlement; the dialog returns focus to the tile.
- Condition and eligibility use text, icon and colour; reduced motion keeps the sparkline static.
- Money and kWh use tabular figures; estimates are marked and settled values are not.
- The build preview and site card fit 360 px without horizontal overflow; Convert, Settle and Export are at least 44 px targets.
- The generation figure's accessible name includes its unit and regime ("38 kWh today, clear sky"), matching the visible line.

## Player mental model and learnability

- **Prerequisites:** the student owns a spare empty field, has seen the Energy shop card, and can read a Holdings row.
- **Likely misconception:** the panels pay whatever the weather gives. The site card must separate contracted settlement from export and show capacity x performance x radiation.
- **First success:** convert one field, see the structure on the map, and collect a first annual settlement receipt.
- **Teaching order:** eligible field, capital and decommission liability, generation breakdown, the two income streams, weather regimes, then condition and storms.
- **Safe practice:** the build preview shows payback and the decommission estimate before confirmation, and wind can be compared in the same shop.

## Usability risks

- **Converting without seeing the decommission liability** - prevention: the preview lists it beside capital; recovery: the receipt and enterprise record keep it visible.
- **Reading the meter as profit** - prevention: the export card labels metered kWh, the 50% share and $/kWh; recovery: the settlement receipt reconciles what was paid.
- **Expecting a settlement twice** - prevention: the site card shows the due date and "Already settled"; recovery: the duplicate attempt opens the receipt with a friendly message.
- **Ignoring storm damage** - prevention: a condition warning and alert appear after a storm; recovery: a repair or inspect action restores the path, and the site never pays full output meanwhile.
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

## Core dependencies (out of scope)

- Solar radiation, weather regimes and the clear-sky curve must be exposed by the server.
- The contracted floor and buy price are server constants; the UI can only display the resulting receipt.
- Site condition loss, storm damage and decommission discharge are engine-side.
- Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle.
