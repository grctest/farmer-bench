# Solar and wind electricity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/53-solar-wind-electricity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `convert_field_to_energy` builds a solar or wind site with capital, a contracted revenue basis, a payback estimate, a NAV delta and a booked decommission liability, and the Water desk already lists every site with capital, annual revenue, liability and condition plus an export meter; the Review preview and receipt now keep those lines. But there is no crop-versus-energy comparison, no payback meter or payment rhythm on the site card, no per-project decommission action, and the prompt's "flat contract" premise is out of date: revenue is now metered from weather and site condition with a contracted floor, and the UI does not explain that.

## What the prompt asks for

- An energy asset built on a field with a clear capital cost, contract terms and annual revenue.
- Honesty about what drives revenue: a flat contracted payment, not the weather, unless the core links generation to weather.
- Payback shown: years to recover capital, cumulative revenue and remaining contract term.
- The decommission liability carried as a real future obligation, visible in net worth and settled at end of life.
- A diversification comparison: energy income versus cropping the same field.
- An Energy card, a field action, a project card with payback, an annual payment in the inbox and a decommission reserve line.
- A conversion dialog with field picker (growing crop disabled with reason), project choice with capacity, capital, annual payment and payback per option, and a comparison row.
- A payback meter with text ("$48,000 of $120,000 recovered, 6.4 years to go") - never a bare bar.
- A weather note labelled as planning information when the contract is flat.
- Warnings when the decommission liability exceeds remaining contract payments or the field is the best corn ground.
- A build receipt with the seal, capital, annual payment, term, liability and payback, plus "View project" and "Build another".
- Keyboard completion, tabular money and kW, reduced motion on the turbine spin, and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Energy option with available fields | partial | partial | partial | A catalog verb targeting a field (`action-catalog.ts:1262-1270`); the field picker is the generic record list (`entity-options.ts:141-157`, `:176`); the hub is the Water desk card (`water-desk.tsx:1282-1428`) with an empty state pointing at the Shop (`:1290-1294`); the trace has no energy domain (`decision-trace.ts:22-103`) |
| Compare crop income with energy income and capital | no | no | no | No summary case (`action-summary.ts:445-485`); the engine quote prices capital and revenue (`diversified-enterprises.ts:165-204`) but no last-year crop income is read |
| Convert with capital, payment, term and liability confirmed | partial | partial | partial | Schema is technology, field, acres and dry_run (`diversification.ts:199-227`); the handler returns capital, annual revenue, payback, NAV delta and decommission (`diversified-enterprises.ts:824-843`) and the Review dry-run previews them (`dry-run.ts:27-57`); the receipt keeps payback and cents lines (`settlement-preview.ts:37-50`); there is no contract term in the core (`diversified-enterprises.ts:217-235`) |
| Project card with payback meter, payments and remaining term | partial | partial | no | The site card shows technology, field id, condition, capacity, performance ratio, capital, annual revenue, liability and last settled kWh (`water-desk.tsx:1297-1369`, `water-plan.ts:1268-1337`); no payback, term, cumulative revenue or next payment |
| Annual payment lands in the inbox and cash | partial | partial | partial | `settle_energy_contracts` exists (`diversification.ts:258-296`) but is specialist-only (`action-catalog.ts:2694-2717`); settlement posts per site (`diversified-enterprises.ts:990-1013`) and cash moves (`cash-readout.tsx:9-33`); there is no inbox entry and no due day in the UI |
| Decommission planned and settled at end of life | partial | partial | no | The liability is booked at conversion (`diversified-enterprises.ts:728-784`) and shown on the card (`water-desk.tsx:1354-1359`); `retire_enterprise` pays it at divestiture (`diversified-enterprises.ts:1401-1502`) but has no catalog entry (`action-catalog.ts:2694-2717`) and retires every energy site and digester at once |
| Weather honesty | no | no | no | Revenue is now metered from weather and condition with a contracted floor (`diversified-enterprises.ts:896-984`); the weather strip shows hazards and work windows only (no solar, wind or energy note in `weather-strip.tsx`) |
| Export meter and power sale | yes | partial | partial | Export card with meter, tariff and credit (`water-desk.tsx:1371-1426`), a `sell-power` catalog action (`action-catalog.ts:1271-1277`), the `energyExport` slice (`observe-views.ts:1790-1801`) and engine settlement (`power-system.ts:628-757`) |
| Empty state that teaches the next step | partial | partial | no | "No energy installations reported. Convert a field from the Shop or the specialist energy tools." (`water-desk.tsx:1290-1294`) - it does not name the field picker or the conversion verb |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **No comparison.** The conversion form shows no "cropping this field earned $X" row and no energy payment beside it, so the diversification trade is invisible (`action-summary.ts:445-485`).
- **No payback on the project card.** The receipt now shows `paybackYears` (`diversified-enterprises.ts:834`, `settlement-preview.ts:37-50`), but the site card has no payback, cumulative revenue or remaining term (`water-desk.tsx:1297-1369`).
- **No payment rhythm.** The annual settlement is a tool call, not a guided action or an inbox ticket; the due day (365) exists in the engine (`diversified-enterprises.ts:280`, `:920-932`) but a student cannot see when the next payment lands.
- **No per-project decommission path.** The liability is displayed, but `retire_enterprise` is a specialist form that retires all energy sites and digesters together (`diversified-enterprises.ts:1407-1426`); there is no "Pay decommission and retire this project" card.
- **The revenue story is now wrong in the prompt and unexplained in the UI.** Generation is metered from solar radiation or wind and derated by structure condition, with a 40% contracted floor (`diversified-enterprises.ts:104-105`, `:896-984`). The card's "Annual revenue (engine)" reads as a fixed contract and nothing says weather moves the cheque above the floor.
- **No disabled field reason in the picker.** The engine refuses with `FIELD_HAS_CROP` and points at `terminate_crop` (`diversified-enterprises.ts:695-700`), but the picker lists fields with no crop status (`entity-options.ts:176`).
- **The hub is buried.** Energy lives in the Water desk; the conversion verb sits among the market actions and the empty state points to the Shop (`water-desk.tsx:1290-1294`).
- **The technology select is raw.** No option carries capital, annual payment or payback, even though the engine prices each technology (`diversified-enterprises.ts:82-91`, `:165-204`).
- **No "Build another"/"View project".** The receipt offers only the generic "Do another" (`action-dialog.tsx:1127-1131`).
- **No estimate labels.** `paybackYears` has no "estimate" marker, so the receipt presents an advisory ratio as settled (`settlement-preview.ts:43-49`, `diversified-enterprises.ts:384-391`); annual revenue is a contract basis, not a settled payment.
- **The site card leads with an id.** The title is `site.id` in mono and the field is a raw `fieldId` (`water-desk.tsx:1303-1309`); acres are projected but not shown (`water-plan.ts:1272`).
- **The conversion is NAV-negative at booking and the card does not say so.** Resale is 60% of capital, revenue is one year, capital is 100% and decommission is 10% (`diversified-enterprises.ts:266-268`, `:427-443`), so a solar acre books -$3,300 of NAV; the preview carries `navDeltaCents` as a memo but the site card does not.
- **No decommission reserve state.** The liability has no "not yet due" card, no cash comparison and no end-of-life status on the site.

## Proposed UX

- **Energy hub card** (Water desk or a Diversify section): one project card per site with a technology icon (sun/turbine), field name and acres, kW, annual payment basis, a payback meter with its text ("$48,000 of $120,000 recovered - 6.4 years to go, estimate"), remaining contract years when the core has a term, the decommission reserve with "not yet due", and condition. Empty state: "No energy projects. A spare field can host a small solar array." with a Convert button.
- **Conversion sheet** opened from a field or the hub: field picker with crop and soil (a growing crop row is disabled with "growing crop - harvest first" tied by `aria-describedby`); a technology radio pair whose rows each show capacity at the field's acres, capital, annual payment basis and payback years; a comparison row "Cropping this field earned $X last year"; the decommission estimate; and a review block with cash after and NAV delta.
- **Build receipt:** capital, annual payment basis, decommission liability, payback (labelled estimate), NAV delta and cash after, with "View project" and "Build another".
- **Payment ticket:** when the settlement runs, an inbox entry with the site, year, metered kWh, contracted and export split, gross payment and cash delta, and a "Settle energy contracts" verb when the player must trigger it.
- **Decommission reserve card** on the project detail: liability, "not yet due", cash position, and at end of life "Pay decommission and retire this project".
- **Weather note:** a small card with a sun or wind glyph and the honest sentence "Payment is metered from sun or wind and site condition, with a contracted floor - a weak year still pays the floor." The old "flat annual amount" wording must not be used because it is no longer true.
- **Primary flow:** field or hub -> conversion sheet -> compare -> confirm -> receipt -> project card -> annual ticket -> decommission at end of life. Export stays a separate one-line meter with "Settle export".
- **Warnings:** "The decommission liability exceeds the remaining contract payments" (needs a term) and "This field is your best corn ground".

## Data and server needs

- Extend the energy-site projection (`water-plan.ts:1268-1337`) with `yearsRemaining` (once a term exists), `cumulativeRevenueCents`, `paybackPct`, `capitalRecoveredCents`, `nextPaymentDay` and `status`; the engine site already carries capital, revenue basis, last settled kWh and liability (`diversified-enterprises.ts:217-235`).
- Add an `action-summary` case for `convert_field_to_energy` using `energyConversionQuote`, `energyPaybackYears`, `decommissionLiabilityCents`, `navDeltaCents` and the field's last-year crop revenue (`action-summary.ts:445-485`).
- Give the technology options per-technology metadata (capacity per acre, capital per acre, annual payment per acre, payback years) so the radio rows are priced, not raw enum text.
- Add `settle_energy_contracts` and a per-project retire action to the guided catalog (with bounded confirmation), or make the annual settlement automatic and emit an inbox entry.
- Field options should carry crop stand and a disabled reason (`entity-options.ts:176`).
- Label `paybackYears` as an estimate in the receipt and keep the metered/floor explanation beside the annual revenue basis.
- Split the digester annual revenue out of the export card; it is not export (`water-desk.tsx:1397-1402`).

## Accessibility

- Keyboard: field picker -> technology rows -> review -> confirm -> receipt -> project card -> decommission action; Escape closes the conversion dialog and returns focus to the Diversify card.
- Payback is text plus a meter, never a bare bar; the weather note is labelled planning information, not a revenue driver.
- Money is tabular with `$`, capacity shows kW and acres; the decommission liability is always a labelled money line.
- The site card is titled by technology and field name, not the raw site id.
- Reduced motion removes the turbine spin and the meter sweep; the final numbers appear together.
- At 360 px the comparison row and contract terms stack in one column with no horizontal overflow; the timeline scrolls vertically only.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, understands a field can grow a crop or hold an asset, and knows net worth includes assets and liabilities.
- **Likely misconception:** the cheque is a fixed contract, or that weather does not matter. Revenue is metered from sun or wind and derated by condition, with a floor at 40% of the contract share, so the card must explain both the weather link and the floor.
- **First success:** convert a spare field into a tiny solar array, see the payback meter start, and receive the first annual payment.
- **Teaching order:** compare crop income with energy income -> read the contract basis and floor -> convert -> track payback -> meet the decommission reserve.
- **Safe practice:** the first array is small, guided and placed on a low-value field, with the payback and NAV delta shown before confirmation.

## Usability risks

- **Converting the best crop ground for a thin contract** - prevention: the conversion sheet shows last year's crop income beside the energy payment and the NAV delta; recovery: cancel keeps the field unchanged.
- **Forgetting the decommission liability** - prevention: it is on the conversion review and the project card from day one; recovery: the end-of-life card sets it against cash.
- **Expecting a flat contract** - prevention: the card says metered with a floor and shows last settled kWh; recovery: the payment ticket reconciles the actual amount to the basis.
- **Thinking payback is profit** - prevention: the meter is labelled capital recovery, not net income; recovery: the project detail shows cumulative revenue against capital.
- **A disabled field with no visible reason** - prevention: "growing crop - harvest first" under the row, tied by `aria-describedby`; recovery: the row links to the harvest action.
- **Trust risk - an estimate dressed as settled** - prevention: payback and annual payment basis are marked estimates until the first payment posts; recovery: the payment ticket reconciles the actual amount.
- **Trust risk - the annual revenue basis read as cash this year** - prevention: label it "contract basis" and show metered vs floor; recovery: the settlement ticket shows metered kWh and the paid amount.

## Emotional experience and pacing

- **Before:** sensible optimism about turning a spare corner into steady income.
- **During:** calm satisfaction as the payback meter fills year by year.
- **After:** security from the contract floor, then a sober moment at the decommission reserve.
- **Peak and ending:** the first annual payment is the peak; the end-of-life decommission decision is the ending. Remove any feeling that the array is free money.

## Juice and feedback moments

- **Build confirm** (level 2): the array assembles on the field tile while the payback meter zeroes in; reduced motion: instant tile with the payback number; sound: soft electrical hum, opt-in.
- **Annual payment** (level 2): the inbox ticket opens and cash counts up by the contract amount; reduced motion: final amount with the period highlighted; sound: none.
- **Payback milestone** (level 3): the meter crosses 100% once with a "capital recovered" badge; reduced motion: badge appears without the sweep; sound: single chime, opt-in.
- **Decommission due** (level 2): the reserve card turns amber and shows the amount against cash; reduced motion: static card; sound: none.

## Open questions

- Should the game allow converting prime ground at all, or warn harder when soil is best-in-class?
- Is metered revenue with a floor interesting after two payments, or does it need the payback meter to sustain interest?
- How should the decommission liability appear in net worth so students grasp it without alarm?
- Should the weather link be taught before the first conversion or discovered at the first settlement?

## Acceptance criteria

- [ ] A student can compare crop income and energy income before converting a field.
- [ ] Conversion shows capital, annual payment basis, payback and decommission liability before confirmation.
- [ ] Annual payments land in cash on the stated dates, with a visible ticket.
- [ ] The decommission liability is visible in net worth and can be settled per project at end of life.
- [ ] The UI does not imply a flat payment when revenue is metered; it explains the weather link and the floor.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A failed build leaves the farm unchanged and says why.
- [ ] No field id, contract id, tool name or JSON appears as the player-facing label.
- [ ] Capital, annual payment, payback and decommission are dollar/kW-labelled and marked as estimates until settled.
- [ ] The conversion review shows cash after, NAV delta and the lost crop income beside the energy income.
- [ ] The build ends in an in-dialog receipt that reconciles capital, contract basis and liability, with "View project".
- [ ] The conversion flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Energy capital costs, annual revenue basis and decommission amounts are engine/catalog values (`diversified-enterprises.ts:82-105`, `:165-204`); the UI displays them.
- Contract terms and a per-project end-of-life event do not exist in the core; `retire_enterprise` only divests whole enterprises (`diversified-enterprises.ts:1407-1502`).
- Weather-linked generation is already engine work (`diversified-enterprises.ts:896-984`); the UX must explain it rather than assume a flat contract.
- Field conversion and energy-asset state come from the diversification engine.
- NAV treatment of energy assets and liabilities comes from scoring.
