# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/55-biogas-revenue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Market action "Build a digester", an Opportunity Board card and a dry-run Review exist, and the engine gates herd, power and cash and settles biogas with a digestate coproduct, but there is no Biogas project card, feedstock gauge, digestate planner or revenue ticket. The digester credit is still invisible unless the farm also exports power, and the digestate lot appears on the Market board as a phantom saleable lot quoted at 1¢.

## What the prompt asks for

- A Biogas project under Diversify with a locked requirements checklist (herd, power, manure, capital), each unmet gate naming a reason and a fix.
- A digester card: feedstock versus daily need, gas estimate, annual revenue, days since payment, condition.
- A build Review showing capital, revenue estimate, payback, feedstock assumption, digestate nutrient value and cash after together.
- An annual settlement ticket tied to the digester (period, revenue, cash delta, cumulative), never a mystery credit.
- A digestate planner: named field, bounded rate, live N-P-K preview, remaining capacity and a "versus raw manure" line.
- A resale card with resale share, cash after and decommission liability.
- Warnings for a herd too small, power unavailable and digestate storage full.
- A project card tracking cumulative revenue against capital.
- Guided Farm card under Diversify, Manual Diversify > Biogas and Nutrients > Digestate, and an AI cockpit digester view.
- Keyboard-complete at 360 px, numeric gauge labels, tabular units, reduced motion removing the gas-flame animation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biogas project entry with locked checklist | partial | partial | no | Opportunity Board card "Build a digester and sell biogas" with `requires: 'a qualifying herd'` (`profit-opportunities.ts:209-213`, `farm-desk.tsx:390-432`); Market action "Build a digester" (`action-catalog.ts:1279-1284`); no project card, and the energy desk sits in Office > Water & Energy (`office-dialog.tsx:158`, `288`) |
| Build gates with names and fixes | partial | partial | partial | Engine gates herd, power, already-built and cash (`diversified-enterprises.ts:1122-1166`); details render as raw receipt rows (`outcome-banner.tsx:218-227`, `596-609`); `SCALE_NOT_MET` copy is about power units, not herd (`language.ts:894-895`) |
| Capital, revenue and payback before commitment | partial | partial | partial | Constants exist (`diversified-enterprises.ts:286-287`); the `markets` dry-run shows `capitalCents`/`annualRevenueCents` as raw integers (`preview-details.ts:35-38`); no payback, digestate value or cash-after summary (`action-summary.ts` has no digester entry) |
| Digester card with feedstock gauge | no | no | no | Only a count is projected (`observe.ts:4596`); no digester entity reaches the client |
| Annual revenue settlement and ticket | partial | partial | partial | `settle_biogas_revenue` is a specialist tool with no catalog entry (`diversification.ts:348-380`, surfaced generically at `action-catalog.ts:2694-2717`); receipt rows are raw cents (`outcome-banner.tsx:174`, `596-609`) |
| Digestate application | partial | partial | partial | `apply_digestate` is a specialist tool (`diversification.ts:381-420`, engine `diversified-enterprises.ts:1550-1660`); `fieldId` resolves to a named field select via `entityOptions` (`entity-options.ts:176`), but no rate or quantity input exists; Manure > Land return lists manure applications only with raw ids (`manure-desk.tsx:623-720`) |
| Digestate is explained as a nutrient | partial | partial | no | Glossary term only (`glossary.ts:602-606`); the sale gate says "digestate is applied to fields rather than sold" (`diversified-enterprises.ts:317-324`) |
| Digestate lot does not read as a saleable lot | no | no | no | All inventory lots become saleable lots (`observe-views.ts:1261-1266`) and quote `max(1, round(price))` = 1¢ because no market price exists (`observe-views.ts:1283-1296`); the sale then refuses (`market-system.ts:1550-1559`) |
| Digester revenue readout | partial | partial | no | Annual revenue appears only inside the export-meter block (`water-desk.tsx:1397-1402`, hidden entirely at `1373-1377`) |
| Power dependency is visible | partial | partial | no | Power & backup card (`power-panel.tsx:322`), but no link from the build gate |
| Resale / disposal card | partial | partial | no | The digester is a structure in the generic asset-sales list with a raw id and resale value (`observe-views.ts:1880-1899`); `retire_enterprise` supports `target: 'digester'` (`diversification.ts:706-715`) but has no catalog entry |
| Cumulative revenue versus capital | no | no | no | Nothing tracks it; the record keeps only `lastSettledYearIndex` (`diversified-enterprises.ts:238-246`) |
| AI cockpit digester view | no | no | partial | The cockpit is a job launcher plus live output and timeline (`AIScreen.tsx:633-647`, `726-732`); a decision-trace panel exists only on the run detail page (`RunDetail.tsx:668`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The digester is not a projected entity: the observation publishes only `digesters: diversified.digesters.length` (`observe.ts:4596`), so no card can show installed day, condition, last payment or cumulative revenue.
- The Opportunity Board card says it requires "a qualifying herd" (`profit-opportunities.ts:209-213`) but it is shown whenever the farm has any livestock or any field (`profit-opportunities.ts:585-586`), while the engine needs 100 head (`diversified-enterprises.ts:260`). The card appears long before it can succeed, with no current/target herd count.
- The digester credit is still hidden by a projection condition: `energyExport` is published only when `exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1791`), and `digesterNavDeltaCents()` nets to exactly zero (1,000,000 + 1,200,000 - 2,000,000 - 200,000, `diversified-enterprises.ts:1089-1096`). A digester owner with no power export sees nothing.
- `SCALE_NOT_MET` now has a sentence, but it describes power load ("Add a power unit or shed load", `language.ts:894-895`), so a herd-gate refusal reads as a power problem. `NO_DIGESTATE_INPUT` says "Feed it feedstock first" (`language.ts:795-796`) when it actually means there is no digestate lot to apply.
- The build Review shows raw cent integers with humanized camelCase labels and the raw `digesterId`; no payback, digestate value or cash-after line is composed (`preview-details.ts:20-63`, `action-summary.ts` has no digester entry).
- `settle_biogas_revenue` and `apply_digestate` have no catalog definitions: they appear as specialist actions with schema-derived inputs, labelled by humanized tool name (`action-catalog.ts:2694-2717`), with no curated field label, fee or rate, and no digestate-on-hand shown next to the field picker.
- There is no digestate storage surface and no "apply or lose it" warning; the lot is one more inventory row whose product name does not resolve in the catalog (`market-desk.tsx:732-739`).
- The digestate lot is listed under "Saleable lots" with a Sell button and a 1¢/unit quote (`market-depth.tsx:323-343`), even though every sale path refuses it. That is a phantom quote the prompt's "never hide" rule is meant to prevent.
- Manure > Land return does not distinguish digestate from raw manure, so the "better than raw manure" teaching has nowhere to land; the list also prints raw application and field ids (`manure-desk.tsx:704-705`).
- No annual ticket history and no cumulative-versus-capital ledger, so the project cannot be evaluated after the first payment.
- Resale exists only as a generic structure row plus a specialist `retire_enterprise`; there is no named card, no resale-share explanation and no decommission liability preview (`observe-views.ts:1880-1899`, `diversification.ts:706-715`).
- The AI cockpit records tool calls in a timeline but has no digester view of feedstock routing, revenue or digestate (`AIScreen.tsx:633-647`).

## Proposed UX

- **Biogas card** on the Home tray's farm summary (one card, not a new tab): a compact state line - herd 74/100, power on, digestate 120 kg, last payment day 210 - with one primary verb that changes by state: `Plan`, `Build`, `Settle`, `Apply digestate`.
- **Locked state**: the card expands into the requirements checklist - Herd (74 of 100), Power (available / unavailable with a reason), Digestate capacity, Capital ($20,000 with cash beside it). Each row is text plus icon; each unmet row has one fix link (`Open herd`, `Open power`) tied to the disabled Build button by `aria-describedby`.
- **Build flow**: Review shows capital $20,000, annual biogas revenue $10,000 (est.), simple payback 2 years, digestate value at 2¢/kg with the 1¢/kg handling cost named, decommission liability $2,000 and cash after. Confirm ends in an in-dialog receipt: the seal, capital, revenue, payback and cash after, with `View project` and `Do another`.
- **Running card**: feedstock gauge with a numeric label ("68% of daily need covered, 12 days of feedstock"), gas estimate, condition, days since last payment and a cumulative bar - revenue to date against capital.
- **Annual revenue ticket**: on `Settle`, the receipt posts the year, contracted revenue, digestate coproduct value, handling cost, cash delta and new cumulative total, and restates "payback after N years".
- **Digestate planner** (a sheet from the card): field picker with name and acreage, an application rate bounded by digestate on hand and field acres, a live N-P-K preview, remaining digestate, and one comparison line "digestate carries 7.5 kg N per 100 kg versus raw manure's published N". Apply ends in a receipt naming the field and the nitrogen credited.
- **Resale card** in the project overflow: resale share, cash after, decommission liability, and a hold-to-confirm because it is irreversible.
- **Empty state**: "No digester yet. A herd of 100 and available power make the biogas contract pay; the gas is flat per year and the digestate scales with your herd."
- Primary flow: card -> checklist -> Build Review -> receipt -> running card -> Settle at the year tick -> Apply digestate -> field card shows the N credit.

## Data and server needs

- Project a `DigesterView` into `TurnContext` (water/energy desk): id, installed year and day, capitalCents, annualRevenueCents, decommissionLiabilityCents, lastSettledYearIndex, cumulativeRevenueCents, resaleQuoteCents, conditionPct, digestateKg and feedstock capacity.
- Publish the digester credit independently of metered export kWh (`observe-views.ts:1791`) and stop deriving visibility from a constants-only helper.
- Type `energyExport` in the app protocol instead of leaving it `unknown` (`protocol.ts:1526`).
- Add catalog definitions with curated fields for `settle_biogas_revenue` and `apply_digestate` (named field picker, bounded rate, unit chip, digestate on hand) and summary lines in `action-summary.ts`.
- Exclude digestate (and other gated coproducts) from the saleable-lot list, or publish the block reason on the row so the 1¢ quote is never shown as a price.
- Publish the digestate nutrient content and the field delta in the `apply_digestate` preview (the engine already returns `nitrogenKgHa`, `digestateKg` and `consumedValueCents`, `diversified-enterprises.ts:1650-1658`).
- Project the digester resale quote and decommission liability alongside the other asset-sale quotes.

## Accessibility

- The requirements checklist uses text plus icon, never a green check alone; the herd row reads "74 of 100 cows".
- The feedstock gauge carries its numeric label in the DOM ("68%, 12 days"), not only a bar.
- Revenue, capital and nutrient values are tabular with units ($, kg, lb N/acre) and a consistent sign.
- Keyboard: card -> checklist links -> Build -> Review -> Confirm -> receipt `View project`; Escape closes the planner and returns focus to the digester card.
- At 360 px the checklist and nutrient preview stack in one column with no horizontal overflow, and the Apply button keeps a 44 px target.
- Reduced motion removes the dome rise and gas-flame animation and shows the final gauge and totals.

## Player mental model and learnability

- **Prerequisites:** the student knows the herd produces manure, that a digester is a capital asset with a yearly contract, and that digestate is a nutrient source.
- **Likely misconception:** the digester runs itself once built. It needs a herd to feed it and power to run, so the card must keep the herd and power rows visible after the build, not just before.
- **First success:** meet the herd and power requirements, build the digester and collect the first annual payment.
- **Teaching order:** see the locked checklist, grow the herd, preview capital and payback, build, settle the first year, then apply the digestate and watch the field's N credit.
- **Safe practice:** the locked card is free to inspect, and the Review shows the whole deal before cash moves.

## Usability risks

- **Building a digester the herd cannot feed** - prevention: the checklist shows "74 of 100 cows" and Build stays disabled with the reason attached; recovery: `Open herd` or a smaller digester when the catalog offers one.
- **Treating the annual contract as profit** - prevention: the running card shows cumulative revenue against capital and the ticket restates payback; recovery: the project ledger explains the remaining gap.
- **A misleading gate sentence** - prevention: the herd gate says "you need 100 head" rather than the power copy; recovery: the fix link opens the herd screen.
- **Selling digestate by mistake** - prevention: the digestate is not a saleable row, or the row states "not sellable - apply to a field"; recovery: the block offers `Apply digestate`.
- **A digestate lot that silently piles up** - prevention: a storage row warns at 80% and says what is lost; recovery: `Apply digestate` is one click from the warning.
- **A zero NAV delta read as "no value"** - prevention: label the figure "season profit after resale and decommission" instead of NAV delta; recovery: the project bar shows revenue against capital.

## Emotional experience and pacing

- **Before:** aspiration while the checklist is still red and the herd is short.
- **During:** the small satisfaction of watching the herd row flip to a check, then reading a legible build deal.
- **After:** pride at the first contracted payment and at putting digestate back on the field - waste in, gas and fertilizer out.
- **Peak and ending:** the first revenue ticket is the peak; the digestate application closing the loop on a field is the ending. Remove any feeling that the payment is a mystery credit.

## Juice and feedback moments

- **Requirements check flips** (level 1): the herd row turns from "74 of 100" to a checked "100 of 100" with the number staying visible; reduced motion: instant swap; sound: none.
- **Build complete** (level 3): the digester dome rises on its site and the feedstock gauge fills; reduced motion: final dome and gauge values; sound: a low thrum, opt-in.
- **Annual revenue** (level 2): the ticket posts and cash counts up to the contracted amount, ending exactly on it; reduced motion: final amount with the cumulative total; sound: none.
- **Digestate application** (level 2): the field's nutrient bar rises as the spreader passes; reduced motion: bars jump to final values; sound: none.

## Open questions

- The engine declares the biogas payment flat (`BIOGAS_REVENUE_IS_FLAT = true`, `diversified-enterprises.ts:300`): does a flat contract teach the herd dependency better than per-head revenue would?
- The engine gate is 100 head (`diversified-enterprises.ts:260`) while the prompt's example copy says 150: which number should the player-facing copy use so the first season is reachable?
- Does a "versus raw manure" comparison teach digestate's value, or is one N-credit line on the field enough?

## Acceptance criteria

- [ ] A student can see why the digester is locked and what unlocks it without reading JSON.
- [ ] Building shows capital, annual revenue, payback, digestate value and cash after before confirmation.
- [ ] The annual revenue lands in cash with a ticket tied to the digester and a cumulative total.
- [ ] The digester credit is visible with no power export.
- [ ] Digestate application changes field nutrients and is visible on the field card afterward.
- [ ] The digestate lot is never presented as a saleable lot at a made-up price.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A locked or failed build leaves the farm unchanged and names the blocker and its fix.
- [ ] The herd-size and power dependencies stay visible after the build.
- [ ] No site or tool id appears on the card or planner; fields come from a named list.
- [ ] Manure and digestate amounts are bounded, unit-labelled and show remaining capacity.
- [ ] The build and each annual settlement end in an in-dialog receipt that reconciles to the project card.
- [ ] The planner is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Digester capital, annual revenue, herd gate, resale share and decommission share are engine constants (`diversified-enterprises.ts:260`, `266-268`, `286-287`).
- Digestate yield per head, value and handling cost, and the nutrient credited on application, are herd/digester engine rules (`diversified-enterprises.ts:289-293`, `1258-1386`, `1550-1660`).
- Power availability and export metering come from the power system (`power-system.ts`).
- NAV treatment of the digester asset and its decommission liability comes from scoring.
