# Wind turbine site - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/energy-02-wind-turbine.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. A field can be converted to a wind site and the installation then appears in the Water & Energy office desk with technology, field, condition gauge, capacity, performance ratio, capital, annual revenue, decommission liability and last settled kWh (`water-desk.tsx:1296-1366`, `water-plan.ts:1267-1337`), while export settles from a real meter (`water-desk.tsx:1371-1426`, `power-system.ts:597-618,632-757`). Since the previous report, refusal copy now exists for `ALREADY_CONVERTED`, `FIELD_HAS_CROP`, `NO_ENERGY_SITES`, `ALREADY_SETTLED` and `SCALE_NOT_MET` (`language.ts:396-397,419,589-592,797-798,894-895`), storm damage raises a `STRUCTURE_STORM_DAMAGE` notice with `repair_structure` (`infrastructure-assets.ts:1428-1441`), and `retire_enterprise` discharges the decommission payable (`diversification.ts:641-726`). The wind multiplier, the generation formula, the solar-versus-wind compare, the settlement due date and receipt, and a wind resource indicator are still absent from every player surface.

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
| Convert a field to wind | partial | partial | partial | `action-catalog.ts:1262-1270` over `convert_field_to_energy`; `diversification.ts:187-257` owns the tool, the technology is an enum select and the field target is the generic picker. |
| Energy shop card with wind economics | no | no | no | `shop-dialog.tsx:17-32` has no Energy tab; `ENERGY_ECONOMICS` (`diversified-enterprises.ts:82-91`) is unread in `src/_astro`. |
| Compare solar vs wind | no | no | no | No component reads either profile; the technology select shows bare words (`action-catalog.ts:2187-2201`). |
| Build preview: capital, decommission, kWh band, payback | partial | partial | partial | Review dry run returns capital, annual revenue, payback, NAV delta and decommission (`diversified-enterprises.ts:824-843`) as raw rows (`outcome-banner.tsx:596-609`); no kWh band, no wind-resource note, and the Deal section shows only the selected field (`action-summary.ts:452-465`) because there is no energy case (`445-485`). |
| Ineligible fields listed with a reason | no | no | no | `fieldTargets` lists every field equally (`action-catalog.ts:1605-1640`); `energyUse`/stand are never read in `src/_astro`. |
| Site card: condition, capacity, PR, kWh, multiplier | partial | partial | no | `water-desk.tsx:1296-1366` shows condition, capacity, PR, capital, annual revenue, decommission and last settled kWh; no multiplier, no resource, no due date. |
| Settlement due date and one-click settle | partial | partial | partial | `settle_energy_contracts` (`diversification.ts:258-297`) has no curated verb; a generic specialist button can appear in the Water desk Quick actions (`water-desk.tsx:561-570,2216-2237`) and always under More tools (`action-catalog.ts:2694-2716`); `ALREADY_SETTLED` copy exists but is generic (`language.ts:419`). |
| Export meter with share, price, quote, sell | partial | partial | partial | `water-desk.tsx:1371-1426` shows metered kWh, tariff, credit and "Settle export"; no 50% share line and no amount on the button; quote is `power-system.ts:597-618`. |
| Settlement receipt with floor applied | partial | partial | partial | Receipt lines keep only `SETTLEMENT_KEY` matches (`settlement-preview.ts:37-50,63-64`), dropping `kwhGenerated`, `windMultiplier`, `exportKwh` and `contractedFloorShare`; engine data at `diversified-enterprises.ts:1066-1078`. |
| Storm damage, alert, repair path | partial | partial | no | Condition shows on the row (`water-desk.tsx:1311-1328`); the generic notice and `repair_structure` exist (`infrastructure-assets.ts:1428-1441`, `machinery-repair.ts:502`), but nothing ties them to the site. |
| Map energy overlay | no | no | no | `view-model.ts:163-221` and `302-321` render fields, herds and housing only. |
| Wind regime in accessible names | no | no | no | The weather card prints wind m/s only (`weather-card.tsx:77-103`); no regime or multiplier appears anywhere in `src/_astro`. |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`RunDetail.tsx` decision trace).

## Gaps

- There is no Energy card at all. Wind lives inside the Water & Energy office desk (`water-desk.tsx:1282-1428`) beside irrigation and water rights, and the Shop has no Energy tab (`shop-dialog.tsx:17-32`).
- The wind multiplier is never shown. The engine stores `lastSettledWindMultiplier` (`diversified-enterprises.ts:1049-1051`) and exposes it in `get_enterprise_status` (`diversification.ts:498-499`), but `EnergySiteRow` projects neither it nor the reference speed (`water-plan.ts:1267-1280`).
- The generation formula is invisible: `capacityKw * performanceRatio * 8760 * seasonWindMultiplier` (`diversified-enterprises.ts:956-959`) has no player-facing rendering, and `ENERGY_WIND_REFERENCE_MS` (`140-147`) appears only in the tool payload (`diversification.ts:500`).
- The compare sheet does not exist, and the technology select shows bare `solar`/`wind` instead of per-acre economics (`action-catalog.ts:2187-2201`).
- The field picker cannot show "has a standing crop" or "already an energy site": `fieldTargets` reads only acres, crop, stage and pH (`action-catalog.ts:1605-1640`), although the engine refuses with `FIELD_HAS_CROP` and `ALREADY_CONVERTED` (`diversified-enterprises.ts:695-704`).
- No settlement due date, no "already settled this year" chip and no per-site payment: `EnergySiteRow` drops `lastSettledYearIndex` (`water-plan.ts:1267-1280`), and `settlementDueDay` exists only in the tool payload (`diversification.ts:496`).
- Export settlement does not state the 50% export share (`diversified-enterprises.ts:282-283`) or put the quote on the button; the block prints meter, tariff and credit only (`water-desk.tsx:1380-1403`).
- The export block has no zero state: at meter 0 the slice is omitted (`observe-views.ts:1790-1801`) and the card prints "Not published - the market desk slice carries no metered export or digester credit" (`water-desk.tsx:1373-1377`).
- Fixed (partly): storm damage now posts a generic `STRUCTURE_STORM_DAMAGE` notice with a `repair_structure` path (`infrastructure-assets.ts:1428-1441`) and retirement discharges the liability (`diversified-enterprises.ts:1407-1548`), but the notice carries raw cents and tool names (`infrastructure-assets.ts:1439`), and the site row has no alert, inspect or repair verb.
- No energy site appears on the farm map, so the turbine never becomes a place (`view-model.ts:163-221,302-321`).
- Fixed: `language.ts` now has entries for `ALREADY_SETTLED`, `NO_ENERGY_SITES`, `ALREADY_CONVERTED`, `FIELD_HAS_CROP` and `SCALE_NOT_MET` (`language.ts:396-397,419,589-592,797-798,894-895`); `SCALE_NOT_MET` however describes a power-scale shortfall, not a herd gate (`894-895`).
- Glossary covers NAV (`glossary.ts:346-353`) and digestate (`601-607`) but not performance ratio, capacity factor, wind multiplier, export meter or contracted floor.
- (new) The site record is capped at 14 fields (`records.ts:15,167,216-231`). A settled wind site has 16 primitive keys (`diversified-enterprises.ts:731-745,1035-1054`), so `lastSettledKwhGenerated` and `lastSettledConditionFactor` are dropped; the card's "Last settled kWh" row (`water-desk.tsx:1360-1365`) will read "Not published - no settlement yet" forever on a wind site.
- (new) The Settle export button is `size="sm"` (`water-desk.tsx:1416-1422`), 28 px tall (`button.tsx:21-26`), below the prompt's 44 px target.

## Proposed UX

- One Energy card in the Water & Energy desk that is a compact roster, not a second dashboard. Each site is one row: technology glyph, field id, `12 kW` or `6 kW`, condition band, a season-resource chip and one primary verb.
- Wind rows carry `1.05 wind · cool` with a sparkline drawn from the season wind mean; solar rows carry `solar 18.2 MJ/m²` from the same weather projection. A missing reading prints `no reading`, never `0.00`.
- The card header is one line of settled truth: `2 sites · 1 settlement due · meter 1,240 kWh`, with the export meter as a second row rather than a separate card.
- Convert flow: *Where* is a field picker that keeps every field, greys the ineligible ones and writes the reason inline (`has a crop - terminate first`, `already a wind site · ENERGY-3`), with the eligible field preselected.
- *What* is two option cards side by side, Solar and Wind, each with `12 kW/ac · PR 0.80 · $9,000/ac` versus `6 kW/ac · PR 0.35 · $14,000/ac`, expected annual revenue and one weather note ("wind is seasonal; solar follows daylight"). This is the compare sheet, in place, before commitment.
- *The deal*: acres (bounded 1..field acres, default whole field), capital, decommission liability, expected annual kWh as a labelled band, payback years and "replaces crop land for the year".
- The wind-resource note reads "Long-run assumption: 6 m/s reference wind; this season settles on the measured mean." It is styled as an estimate, not a promise.
- After conversion, the new site row expands in place with a receipt: cash before/after, NAV delta, capital, decommission, and a Settle button if due.
- Settlement: the button reads `Settle 2026 contract · due day 365`; when paid it becomes a quiet `settled Y1 · $4,320` chip. The receipt ends inside the dialog with per-site rows (metered kWh, multiplier applied, floor applied yes/no, contracted vs export split, payment), the ledger line and a "Sell export" CTA.
- Export: `Sell export · 620 kWh · $49.60` on the button face; read-only meter text with "Your meter sets this"; a confirm card with kWh, 50% share, 8¢/kWh and net; the receipt reconciles gross to net and the meter visibly resets to `0 kWh` behind it.
- Storm: a damaged structure shows a red condition band plus `storm · 62%` chip and one `Repair structure` verb; the settlement receipt prints the condition factor so a storm year pays less and says why.
- Withholding: the advanced compare view unlocks only after one solar and one wind site exist; until then the two option cards are enough.

## Data and server needs

- Project a typed energy desk slice instead of leaving the data in `get_enterprise_status`: per-site `technology`, `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay`, `lastSettledYearIndex`, `lastSettledWindMultiplier` and `enablingTool` already exist in `diversification.ts:476-504` and can move into the observation.
- Publish the season wind mean and multiplier for the current year (the tool computes them at settlement, `diversification.ts:267-283`); the regime name comes from the climate regime already carried on state.
- Publish `ENERGY_ECONOMICS` and `ENERGY_METER_PROFILES` per technology (`diversified-enterprises.ts:82-102`) as a catalog slice, the way other desk catalogs are published in `protocol.ts`.
- Extend `energyExport` (`protocol.ts:1526`, currently `unknown`) and `observe-views.ts:1790-1801` with `exportShare`, `gridUp`, `lienBlocked`, cumulative exported kWh/credit and a last-export receipt.
- Return per-site settlement rows (payment, floorApplied, kwhGenerated, exportKwh, windMultiplier) - the engine already builds them at `diversified-enterprises.ts:947-985` but only aggregates them at `1066-1078`.
- Add a typed site projection or raise the 14-field record cap (`records.ts:167`) so a wind site's settled kWh survives.
- Field targets need eligibility flags; the field projection does not carry `energyUse` today (`observe.ts:1019-1138`, `field-state.ts:238-243`).
- The map overlay needs energy sites in `FarmView` (`view-model.ts:143-161,302-321`).

## Accessibility

- Keyboard path: "More tools" -> Convert a field to energy -> target select -> technology select -> Review -> Do it -> receipt; the dialog traps focus and returns it to the opener (`use-focus-trap.ts:7-59`, `action-dialog.tsx:166`).
- The wind chip's accessible name is the number, unit and regime: "1.05 wind multiplier, cool season"; the visible chip may be shorter.
- The wind sparkline is decorative; its data is repeated in a caption and a table row ("season mean 6.3 m/s · multiplier 1.05").
- Every number carries a unit and uses tabular figures: kW, kWh, m/s, $/acre, ¢/kWh.
- Condition is text plus colour: "condition 62% · fair" beside the gauge, never a red ring alone (`water-desk.tsx:1311-1328`).
- Reduced motion: the wind rose is static, the meter does not sweep, and the receipt numbers appear settled.
- At 360 px the two technology cards stack; the site `dl` drops from two columns to one; the export button wraps below the quote - and every control must be at least 44 px, which the current 28 px export button is not (`water-desk.tsx:1416-1422`, `button.tsx:21-26`).
- Axe: the site list is a list with headings; the export summary is a `dl`; the settle button's name includes the amount.

## Player mental model and learnability

- **Prerequisites:** the student has seen the solar card, owns an empty field, and knows a settlement is annual.
- **Likely misconception:** wind is just solar at night. The option cards must state the 35% performance ratio and the seasonal wind multiplier beside solar's 80% and daylight curve.
- **First success:** compare solar and wind, build one turbine, and read the first settlement with the multiplier named.
- **Teaching order:** resource profile -> capital versus solar -> the generation formula -> multiplier and regimes -> settlement versus export -> storm repair.
- **Safe practice:** the two option cards and the deal preview show both profiles before conversion, and the expected kWh band is labelled an estimate.

## Usability risks

- **Choosing wind blind** - prevention: the option cards put capital, revenue, land use and weather dependence on identical rows; recovery: the site row shows the season multiplier so the choice can be judged after the fact.
- **Reading the multiplier as a price** - prevention: the breakdown reads "6 kW/ac x 0.35 x 8,760 h x 1.05 wind = X kWh"; recovery: the settlement receipt reconciles metered kWh to payment.
- **Missing storm damage** - prevention: the condition band drops and an alert chip appears on the row; recovery: `Repair structure` is offered and the settlement receipt prints the condition factor.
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
