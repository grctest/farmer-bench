# Manure digester, power and nutrient chain - gameplay UX prompt

> Adapted from `prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"My cows make milk, and their manure makes gas, electricity and fertilizer." The player builds a digester, watches a flat annual biogas payment land, receives a digestate lot, spreads it on a field as real nutrients, and sells metered power to the grid - until the lender's lien on the energy site freezes that sale and the game makes the release path obvious.

## Goals

- Let the player understand the four links as one chain: herd feedstock → digester → biogas cash + digestate lot → nutrients → power export.
- Gate building honestly: the herd must meet the minimum head count, only one digester exists, and capital is posted once.
- Pay biogas once per year from a flat published amount and mint exactly one digestate lot sized from the herd.
- Treat digestate as real inventory with a value counted once in NAV, and never let it be relabelled as saleable grain.
- Make the nutrient hand-off trustworthy: spreading digestate is the same soil-nutrient action as any amendment, with no second credit and no typed-in nutrient value.
- Teach the lien: power export is blocked while the energy site is pledged, and the block names the release action.

## Where it appears

- **Guided Farm:** a Digester card in Holdings → Energy (locked with the herd requirement until reachable); a feedstock gauge; the annual settlement calendar; a Digestate lot card in Inventory; a "Spread digestate" action on eligible fields; a Power export card with a lien badge.
- **Manual:** More Tools → Energy/Manure; digester build and status; digestate inventory; field nutrient application; metered export tool; lender collateral tab for the energy site.
- **AI cockpit:** the trace shows the model checking the herd gate, building once, settling once, spreading the lot, and hitting the lien block before release.

## Core loop

1. **Notice** - the Digester card shows "Herd: 120 head. Minimum: X. You can build" (or not), plus the capital cost and the annual biogas estimate.
2. **Build** - confirm the capital; the digester appears with a condition/status line and a settlement countdown.
3. **Settle** - at the annual settlement the biogas payment posts, and a digestate lot appears in inventory with quantity and value.
4. **Spread** - open the lot, choose a field, preview N/P/K applied and the handling cost, then confirm. The field nutrient panel updates.
5. **Export power** - the meter shows this period's export at the state tariff. If the energy site is pledged, the card is blocked with "Release lien to export" and a link to the lender.
6. **Repeat** - next year the same sequence runs without double counting cash, the lot or the nutrient credit.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build digester | Holdings → Energy → Digester | Confirmation | One digester; capital posted once; herd gate enforced |
| View feedstock | Digester card | None | Head count vs minimum, feedstock status |
| View settlement | Settlement calendar | None | Last payment, next date, amount |
| Spread digestate | Inventory lot → "Apply" | Field, quantity | Nutrients applied; handling cost posted; lot reduced |
| Export power | Power card → "Settle" | None | Metered kWh × state tariff posted once |
| Release lien | Power card → blocked state | Collateral record | Opens the lender release flow |
| View NAV | Holdings → NAV breakdown | None | Digester, digestate and power assets counted once |

## Screens and panels

- **Digester card:** herd gauge ("120 / X head"), capital cost, condition, annual biogas amount, last and next settlement, and a "one per farm" note.
- **Settlement receipt:** year, flat biogas amount, digestate lot created (id, kg, value estimate), ledger line.
- **Digestate lot card:** quantity in kg, nutrient analysis (N/P/K), book value, "not a grain lot - cannot be sold as grain", and an "Apply to field" button.
- **Application dialog:** field picker with current soil nutrient levels, quantity selector, N/P/K preview, handling cost, and a confirmation.
- **Power export card:** meter reading, kWh, tariff, amount due, lien badge (clear / pledged), and the release path when pledged.
- **NAV breakdown:** digester asset, digestate inventory, power receivable - each with a value and a "counted once" note.

## Feedback and consequences

- **Before build:** herd requirement, capital, upkeep/power implications, annual estimate, and "only one digester per farm".
- **Before spreading:** N/P/K applied, handling cost per kg, and the field's before/after nutrient estimate.
- **Before export:** kWh × tariff = amount, and the lien status.
- **After each step:** a journal line and a receipt; the chain view ticks off completed links.
- **Warnings:** herd below minimum, digester already built, settlement already paid this year, no digestate lot, lot empty, energy site pledged, no meter/tariff, capital or cash short.
- **Lien block copy:** "Power export is blocked because the energy site is pledged as collateral. Release the lien at the lender desk to sell this power." - always with the enabling action.

## Progression and unlocks

- Unlocks when the herd approaches the minimum head count; the card is visible earlier as a goal ("Build a herd of X to unlock the digester").
- First task: build once and see the first annual settlement.
- Later layers: spreading digestate across fields, deciding when to export power, managing the lien, and reading NAV.
- Teaching beat: manure is not waste - it is three products with one source.

## Failure and recovery

- **Herd too small:** the gauge shows the gap and the next animal milestone.
- **Already built:** "Your farm already has a digester." with a link to it; no second capital charge.
- **Already settled:** "This year's biogas payment has already posted on day X." with the receipt.
- **Relabel attempt:** "Digestate is not a saleable grain lot. Apply it to a field or store it." - the action is refused, not silently redirected.
- **No field selected / field not eligible:** show eligible fields.
- **Lien block:** the card explains the pledge, the amount, and the release action; the export is not attempted.
- **Power meter unavailable:** "No metered export is available for this site." with the enabling tool.
- Every failure leaves cash, lots and nutrients untouched.

## Workers and automation

- Spreading digestate is a field work order: crew and machine capacity appear in the crew panel and plan queue.
- Digester upkeep and power export settlement can be automated with the relevant controller if the player owns one; the card shows which automation is active.
- In the AI cockpit, the model's build/settle/spread/export calls are shown with results; a blocked export shows the lien reason.

## Accessibility and comfort

- Herd gauge and nutrient levels pair numbers with text ("120 of X head, 15 short").
- Units are explicit: head, kg, N/P/K kg, kWh, dollars.
- The chain view is a text checklist, not only icons.
- Lien status is text plus icon plus colour.
- Dialogs trap focus and return it; receipts are announced.
- Reduced motion stops the digester animation; the status text remains.

## Acceptance criteria

- [ ] A student can build a digester, see the annual payment and spread digestate without reading JSON or a tool name.
- [ ] The herd minimum is shown before the build and the gap is actionable.
- [ ] Only one digester can exist and capital is charged once.
- [ ] The biogas payment posts once per year and a second settlement is refused.
- [ ] Digestate appears as inventory, reaches NAV once, and cannot be relabelled as grain.
- [ ] Spreading digestate applies N/P/K through the normal nutrient system with no double credit.
- [ ] Power export is blocked while pledged and the release path is one click away.
- [ ] The whole chain repeats in a second year without double counting.

## Core dependencies (out of scope)

- Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned. The UI presents them faithfully.
- Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system.
- The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state.
