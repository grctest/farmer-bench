# Solar-radiation generation farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/42-solar-radiation-generation-farmer.md`. Focus: the Guided Farm experience of turning daily solar radiation into settled electricity revenue.

## Player fantasy

You are the grower who runs a field of panels beside the crops. Every clear day is money flowing into the meter, every cloudy stretch is a leaner cheque, and the contract you signed decides how much of that variability you actually capture. You want to watch the sun's record, see the electrons settle into a real invoice, and know whether the capital ever pays back - like an energy engineer with a farm.

## Goals

- **See the resource:** daily solar radiation in `MJ/m²` with a forecast band, panel capacity in kW, and the contract terms on one card.
- **Trust the calibration:** the sun's record is anchored to a real climate, and the card may say so as provenance - never a magic constant.
- **Follow conversion:** sunlight times capacity times a conversion factor becomes energy, and the player can see that a cloudy day makes fewer kWh than a sunny one.
- **Settle honestly:** energy delivered settles against the contract, with a ticket that shows kWh, the rate and the payment.
- **Understand payback:** capital cost against settled revenue, with the payback estimate labeled as an estimate that uses actual settled output.
- **Hold the estimate/settled line:** a forecast day's production is an estimate; a settled invoice is final.

## Where it appears

- **Guided Farm:** the Enterprise desk "Solar" card, the daily production strip, the contract card and the settlement ticket.
- **Manual:** the field-status and enterprise-status forms with energy fields - brief.
- **AI cockpit:** the enterprise view showing the solar read, the conversion result and the settlement call with its deltas - brief.

## Core loop

1. **Notice** the solar card: radiation today with its band, capacity, contract status.
2. **Choose** to expand capacity, renegotiate a contract, or simply run the day.
3. **Confirm** capital spending with its cost, expected production labeled as an estimate, and payback estimate.
4. **See** the day settle: kWh produced, kWh delivered, payment posted.
5. **Review** the season's realized output against the payback estimate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the solar card | Enterprise desk | - | Radiation with band, capacity, contract terms |
| Convert a field | Enterprise desk > Build | Field, acres, panel spec | Adds capacity at a cost; state changes |
| Sign a contract | Contract card | Term, rate, volume | Binds the production; terms shown |
| Settle | Contract card > Settle | Period | Invoice with kWh, rate and payment |
| Read payback | Solar card > Payback | - | Capital versus settled revenue, labeled as an estimate |
| Review the season | Season recap | - | Realized production and revenue by month |

- Field is a picker showing acres and current use; acres are a bounded number (field size as max) with the unit chip, and panel spec is a select whose kW per unit is shown before it is chosen.
- Build shows capital cost, capacity after, and the production estimate with its band in one summary before Confirm - a spending action is never a blind button.
- The contract form bounds term, rate and volume (volume against expected output), each with its unit, and marks the rate as fixed or spot before signing.

## Screens and panels

- **Solar card:** radiation today `16.2 MJ/m² (est. 13-19)`, the 7-day band, capacity `120 kW`, today's production as an estimate, and the contract's rate and volume.
- **Production strip:** a month bar chart of daily kWh with sunny and cloudy days visibly different, and a dotted line for the contract volume.
- **Contract card:** rate, remaining volume, expiry, and the penalty or spot exposure if production misses.
- **Settlement ticket:** period, kWh delivered, rate, gross, fees, net, and a note when the rate is a fixed contract versus spot.
- **Payback panel:** capital to date, settled revenue to date, and "payback in about N seasons" labeled an estimate with its assumptions.
- **Empty state:** "No panels yet. Convert a field to start generating."

## Feedback and consequences

- **Before commitment:** capital cost, the production estimate with its band, and the payback estimate with the radiation record it assumes.
- **After commitment:** capacity changes, the first production estimate for tomorrow, and a journal line.
- **Settlement:** the ticket posts to the ledger and the contract volume decreases.
- **Warnings:** contract volume shortfall, a low-radiation stretch against a fixed volume, panel capacity offline.
- **Never hide:** that a day's production is an estimate until settled, that spot rates vary, that payback is not a promise, and that a mid-season settlement covers only the period stated on its ticket.
- **The deal is visible before commitment:** the settlement dialog repeats the period, kWh delivered, rate and expected payment before Settle, and the Build dialog repeats capital cost and payback estimate before Confirm.
- **In-dialog receipt:** the settlement ticket is a stage inside the contract card - period, kWh, rate, gross, fees, net - with a Done that returns to the card, not a toast that leaves the numbers behind.

## Progression and unlocks

- **New player:** one small panel field and a spot sale, with the sun record front and center.
- **Early:** the first contract and the settlement ticket.
- **Mid game:** capacity expansion, the production strip against the contract line, payback.
- **Later:** multiple contracts, spot versus fixed comparison in the recap.
- **Deliberately withheld:** conversion-factor detail until the player asks "why 120 kW on a 16 MJ day makes this many kWh?" - then the factor is shown with a one-line explainer.

## Failure and recovery

- "No contract covers this period: energy sold at the spot rate." -> the ticket shows the spot rate and the difference from the fixed rate.
- "Contract shortfall: 400 kWh under volume. A penalty applies." -> the penalty is itemized with the option to buy out or deliver later.
- "Solar radiation record unavailable for today." -> an honest unavailable state, with production shown as unavailable rather than zero.
- "Payback cannot be estimated: not enough settled output yet." -> the honest unavailable state with what will unblock it.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Panel maintenance and meter reads are small work items with a crew and a window.
- Automation may settle a contract on your rule, but the ticket is always posted and readable.
- If a panel array is down for maintenance, the card says so and shows the capacity lost.

## Accessibility and comfort

- Keyboard path: Enterprise desk -> solar card -> contract card -> settle dialog -> ticket.
- Units are always shown: `kW`, `kWh`, `MJ/m²`, currency; numbers use tabular figures.
- Estimates and settled values use a distinct style and a text label, not color alone.
- Reduced motion: the production strip draws statically; the ticket count-up snaps.
- Plain copy for "radiation", "kWh" and "payback", each explained on first use.
- The settlement dialog keeps focus inside, Escape returns to the contract card before Settle, and focus returns to the card after the ticket closes.
- At 360 px the production strip becomes a simple table with the contract line as a row, no horizontal overflow, and `MJ/m²` renders with its superscript while its accessible name says "megajoules per square metre"; estimates and settled values differ by label and pattern, not colour alone.

## Player mental model and learnability

- **Prerequisites:** the student knows sunlight is energy and that some days are sunnier than others.
- **Likely misconception:** that a contract fixes your revenue regardless of the sun, or that panel capacity means guaranteed output. The production strip against the contract line corrects the first; the estimate/settled distinction corrects the second.
- **First success:** seeing a sunny day post more kWh than a cloudy one on the strip and the ticket.
- **Teaching order:** radiation -> capacity -> conversion -> contract -> settlement -> payback.
- **Safe practice:** practice mode with a fixed sunny and a fixed cloudy day compared side by side.

## Usability risks

- **Production is read as settled before the invoice** - prevention: estimates labeled every day, settled values only on the ticket; recovery: the ticket history.
- **Payback is taken as a promise** - prevention: "estimate" with the radiation record it assumes; recovery: the realized record on the recap.
- **A mid-season settlement is read as a full year** - prevention: the ticket states its period in the header; recovery: the season total in the recap.
- **A cloudy stretch is blamed on capacity loss** - prevention: the card separates radiation from capacity and availability; recovery: the maintenance log.
- **An unavailable radiation reading is drawn as a zero-production day** - prevention: the strip shows a gap labelled "no record", and the day's estimate is "unavailable", not 0 kWh; recovery: the record returns and the day is filled when published.
- **Settle is pressed on the wrong period** - prevention: the period is in the dialog title and the deal block, and Settle is disabled until the period is confirmed; recovery: the ticket states its period and the recap totals by month.

## Emotional experience and pacing

- **Before:** curiosity about whether the panels are worth it.
- **During:** a pleasant rhythm of sunny and cloudy days, with a small sting when the contract line is missed.
- **After:** clarity - the invoice is real and the payback is honest, even if slow.
- **Peak and ending:** the peak is the first big sunny settlement; the ending is the recap's realized payback. Remove the feeling of a slot machine: no celebration on a spot rate swing.

## Juice and feedback moments

- **Daily production posts** (level 2): the kWh number settles on the strip and the contract line nudges; reduced motion: final value only; sound: none.
- **Invoice settles** (level 2): the ticket lines appear in order and the net counts to its value, skippable; reduced motion: final net; sound: one soft meter click, opt-in.
- **Payback milestone** (level 3): one quiet marker on the payback bar when settled revenue passes a threshold; reduced motion: static marker; sound: none.

## Open questions

- Does a student understand `MJ/m²` better than a relative "sun index", or worse?
- Should the contract be negotiable at all in year one, or is spot selling enough?
- How is a mid-season settlement best framed so it does not read as an annual result?
- Is payback the right framing for a student, or is "money back after N seasons" clearer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The solar card shows daily radiation with a forecast band, capacity and contract terms.
- [ ] A cloudy day visibly produces less energy than a sunny day, and a conversion changes real state.
- [ ] Settlement posts an invoice ticket with kWh, rate and payment, and states its period.
- [ ] Payback is labeled an estimate with its assumptions, or unavailable when settled output is insufficient.
- [ ] An unavailable radiation record shows an honest unavailable state, never zero production.
- [ ] No raw tool name, JSON or contract id appears on a player surface; Build and Settle each show the deal - cost or payment, estimates labelled - before commitment and Settle ends in a ticket.
- [ ] Every number is bounded and unit-labelled (`kW`, `kWh`, `MJ/m²`, currency), acres default sensibly, and estimates are visually and textually distinct from settled values.
- [ ] The settlement dialog is keyboard complete with Escape and focus return, and the ticket is a live region.
- [ ] The solar card and production strip have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a cloudy day produces less than a sunny day, and a settlement decreases the contract volume and posts the net to the ledger.

## Core dependencies (out of scope)

- Solar radiation generation and its calibration anchor are engine authority; the UI displays the record and its band.
- Field-to-energy conversion, contract settlement and payback math are engine authority; the UI displays results and never recomputes them.
- Panel capacity, maintenance state and contract terms are engine data; the UI cannot invent a kWh or a rate.
- The spot market and contract pricing are engine and market systems; the UI shows what settled.
