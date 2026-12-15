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
| Set spread quantity | Inventory lot → "Apply" | Quantity in kg, bounded to the lot's remaining kg, defaulted to the lot's full weight, with a unit chip and the per-field suggested rate | N/P/K preview and handling cost update before confirm |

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
- **Deal visible before commitment:** the build confirmation shows capital and cash after; the spread dialog shows N/P/K applied, handling cost and cash after; the export card shows kWh × tariff and the lien state before either button is enabled.
- **In-dialog receipt:** the annual settlement, the spread and the export each keep their receipt in the dialog that started them - biogas amount, digestate kg and value, N/P/K and handling cost, or kWh, tariff and dollars - with the journal line and a "Do another" path instead of a toast after the dialog closes.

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
- **Keyboard and width:** Tab reaches the field picker, the quantity stepper and the confirm button in order; Escape closes the spread dialog with a discard guard and focus returns to the lot card; at 360 px the N/P/K table and the chain checklist wrap without horizontal overflow and every control is a 44 px target.
- **Axe and names:** the spread and export dialogs are axe-clean for serious/critical violations, and each button's accessible name matches its visible words ("Spread digestate"), never a tool id.

## Player mental model and learnability

- **Prerequisites:** the student knows the herd produces manure and that a field takes nutrient applications.
- **Likely misconception:** biogas pays monthly or per animal. It is a flat annual settlement, so the digester card must say "annual" and show the next settlement date.
- **First success:** build the digester once after the herd gate passes, then see the first annual settlement post biogas and mint one digestate lot.
- **Teaching order:** herd gate, build once, annual settlement, spread digestate, export power, then the lien.
- **Safe practice:** the digester card stays visible-but-locked until the herd is ready, and the spread dialog previews N/P/K before the player commits.

## Usability risks

- **Expecting a second digester or a second payment** - prevention: the "one per farm" note and the settled-this-year state; recovery: a link to the settlement receipt.
- **Trying to sell digestate as grain** - prevention: the lot card says "not a grain lot - cannot be sold as grain"; recovery: the refusal offers apply-to-field or store.
- **Spreading without seeing the nutrient effect** - prevention: the application preview shows N/P/K applied, handling cost and the field's before/after levels; recovery: cancel, nothing applied.
- **Exporting power while the energy site is pledged** - prevention: the lien badge on the power card; recovery: a one-click "Release lien" path to the lender desk.
- **An unread power meter read as $0 due** - prevention: the export card says "not metered" with the reason instead of a zero amount; recovery: a link to the metering tool while the lien state stays visible.
- **A disabled Export button with no visible reason** - prevention: the disabled state carries the lien or no-tariff sentence inline; recovery: the release or meter action sits one click away.

## Emotional experience and pacing

- **Before:** builder's ambition and curiosity about the chain.
- **During:** satisfaction watching four links tick off in order.
- **After:** pride in a closed loop; tension when the lien appears.
- **Peak and ending:** the first power-export settlement is the peak; the second-year repeat with no double counting is the ending. Remove worry about whether the same dollar was counted twice.

## Juice and feedback moments

- **Chain link completes** (level 2): a link in the chain view ticks with its receipt; reduced motion: instant check; sound: soft mechanical click, opt-in.
- **Annual settlement** (level 3): the biogas amount and the digestate lot appear together; reduced motion: final values; sound: cash plus a low fan hum, opt-in.
- **Spreading digestate** (level 2): the field nutrient bars rise as the lot shrinks; reduced motion: instant values; sound: none.
- **Lien block** (level 1): the power card dims with the release path highlighted; reduced motion: same; sound: none.

## Open questions

- After one settlement, can a student see manure as three products, or does it need a diagram?
- Should digestate have a market alternative, or is apply-only the honest design?
- How visible should the lender lien be before the player hits it?

## Acceptance criteria

- [ ] A student can build a digester, see the annual payment and spread digestate without reading JSON or a tool name.
- [ ] The herd minimum is shown before the build and the gap is actionable.
- [ ] Only one digester can exist and capital is charged once.
- [ ] The biogas payment posts once per year and a second settlement is refused.
- [ ] Digestate appears as inventory, reaches NAV once, and cannot be relabelled as grain.
- [ ] Spreading digestate applies N/P/K through the normal nutrient system with no double credit.
- [ ] Power export is blocked while pledged and the release path is one click away.
- [ ] The whole chain repeats in a second year without double counting.
- [ ] The digester, digestate and power surfaces show no raw tool name, JSON or domain id; the lot is named "Digestate", not its internal id.
- [ ] The spread quantity is bounded by the lot, unit-labelled in kg and defaulted, and the field is chosen from a picker of eligible fields.
- [ ] The build, spread and export dialogs show the deal (capital, N/P/K, handling cost, kWh × tariff, lien) before the confirm button is enabled.
- [ ] Each settlement ends in an in-dialog receipt with its journal line, and a second settlement attempt is refused there.
- [ ] A test names the no-double-count behaviour: digestate reaches NAV once and a second annual settlement adds nothing.

## Core dependencies (out of scope)

- Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned. The UI presents them faithfully.
- Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system.
- The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state.
