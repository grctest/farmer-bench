# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/55-biogas-revenue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a "Build a digester" chore, the engine's requirement gates and a buried annual-revenue readout exist, but there is no digester card, feedstock gauge, digestate planner or revenue ticket, and the digester credit is invisible unless the farm also exports power.

## What the prompt asks for

- A Biogas project under Diversify with a locked requirements checklist (herd size, power, manure supply, capital), each unmet gate naming a reason and a fix link.
- A digester card showing feedstock in storage versus daily need, gas output estimate, annual revenue, days since last payment and condition.
- A build flow whose Review shows capital, annual revenue estimate, payback, feedstock assumption, digestate nutrient value and cash after together.
- An annual settlement posted to cash as a ticket tied to the digester (period, revenue, cash delta, cumulative total), never a mystery credit.
- A digestate planner: field, bounded rate (lbs/acre), live N-P-K preview, remaining capacity and a "versus raw manure" comparison.
- A resale card if the digester can be disposed of, with resale share and resulting cash.
- Warnings for a herd too small to feed it, power unavailable and digestate storage full.
- A project card tracking cumulative revenue against capital; a locked or failed build leaves the farm unchanged and names the blocker.
- Guided Farm card under Diversify, Manual Diversify > Biogas and Nutrients > Digestate, and an AI cockpit digester view.
- Keyboard-complete at 360 px, numeric gauge labels, tabular revenue and nutrient values, reduced motion removing the gas-flame animation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biogas project entry with locked checklist | no | partial | no | Only a chore chip "Build a digester" (`action-catalog.ts:1275-1280`); the digesting content sits inside Office > Water & Energy (`office-dialog.tsx:141-147`) |
| Build gates with names and fixes | partial | yes | partial | Engine gates herd, power, already-built and cash (`diversified-enterprises.ts:1078-1121`); details render as plain receipt rows (`outcome-banner.tsx:206-214`); `SCALE_NOT_MET` has no sentence in `language.ts` |
| Capital, revenue and payback before commitment | no | partial | no | Constants exist (`diversified-enterprises.ts:287-288`); no curated summary for the digester in `action-summary.ts`; the generic Review shows only a dry-run envelope (`action-dialog.tsx:471-478`) |
| Digester card with feedstock gauge | no | no | no | No digester entity is projected; only a count (`observe.ts:4618`) |
| Annual revenue settlement and ticket | partial | partial | no | `settle_biogas_revenue` exists (`diversification.ts:350-379`) but has no catalog entry; the receipt shows at most four cents lines (`action-dialog.tsx:929-959`) |
| Digestate application | no | partial | no | `apply_digestate` (`diversification.ts:384`, engine `diversified-enterprises.ts:1513-1669`) has no catalog entry; Manure > Land return lists manure applications only (`manure-desk.tsx:625-720`) |
| Digestate is explained as a nutrient | partial | partial | no | Glossary term only (`glossary.ts:601-606`) |
| Digester revenue readout | partial | partial | no | Annual revenue appears only inside the export-meter block (`water-desk.tsx:1370-1399`) |
| Power dependency is visible | partial | partial | no | Power & backup card (`power-panel.tsx:268-310`); no link from a build checklist |
| Resale / disposal card | no | no | no | Asset-sale quotes cover land, structures and machines, not the digester |
| Cumulative revenue versus capital | no | no | no | Nothing tracks it; the record carries only last-settled markers (`diversified-enterprises.ts:18-31`) |
| AI cockpit digester view | no | no | no | The cockpit shows a job log and timeline, not a digester surface (`AIScreen.tsx:810-880`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The digester is not a projected entity: the observation publishes only `digesters: diversified.digesters.length` (`observe.ts:4618`) and a constant annual revenue (`observe-views.ts:1783-1785`), so no card can show installed day, condition, last payment or cumulative revenue.
- The digester credit is hidden by a projection condition: `energyExport` is only published when `exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1778`), and `digesterNavDeltaCents()` is a constants-only helper that nets to exactly zero (`diversified-enterprises.ts:1035-1042` with the shares at `268-270`). A player with a digester and no power export sees nothing.
- `settle_biogas_revenue` and `apply_digestate` are engine tools with no catalog definition or curated fields, so they surface at best as specialist tools with schema-derived inputs; `apply_digestate` takes a free `fieldId` instead of a named field picker.
- The build chip has no project context: no herd count versus the 100-head gate, no power state, no capital or payback line before the dialog opens.
- `SCALE_NOT_MET` and `NO_DIGESTATE_INPUT` have no player-facing sentences in `language.ts`, so the headline falls back to "Scale not met." or "No digestate input." and the useful numbers live only in the detail rows.
- There is no digestate capacity or storage surface: the digestate lot is one row among all inventory lots in Storage, with no "apply or lose it" warning.
- Manure > Land return does not distinguish digestate from raw manure, so the "better than raw manure" teaching has nowhere to land.
- No annual ticket history and no cumulative-versus-capital ledger, so the project cannot be evaluated after the first payment.
- No resale path for the digester even though it is a NAV asset with a resale share and a decommission liability.
- The AI cockpit records tool calls in a timeline (`AIScreen.tsx:89`) but has no digester view of feedstock routing, revenue or digestate.

## Proposed UX

- **Biogas card** at the end of the Home tray's farm summary (one card, not a new tab): a compact state line - herd 74/100, power on, digestate 120 kg, last payment day 210 - with one primary verb that changes by state: `Plan`, `Build`, `Settle`, `Apply digestate`.
- **Locked state**: the card expands into the requirements checklist - Herd size (74 of 100), Power (available / unavailable with a reason), Manure supply (stored tonnes versus daily need), Capital ($20,000 with cash beside it). Each row is text plus icon; each unmet row has one fix link (`Open herd`, `Open power`) tied to the disabled Build button by `aria-describedby`.
- **Build flow**: `Build` opens the standard action dialog with a Review block above Confirm - capital $20,000, annual biogas revenue $10,000 (est.), simple payback 2 years, digestate value at 2¢/kg with the 1¢/kg handling cost named, and cash after. Confirm ends in the in-dialog receipt: the seal, capital as a money line, annual revenue, payback and cash after, with `View project` and `Do another`.
- **Running card**: a feedstock gauge with a numeric label ("68% of daily need covered, 12 days of feedstock"), gas-output estimate, condition, days since last payment, and a small cumulative bar - revenue to date against capital - so profit is never confused with the contract amount.
- **Annual revenue ticket**: on `Settle`, the receipt posts the year, the contracted revenue, the digestate coproduct value, the cash delta and the new cumulative total, and restates "payback after N years"; the card's "days since payment" resets.
- **Digestate planner** (a sheet from the card, not a separate desk): field picker with name and acreage, rate bounded by digestate on hand and field acres, a live N-P-K preview, the remaining digestate, and one comparison line "digestate carries 7.5 kg N per 100 kg versus raw manure's published N". Apply ends in a receipt that names the field and the nitrogen credited.
- **Resale card** inside the project's overflow menu: resale share, cash after, decommission liability, and a hold-to-confirm because it is irreversible.
- **Empty state**: "No digester yet. A herd of 100 and available power make the biogas contract pay; the gas is flat per year and the digestate scales with your herd."
- Primary flow: Home card -> checklist -> Build Review -> receipt -> card in running state -> Settle at the year tick -> Apply digestate -> field card shows the N credit.

## Data and server needs

- Project a `DigesterView` into `TurnContext` (water/energy or infrastructure desk): id, installed year and day, capitalCents, annualRevenueCents, decommissionLiabilityCents, lastSettledYearIndex, cumulativeRevenueCents, resaleQuoteCents, conditionPct, digestateKg and feedstock capacity.
- Fix the `energyExport` projection so the digester credit is published independently of metered export kWh (`observe-views.ts:1778`), and stop deriving it from a constants-only helper.
- Type `energyExport` and `ecosystem` in the app protocol instead of leaving them `unknown` (`protocol.ts:1450-1451`).
- Add catalog definitions with curated fields for `settle_biogas_revenue` and `apply_digestate` (field picker from `context.fields`, bounded rate, unit chip) and summary lines in `action-summary.ts`.
- Publish the digestate nutrient content and the field delta in the `apply_digestate` preview details (the engine already returns `nitrogenKgHa`, `digestateKg` and `consumedValueCents` at `diversified-enterprises.ts:1652-1661`).
- Project the digester resale quote and decommission liability alongside the other asset-sale quotes.

## Accessibility

- The requirements checklist uses text plus icon, never a green check alone; the herd row reads "74 of 100 cows".
- The feedstock gauge carries its numeric label in the DOM ("68%, 12 days"), not only a bar.
- Revenue, capital and nutrient values are tabular with units ($, kg, lb N/acre) and a consistent sign.
- Keyboard: card -> checklist links -> Build -> Review -> Confirm -> receipt `View project`; Escape closes the planner and returns focus to the digester card.
- At 360 px the checklist and the nutrient preview stack in one column with no horizontal overflow, and the Apply button keeps a 44 px target.
- Reduced motion removes the dome rise and gas-flame animation and shows the final gauge and totals.

## Player mental model and learnability

- **Prerequisites:** the student knows the herd produces manure, that a digester is a capital asset with a yearly contract, and that digestate is a nutrient source.
- **Likely misconception:** the digester runs itself once built. It needs a herd to feed it and power to run, so the card must keep the herd and power rows visible after the build, not just before it.
- **First success:** meet the herd and power requirements, build the digester and collect the first annual payment.
- **Teaching order:** see the locked checklist, grow the herd, preview capital and payback, build, settle the first year, then apply the digestate and watch the field's N credit.
- **Safe practice:** the locked card is free to inspect, and the build Review shows the whole deal before any cash moves.

## Usability risks

- **Building a digester the herd cannot feed** - prevention: the checklist shows "74 of 100 cows" and the Build button stays disabled with the reason attached; recovery: `Open herd` or a smaller digester option when the catalog offers one.
- **Treating the annual contract as profit** - prevention: the running card shows cumulative revenue against capital and the ticket restates payback; recovery: the project ledger explains the remaining gap.
- **Believing there is no digester revenue (trust risk)** - prevention: the card shows the annual revenue and last-payment day from the digester's own view, not from the export slice; recovery: the ticket reconciles the payment when it settles.
- **A digestate lot that silently piles up** - prevention: a storage row warns at 80% and says what is lost; recovery: `Apply digestate` is one click from the warning.

## Emotional experience and pacing

- **Before:** aspiration while the checklist is still red and the herd is short.
- **During:** the small satisfaction of watching the herd row flip to a check, then reading a legible build deal.
- **After:** pride at the first contracted payment and at putting digestate back on the field - waste in, gas and fertilizer out.
- **Peak and ending:** the first revenue ticket is the peak; the digestate application closing the loop on a field is the ending. Remove any feeling that the payment is a mystery credit.

## Juice and feedback moments

- **Requirements check flips** (level 1): the herd row turns from "74 of 100" to a checked "100 of 100" with the number staying visible; reduced motion: instant swap; sound: none.
- **Build complete** (level 3): the digester dome rises on its site and the feedstock gauge fills; reduced motion: final dome and gauge values with a brief highlight; sound: a low thrum, opt-in.
- **Annual revenue** (level 2): the ticket slides in and the cash figure counts up to the contracted amount, ending exactly on it; reduced motion: final amount with the cumulative total; sound: none.
- **Digestate application** (level 2): the field's nutrient bar rises as the spreader passes; reduced motion: bars jump to final values; sound: none.

## Open questions

- The engine declares the biogas payment flat (`BIOGAS_REVENUE_IS_FLAT = true`, `diversified-enterprises.ts:298-300`): does a flat contract teach the herd dependency better than per-head revenue would?
- The engine gate is 100 head while the prompt's example copy says 150 (`diversified-enterprises.ts:262`): which number should the player-facing copy use so the first season is reachable?
- Does a "versus raw manure" comparison teach digestate's value, or is one N-credit line on the field enough?

## Acceptance criteria

- [ ] A student can see why the digester is locked and what unlocks it without reading JSON.
- [ ] Building shows capital, annual revenue, payback, digestate value and cash after before confirmation.
- [ ] The annual revenue lands in cash with a ticket tied to the digester and a cumulative total.
- [ ] The digester credit is visible with no power export.
- [ ] Digestate application changes field nutrients and is visible on the field card afterward.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A locked or failed build leaves the farm unchanged and names the blocker and its fix.
- [ ] The herd-size and power dependencies stay visible after the build.
- [ ] No site or tool id appears on the card or planner; fields come from a named list.
- [ ] Manure and digestate amounts are bounded, unit-labelled and show remaining capacity.
- [ ] The build and each annual settlement end in an in-dialog receipt that reconciles to the project card.
- [ ] The planner is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Digester capital, annual revenue, herd gate, resale share and decommission share are engine constants (`diversified-enterprises.ts:262`, `268-270`, `287-288`).
- Digestate yield per head, value and handling cost, and the nutrient credited on application, are herd/digester engine rules (`diversified-enterprises.ts:291-294`, `1214-1330`, `1513-1669`).
- Power availability and export metering come from the power system (`power-system.ts`).
- NAV treatment of the digester asset and its decommission liability comes from scoring.
