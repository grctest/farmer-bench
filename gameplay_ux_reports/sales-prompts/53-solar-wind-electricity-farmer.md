# Solar and wind electricity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/53-solar-wind-electricity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `convert_field_to_energy` builds a solar or wind site with capital, contracted revenue, payback and a booked decommission liability, and the Water desk already lists every site with capital, annual revenue, liability and condition plus an export meter; but there is no crop-versus-energy comparison, no payback meter or remaining term, no guided settlement or decommission action, and no honest weather note.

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
| Energy option with available fields | partial | partial | partial | A catalog verb targeting a field (`action-catalog.ts:1257-1266`); the field picker is the generic list (`entity-options.ts:176`); the hub lives in the Water desk with an empty state pointing at the Shop (`water-desk.tsx:1285-1294`); the trace has no energy domain (`decision-trace.ts:94-100`) |
| Compare crop income with energy income and capital | no | no | no | No summary case (`action-summary.ts:476-488`); the engine quote and site economics exist (`diversified-enterprises.ts:640-800`) |
| Convert with capital, payment, term and liability confirmed | partial | partial | partial | Schema is technology, field, acres and dry_run (`diversification.ts:200-236`); the result returns capital, annual revenue, payback, NAV delta and liability (`diversified-enterprises.ts:770-800`) but the receipt keeps four cents lines (`action-dialog.tsx:905-910`) |
| Project card with payback meter, payments and remaining term | partial | partial | no | The site card shows technology, field, capacity, performance ratio, capital, annual revenue, liability, condition and last settled kWh (`water-desk.tsx:1295-1375`, `water-plan.ts:1287-1334`); no payback, term or payment history |
| Annual payment lands in the inbox and cash | partial | partial | partial | `settle_energy_contracts` exists (`diversification.ts:258-296`) but is only a generic specialist action (`action-catalog.ts:2655-2680`); settlement posts to the ledger at `diversified-enterprises.ts:930-1000` and cash updates (`cash-readout.tsx:9-33`) |
| Decommission planned and settled at end of life | partial | partial | no | Liability is on the site card (`water-desk.tsx:1340-1350`); `retire_enterprise` exists (`diversification.ts:644`) but is only a generic specialist action |
| Weather honesty when the contract is flat | no | no | no | The weather strip shows hazards and work windows only (`weather-strip.tsx:67-160`); no sun/wind or flat-contract note |
| Export meter and power sale | yes | partial | partial | Export card with meter, tariff and credit (`water-desk.tsx:1363-1420`), `sell_power_export` action (`action-catalog.ts:1268-1273`), the `energyExport` slice (`observe-views.ts:1777-1788`) and the settlement engine (`power-system.ts:596-740`) |
| Empty state that teaches the next step | partial | partial | no | "No energy installations reported. Convert a field from the Shop or the specialist energy tools." (`water-desk.tsx:1288-1294`) - it does not name the actual verb or the field |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **No comparison.** The conversion form shows no "cropping this field earned $X" row and no energy payment beside it, so the diversification trade is invisible (`action-summary.ts:476-488`).
- **No payback.** `energyPaybackYears` is returned in the conversion data (`diversified-enterprises.ts:796`) but the receipt drops non-cents keys entirely (`action-dialog.tsx:905-910`), and the site card has no payback or remaining term.
- **No payment rhythm.** The annual settlement is a tool call, not a guided action or an inbox ticket; a student cannot see when the next payment lands.
- **No decommission path.** The liability is displayed but there is no "not yet due" reserve card with an end-of-life action; `retire_enterprise` is only a generic specialist form.
- **No weather honesty.** Nothing says the contract pays a flat annual amount; the weather strip never mentions sun or wind, so the absence is silent rather than explained.
- **No disabled field reason in the picker.** The engine refuses with `FIELD_HAS_CROP` and points at `terminate_crop` (`diversified-enterprises.ts:654-661`), but the picker lists fields with no crop status.
- **The hub is buried.** Energy lives in the Water desk; the conversion verb sits in the generic business dock and the empty state points to the Shop.
- **The technology select is raw.** No option carries capital, annual payment or payback, even though the engine prices each technology (`diversified-enterprises.ts:645-647`).
- **No "Build another"/"View project".** The receipt offers only the generic do-another.
- **No estimate labels.** Engine values are presented as facts, and the payback is an estimate by nature.

## Proposed UX

- **Energy hub card** (Water desk or a Diversify section): one project card per site with a technology icon (sun/turbine), field and acres, kW, annual payment, a payback meter with its text ("$48,000 of $120,000 recovered - 6.4 years to go, estimate"), remaining contract years, the decommission reserve with "not yet due", and condition. Empty state: "No energy projects. A spare field can host a small solar array." with a Convert button.
- **Conversion sheet** opened from a field or the hub: field picker with crop and soil (a growing crop row is disabled with "growing crop - harvest first" tied by `aria-describedby`); a technology radio pair whose rows each show capacity at the field's acres, capital, annual payment and payback years; a comparison row "Cropping this field earned $X last year"; the decommission estimate; and a review block with cash after.
- **Build receipt:** capital, annual payment, contract term, decommission liability, payback (estimate) and NAV delta, with "View project" and "Build another".
- **Payment ticket:** when the settlement runs, an inbox entry with the contract id, period, gross payment and cash delta, and a "Settle energy contracts" verb if the player must trigger it.
- **Decommission reserve card** on the project detail: liability, "not yet due", cash position, and at end of life "Pay decommission and retire".
- **Weather note:** a small card with a sun or wind glyph and the sentence "Weather is shown for planning; this contract pays a flat annual amount." - shown only because the core has no weather-linked energy pricing.
- **Primary flow:** field or hub -> conversion sheet -> compare -> confirm -> receipt -> project card -> annual ticket -> decommission at end of life. Export stays a separate one-line meter with "Settle export".

## Data and server needs

- Extend the energy-site projection (`water-plan.ts:1287-1334`) with `contractTermYears`, `yearsRemaining`, `cumulativeRevenueCents`, `paybackPct`, `capitalRecoveredCents`, `nextPaymentDay` and `status`; the engine site already carries capital, revenue and liability (`diversified-enterprises.ts:687-705`).
- Add an `action-summary` case for `convert_field_to_energy` using `energyConversionQuote`, `energyPaybackYears`, `decommissionLiabilityCents`, `navDeltaCents` and the field's last-year crop revenue (`action-summary.ts:476-488`).
- Give the technology options per-technology metadata (capacity per acre, capital per acre, annual payment per acre, payback years) so the radio rows are priced, not raw enum text.
- Add `settle_energy_contracts` and `retire_enterprise` to the guided catalog (with bounded confirmation), or make the annual settlement automatic and emit an inbox entry.
- Field options should carry crop stand and a disabled reason (`entity-options.ts:176`).
- Raise receipt money-line priority so capital, annual payment and liability survive (`action-dialog.tsx:905-910`).

## Accessibility

- Keyboard: field picker -> technology rows -> review -> confirm -> receipt -> project card -> decommission action; Escape closes the conversion dialog and returns focus to the Diversify card.
- Payback is text plus a meter, never a bare bar; the weather note is labeled planning information, not a revenue driver.
- Money is tabular with `$`, capacity shows kW and acres; the decommission liability is always a labelled money line.
- Reduced motion removes the turbine spin and the meter sweep; the final numbers appear together.
- At 360 px the comparison row and contract terms stack in one column with no horizontal overflow; the timeline scrolls vertically only.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, understands a field can grow a crop or hold an asset, and knows net worth includes assets and liabilities.
- **Likely misconception:** the weather drives the cheque. Unless weather-linked pricing exists, the contract pays a flat annual amount, and the weather card must say so.
- **First success:** convert a spare field into a tiny solar array, see the payback meter start, and receive the first annual payment.
- **Teaching order:** compare crop income with energy income -> read the contract terms -> convert -> track payback -> meet the decommission reserve.
- **Safe practice:** the first array is small, guided and placed on a low-value field, with the payback shown before confirmation.

## Usability risks

- **Converting the best crop ground for a thin contract** - prevention: the conversion sheet shows last year's crop income beside the energy payment; recovery: cancel keeps the field unchanged.
- **Forgetting the decommission liability** - prevention: it is on the conversion review and the project card from day one; recovery: the end-of-life card sets it against cash.
- **Expecting weather to move revenue** - prevention: the weather note is labelled planning-only; recovery: the contract card restates the flat payment.
- **Thinking payback is profit** - prevention: the meter is labelled capital recovery, not net income; recovery: the project detail shows cumulative revenue against capital.
- **A disabled field with no visible reason** - prevention: "growing crop - harvest first" under the row, tied by `aria-describedby`; recovery: the row links to the harvest action.
- **Trust risk - an estimate dressed as settled** - prevention: payback and annual payment are marked estimates until the first payment posts; recovery: the payment ticket reconciles the actual amount.

## Emotional experience and pacing

- **Before:** sensible optimism about turning a spare corner into steady income.
- **During:** calm satisfaction as the payback meter fills year by year.
- **After:** security from the contract, then a sober moment at the decommission reserve.
- **Peak and ending:** the first annual payment is the peak; the end-of-life decommission decision is the ending. Remove any feeling that the array is free money.

## Juice and feedback moments

- **Build confirm** (level 2): the array assembles on the field tile while the payback meter zeroes in; reduced motion: instant tile with the payback number; sound: soft electrical hum, opt-in.
- **Annual payment** (level 2): the inbox ticket opens and cash counts up by the contract amount; reduced motion: final amount with the period highlighted; sound: none.
- **Payback milestone** (level 3): the meter crosses 100% once with a "capital recovered" badge; reduced motion: badge appears without the sweep; sound: single chime, opt-in.
- **Decommission due** (level 2): the reserve card turns amber and shows the amount against cash; reduced motion: static card; sound: none.

## Open questions

- Should the game allow converting prime ground at all, or warn harder when soil is best-in-class?
- Is a flat contract boring after two payments, or is the payback meter enough to sustain interest?
- How should the decommission liability appear in net worth so students grasp it without alarm?

## Acceptance criteria

- [ ] A student can compare crop income and energy income before converting a field.
- [ ] Conversion shows capital, annual payment, payback and decommission liability before confirmation.
- [ ] Annual payments land in cash on the stated dates, with a visible ticket.
- [ ] The decommission liability is visible in net worth and is settled at end of life.
- [ ] The UI does not imply weather changes revenue when the contract is flat.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A failed build leaves the farm unchanged and says why.
- [ ] No field id, contract id, tool name or JSON appears as the player-facing label.
- [ ] Capital, annual payment, payback and decommission are dollar/kW-labelled and marked as estimates until settled.
- [ ] The conversion review shows cash after and the lost crop income beside the energy income.
- [ ] The build ends in an in-dialog receipt that reconciles capital, contract and liability, with "View project".
- [ ] The conversion flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Energy capital costs, annual revenue, contract terms and decommission amounts are engine/catalog values (`diversified-enterprises.ts:640-800`); the UI displays them.
- Weather-linked generation would require engine work connecting daily radiation and wind to settlement; the UX only shows weather honestly.
- Field conversion and energy-asset state come from the diversification engine.
- NAV treatment of energy assets and liabilities comes from scoring.
