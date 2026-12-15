# Wind turbine site - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-02-wind-turbine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A field can be converted to a wind site and the site's capacity, performance ratio, capital, annual revenue and decommission appear in the Water & Energy desk, with the export share settleable - but the wind multiplier, the generation breakdown, the solar-versus-wind comparison and the settlement receipt the prompt centres on are absent from every player surface.

## What the prompt asks for

- A Shop energy card for "Wind turbine" with 6 kW/acre, 35% performance ratio, $14,000/acre capital, $1,600/acre expected annual revenue, a decommission note and empty-field highlighting.
- A compare sheet placing solar and wind on identical rows (capital, revenue, land use, weather dependence) so the choice is a real decision.
- A build preview before conversion: capital, decommission, expected kWh band, payback, "replaces crop land", and a wind-resource note labelled a long-run assumption.
- A field picker that keeps ineligible fields listed with their reason, and a technology *choice* - never a typed id.
- A Wind Site card in holdings: condition, capacity, season wind multiplier with a wind rose or sparkline, kWh, settlement due, export meter.
- One-click Settle contract (annual, due date, already-settled state) and Sell export with the metered share on the button face; no kWh or price field to type into.
- A generation breakdown reading "6 kW/ac x 0.35 x 8,760 h x 1.05 wind = X kWh" with the regime named (drought, wet, heat, cool).
- A settlement receipt: metered kWh, floor applied or not, payment, ledger line; and an export meter card with meter, share, price and quote.
- Storm handling: condition drops, an alert appears, repair has a path, and a storm must never pay out as if nothing happened.
- Map energy overlay, an Energy tutorial that unlocks solar and wind together, and an export-meter tutorial after the first settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Convert a field to wind | partial | partial | partial | `action-catalog.ts:1258-1265` defines "Convert a field to energy" over `convert_field_to_energy`; `diversification.ts:190-256` owns the tool; `technology` is a schema enum select (solar/wind), the field target is the generic picker |
| Energy shop card with wind economics | no | partial | no | `shop-dialog.tsx:14-21` has no Energy tab; the `office-dialog.tsx:146-150` "Water & Energy" category routes tools only |
| Compare solar vs wind | no | no | no | No compare component reads `ENERGY_ECONOMICS` (`diversified-enterprises.ts:86-95`) |
| Build preview: capital, decommission, kWh band, payback | partial | partial | partial | Dry-run details render as raw receipt rows in `outcome-banner.tsx:596-607`; "The deal" has no energy case (`action-summary.ts:449-486`) and prints "No cash moves" (`action-dialog.tsx:695-699`) |
| Ineligible fields listed with a reason | no | no | no | `fieldTargets` (`action-catalog.ts:1583-1618`) lists every field equally; `energyUse`/`cropStand` are never read in `_astro` |
| Site card: condition, capacity, PR, kWh, multiplier | partial | partial | no | `water-desk.tsx:1295-1366` shows condition, capacity, PR, capital, annual revenue, decommission, last settled kWh; no multiplier, no settlement due |
| Settlement due date and one-click settle | partial | partial | partial | `settle_energy_contracts` (`diversification.ts:258-297`); `ALREADY_SETTLED` has no copy in `language.ts`, so `explainCode` prints "Already settled." |
| Export meter with share, price, quote, sell | partial | partial | partial | `water-desk.tsx:1370-1420` shows metered kWh, tariff, credit and "Settle export"; no 50% share line, no quote on the button face |
| Settlement receipt with floor applied | partial | partial | partial | Generic receipt renders cents keys only (`action-dialog.tsx:883-940`); `settleEnergyContracts` returns aggregate data (`diversified-enterprises.ts:1005-1017`) |
| Storm damage, alert, repair path | partial | partial | no | Structure condition shows (`water-desk.tsx:1316-1326`); flood/winter cards cover machines (`equipment-desk.tsx:1085-1125`), not energy structures |
| Map energy overlay | no | no | no | `farm-board.tsx` renders fields, herds and buildings; `buildingTiles` maps only housings (`view-model.ts:300-318`) |
| Wind regime in accessible names | no | no | no | No wind chip anywhere; `weather-strip.tsx:67-170` never prints wind speed |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- There is no Energy card at all. Wind lives inside the Water & Energy desk (`water-desk.tsx:1282-1425`) beside irrigation and water rights, and the Shop (`shop-dialog.tsx`) has no Energy tab.
- The wind multiplier is never shown. The engine stores `lastSettledWindMultiplier` on the site (`diversified-enterprises.ts:990-994`) and even exposes it in `get_enterprise_status` (`diversification.ts:498-500`), but the observation projects neither.
- The generation formula is invisible: `capacityKw * performanceRatio * 8760 * seasonWindMultiplier` (`diversified-enterprises.ts:895-902`) has no player-facing rendering.
- `action-summary.ts:449-486` has no case for energy conversion, export or digester, so the dialog says "No cash moves" (`action-dialog.tsx:698`) before a five-figure capital posting.
- The field picker cannot show "has a standing crop" or "already an energy site", although the engine refuses with `FIELD_HAS_CROP` (`diversified-enterprises.ts:653-660`) and `ALREADY_CONVERTED`.
- The compare sheet does not exist, and the technology select shows bare words "solar"/"wind" instead of per-acre economics.
- There is no settlement due date, no "already settled this year" chip, and no per-site payment on the receipt.
- Export settlement does not state the 50% export share (`ENERGY_GRID_EXPORT_SHARE`, `diversified-enterprises.ts:284`) or preview the quote in the button.
- No storm alert or repair verb exists for energy structures; condition can only fall.
- No energy site appears on the farm map, so the turbine never becomes a place.
- `language.ts` has no entry for `SCALE_NOT_MET`, `ALREADY_SETTLED`, `NO_ENERGY_SITES`, `ALREADY_CONVERTED` or `FIELD_HAS_CROP`.
- Glossary covers NAV (line 347) but not performance ratio, capacity factor, wind multiplier, export meter or contracted floor.

## Proposed UX

- One Energy card in the Water & Energy desk that is a compact roster, not a second dashboard. Each site is one row: technology icon (☀/wind glyph), field id, `12 kW` or `6 kW`, condition band, a season-resource chip, a settlement chip and one primary verb.
- Wind rows carry a resource chip: `1.05 wind · cool` with a sparkline drawn from the season wind mean. Solar rows carry `solar 18.2 MJ/m²` from the same projection. Missing reading prints `no reading`, never `0.00`.
- The card header is a single line of settled truth: `2 sites · 1 settlement due · meter 1,240 kWh`, with the export meter as a second row rather than a separate card.
- Convert flow, step by step: the dock's "Convert a field to energy" opens a dialog whose first section is *Where* - a field picker that keeps every field, greys the ineligible ones and writes the reason inline (`has a crop - terminate first`, `already a wind site · ENERGY-3`), with the eligible field preselected.
- Second section is *What*: two option cards side by side, Solar and Wind, each with `12 kW/ac · PR 0.80 · $9,000/ac` versus `6 kW/ac · PR 0.35 · $14,000/ac`, expected annual revenue and a one-line weather note ("wind is seasonal; solar follows daylight"). This is the compare sheet, in place, before commitment.
- Third section is *The deal*: acres (bounded 1..field acres, default whole field), capital, decommission liability, expected annual kWh as a labelled band, payback years and "replaces crop land for the year".
- The wind-resource note reads "Long-run assumption: 6 m/s reference wind; this season settles on the measured mean." It is styled as an estimate, not a promise.
- After conversion, the new site row expands in place with a receipt: cash before/after, NAV delta, capital, decommission, and a "Settle" button if due.
- Settlement: the button reads `Settle 2026 contract · due day 365`; when paid it becomes a quiet `settled Y1 · $4,320` chip. The confirm stage repeats kWh, multiplier, floor and payment; the receipt stage ends inside the dialog with per-site rows (metered kWh, multiplier applied, floor applied yes/no, contracted vs export split, payment), the ledger line and a "Sell export" CTA.
- Export: `Sell export · 620 kWh · $49.60` on the button face; read-only meter text with "Your meter sets this"; a confirm card with kWh, 50% share, 8¢/kWh and net; the receipt reconciles gross to net and the meter visibly resets to 0 kWh behind it.
- Storm: a damaged structure shows a red condition band plus `storm · 62%` chip and one `Repair structure` verb; the settlement receipt prints the condition factor so a storm year pays less and says why.
- Withholding: the advanced compare view unlocks only after one solar and one wind site exist; until then the two option cards are enough.

## Data and server needs

- Project a typed energy desk slice instead of leaving the data in `get_enterprise_status`: per-site `technology`, `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay`, `lastSettledYearIndex`, `lastSettledWindMultiplier`, `enablingTool` already exist in `diversification.ts:476-504` and can be moved into the observation.
- Publish the season wind mean and multiplier for the current year (the tool computes them at settlement, `diversified-enterprises.ts:274-279`); the regime name comes from the climate regime already carried on state.
- Publish `ENERGY_ECONOMICS` and `ENERGY_METER_PROFILES` per technology (`diversified-enterprises.ts:86-108`) as a catalog slice, the way `dealerMachines` is published (`protocol.ts:2895-2915`).
- Extend `energyExport` (`protocol.ts:1450`, `observe-views.ts:1770-1785`) with `exportShare`, `gridUp`, `lienBlocked` and a last-export receipt; the slice currently carries meter, tariff, credit and digester revenue only.
- Return per-site settlement rows from `settleEnergyContracts` (payment, floorApplied, kwhGenerated, exportKwh) - the engine already computes them (`diversified-enterprises.ts:914-936`) but only aggregates them in `data`.
- Add `explainCode` entries for `ALREADY_SETTLED`, `NO_ENERGY_SITES`, `ALREADY_CONVERTED`, `FIELD_HAS_CROP` and `SCALE_NOT_MET` in `language.ts`.
- Field targets need eligibility flags; the field projection already carries `energyUse` (`field-state.ts:244`), the picker simply does not read it.
- The map overlay needs energy sites in `FarmView` (`view-model.ts:146-156`).

## Accessibility

- Keyboard path: dock "Convert a field to energy" → dialog field picker → technology option cards (radio semantics) → Review → Confirm → receipt. `useFocusTrap` returns focus to the dock on close (`action-dialog.tsx:130`).
- The wind chip's accessible name is the number, unit and regime: "1.05 wind multiplier, cool season"; the visible chip may be shorter.
- The wind sparkline is decorative; its data is repeated in a caption and a table row ("season mean 6.3 m/s · multiplier 1.05").
- Every number carries a unit and uses tabular figures: kW, kWh, m/s, $/acre, ¢/kWh.
- Condition is text plus colour: "condition 62% · fair" beside the gauge, never a red ring alone.
- Reduced motion: the wind rose is static, the meter does not sweep, and the receipt numbers appear settled.
- At 360 px the two technology cards stack; the site `dl` drops from two columns to one; the export button wraps below the quote.
- Axe: the site list is a list with headings; the export summary is a `dl`; the settle button's name includes the amount.

## Player mental model and learnability

- **Prerequisites:** the student has seen the solar card, owns an empty field, and knows a settlement is annual.
- **Likely misconception:** wind is just solar at night. The option cards must state the 35% performance ratio and the seasonal wind multiplier beside solar's 80% and daylight curve.
- **First success:** compare solar and wind, build one turbine, and read the first settlement with the multiplier named.
- **Teaching order:** resource profile → capital vs solar → the generation formula → multiplier and regimes → settlement vs export → storm repair.
- **Safe practice:** the two option cards and the deal preview show both profiles before conversion, and the expected kWh band is labelled an estimate.

## Usability risks

- **Choosing wind blind** - prevention: the option cards put capital, revenue, land use and weather dependence on identical rows; recovery: the site row shows the season multiplier so the choice can be judged after the fact.
- **Reading the multiplier as a price** - prevention: the breakdown reads "6 kW/ac x 0.35 x 8,760 h x 1.05 wind = X kWh"; recovery: the settlement receipt reconciles metered kWh to payment.
- **Missing storm damage** - prevention: condition band drops and an alert chip appears on the row; recovery: `Repair structure` is offered and the settlement receipt prints the condition factor.
- **Settling twice** - prevention: the due date and a settled chip; recovery: the refusal is explained in a sentence with the prior receipt.
- **The expected kWh band read as a promise** - prevention: every pre-settlement figure is labelled a band and the receipt shows settled kWh; recovery: the receipt names the regime that made the difference.
- **A missing wind reading shown as zero** - prevention: the chip says `no reading` and the breakdown says why; recovery: the row retries at the next phase.

## Emotional experience and pacing

- **Before:** the long-game appeal of a big capital bet on a windy rise, framed as ownership of a small power station.
- **During:** patient watching; the resource chip and wind rose make the season feel alive without demanding attention.
- **After:** either a strong cheque or an honest weak-wind year, with the receipt naming which.
- **Peak and ending:** the settlement receipt is the peak; the export sale is the ending. Remove the feeling that the turbine is a lottery ticket by always showing the resource and the floor.

## Juice and feedback moments

- **Turbine built** (level 3): the site row unfolds with its capital and NAV line and the meter header updates; reduced motion: row appears with final numbers; sound: opt-in construction clunk.
- **Wind multiplier shifts** (level 1): the rose turns and the chip updates with its regime name; reduced motion: static rose with the number; sound: none.
- **Settlement receipt** (level 2): metered kWh resolves into the floor or the payment; reduced motion: final numbers; sound: opt-in register chime.

## Open questions

- Is the 6 kW/acre versus 12 kW/acre difference clear enough to make solar-versus-wind a real choice, or does the higher wind capital always dominate?
- Do players notice the wind multiplier before the first settlement, or only in the receipt?
- How much should storm repair cost before a windy site feels cursed?

## Acceptance criteria

- [ ] A student can build a wind site from the Energy card without reading a tool name or JSON.
- [ ] The build preview shows capital, decommission, expected kWh band and payback before confirmation.
- [ ] The applied wind multiplier appears in the site row or the generation breakdown with its regime name.
- [ ] Settlement and export are separate, labelled actions with receipts that reconcile to the meter.
- [ ] A duplicate settlement is refused with a friendly sentence and a link to the prior receipt.
- [ ] Storm damage is visible on the site row and repairable, and a damaged site cannot settle as if undamaged.
- [ ] The field picker marks ineligible fields with a reason; no surface accepts a typed technology id.
- [ ] The compare view shows solar and wind on identical rows and stacks at 360 px without overflow.
- [ ] The site card at 360 px is axe clean and the generation formula is unit-labelled end to end.
- [ ] The export receipt stays in the dialog and the meter visibly resets.

## Core dependencies (out of scope)

- The wind resource multiplier and its regime values must be exposed by the server and applied at settlement; the UI can only show what is published.
- Contracted floor and buy price are server constants.
- Site condition, storm damage and decommission discharge are engine-side.
- Whether the power-continuity NAV bucket has a producer is a core question.
