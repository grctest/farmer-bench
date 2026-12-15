# Diversified / ancillary-income farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md`. Focus: the Guided Farm experience of earning from agritourism, field-to-energy, biogas and custom work rather than from maximum crop or livestock output.

## Player fantasy

You are the farm's entrepreneur. The fields pay one way, but the barn, the view, the digester and the power line pay another. You want to feel a portfolio of small revenue streams balancing against their costs and liabilities - a good weekend of visitors, a contract that settles once a year, gas from the herd, a neighbour's custom job - and you want to know at a glance which stream is carrying the farm.

## Goals

- **Survey the portfolio**: published offerings, current sites and digesters, insurance prerequisites, capital needs and decommissioning liabilities before investing.
- **Host visitors honestly**: seasonal agritourism with headcount, coverage, labour and a weather-scaled gross that is clearly an estimate until settled.
- **Turn a field into energy**: convert eligible land, settle the annual contract, and see the decommissioning liability as well as the revenue.
- **Digest the herd**: build a digester only when herd size allows, settle its revenue once, and return digestate nutrients to the soil.
- **Sell your hours**: post a custom offer and record ancillary income within phase and season caps, with owner availability respected.
- **Reconcile the exit**: retire an enterprise and see structures, disposal proceeds, remaining liabilities and both NAV bases.
- **Repeat the cycle**: a second offering and settlement without a duplicate annual payment.

## Where it appears

- **Guided Farm:** an Enterprise portfolio board on the farmstead map with Agritourism, Energy, Digester and Custom-work cards, a portfolio NAV strip, an offering calendar, a cap meter and a retirement checklist; suggestion cards for open windows; journal and inbox lines for every posting.
- **Manual:** the diversification and finance tool groups - offer agritourism, convert a field, settle energy, build a digester, apply digestate, post an offer, record ancillary income, retire an enterprise - with entity pickers instead of free-text ids; brief here.
- **AI cockpit:** a portfolio view listing each call, its cap or coverage check, the settlement it produced and every rejected call with its code; brief here.

## Core loop

1. **Notice** a window: a seasonal offering date, an energy settlement date, a digester ready, a custom offer posted.
2. **Choose** an enterprise action, with the liability and the cap visible.
3. **Confirm** the preview: capital, coverage, expected revenue (an estimate), the liability, and the cap remaining.
4. **See** the posting: cash, structure, NAV, journal line and an updated card.
5. **Plan** the next stream: insure, settle, apply digestate, or retire something that no longer pays.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Survey the portfolio | Portfolio board | - | Status, insurance, obligations, NAV and power for each stream |
| Offer agritourism | Agritourism card | Season, days, offering | Posts labor and gross; requires an active non-crop policy above 20 heads |
| Convert a field to energy | Energy card | Field, structure | Stops crop development on the field and creates an energy site |
| Settle an energy contract | Energy card | Contract | Posts the annual revenue once |
| Build a digester | Digester card | Site, capacity | Requires herd size; creates the structure and its NAV entry |
| Settle biogas revenue | Digester card | Year | Posts revenue once per year |
| Apply digestate | Digester card or field | Field, amount | Returns nutrients within setbacks and capacity |
| Post a custom offer | Custom-work card | Rate, units, window | Publishes an offer that matches the engine's rates |
| Record ancillary income | Custom-work card | Job, units | Posts cash within caps and the dominance guard |
| Retire an enterprise | Retirement checklist | Enterprise | Removes the asset and settles proceeds, payables and NAV |

- Enterprise, field, site and contract fields are pickers showing what the farm already has with the context beside the name ("Hill field - 18 ac - no structure", "Digester A - 120 kWh"), never typed ids; agritourism days and headcount are bounded whole numbers (headcount defaulting to the site's capacity), custom-work units are bounded by the offer, and every dollar amount carries a $ unit with tabular figures. The settlement year is a picker of years the enterprise has existed, not a typed number.

## Screens and panels

- **Portfolio board:** four cards, each with status, revenue estimate versus settled, a liability chip, the next date and a one-line "what this needs".
- **Offering calendar:** agritourism weekends and energy settlement dates on a month strip, with coverage and policy status per day.
- **Insurance card:** the non-crop policy, its coverage, its expiry and the headcount threshold it gates.
- **Digester card:** herd gate ("needs 80 head, you have 64"), capacity, last settlement, digestate available and nutrient return.
- **Cap meter:** ancillary income earned against the phase or season cap, with the remaining amount as text.
- **Retirement checklist:** structures to remove, disposal proceeds, decommissioning payable, contracts, inventory and the NAV effect.
- **Portfolio NAV strip:** cash, receivables, structure values, liabilities and the two NAV bases, each bucket labelled.
- **Empty state:** "No ancillary enterprises yet. Agritourism needs insurance; energy needs an eligible field; the digester needs livestock."

## Feedback and consequences

- **Before commitment:** capital, coverage, expected revenue (an estimate), the liability created, the cap remaining, and the date the next settlement can post.
- **After commitment:** cash and structure postings, the NAV delta and a journal line naming the stream.
- **Warnings:** no active non-crop policy above 20 heads, cap exhausted, annual settlement already posted, decommissioning liability still payable, power export rate is metered not requested.
- **Never hide:** the liability a retirement leaves behind, that agritourism revenue is standing- and weather-scaled, or which of two power-export tools is canonical.
- **Always separate:** estimated seasonal gross from the settled posting.
- **In-dialog receipt:** each enterprise dialog ends on a receipt stage - the posting, the cash and NAV lines, the liability created or remaining, and the cap after - with "Do another" or "Survey the portfolio", instead of closing to a toast.
- **Deal visible before commitment:** the offering preview shows labour hours, wage cost, coverage status, the weather-scaled gross labelled estimate, the liability and the cap remaining in one block; the retirement preview shows proceeds, remaining payables and the NAV effect before Confirm.

## Progression and unlocks

- **New player:** one agritourism weekend with insurance, then the receipt.
- **First capital:** a field converted to energy and its annual settlement.
- **Mid game:** a digester gated on herd size, digestate application, custom work within caps.
- **Late game:** a portfolio where two streams contend for owner hours, and a retirement decision.
- **Complexity grows by stream, not by currency:** every card speaks in dollars, dates and a liability.

## Failure and recovery

- "Agritourism above 20 visitors needs an active non-crop policy." -> insurance card.
- "This energy contract has already settled this year." -> the receipt is in the journal.
- "The digester needs at least 80 head of livestock; this farm has 64." -> herd card.
- "Ancillary income has reached the phase cap. The rest of this job waits for the next phase." -> cap meter.
- "Retiring the energy site leaves $X of decommissioning payable." -> retirement checklist.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Agritourism needs seasonal staff: the offering preview shows labour hours, the wage posting and the crew shortage.
- Custom work consumes owner hours: the card shows availability before accepting, and the dominance guard explains when farm work must come first.
- Energy and digester operations are standing assets with condition and service work orders; a failed asset shows what revenue it stops.
- Night settlement posts energy, biogas and obligations; the card says which postings are Night-driven.

## Accessibility and comfort

- The calendar has a keyboard grid and a text list of the same events.
- No color-only status: capped, covered, settled and retired each carry a word.
- Units everywhere: dollars, kWh, head, kg of digestate, with tabular figures.
- NAV buckets are a table with a text total, not only a stacked bar.
- Reduced motion removes the settlement count-up; the final value appears.
- 8th-grade copy; "ancillary", "decommissioning", "digestate" and "standing" are explained on first use.
- Keyboard path: Portfolio board -> card -> dialog -> preview -> Confirm, with the offering calendar navigable as a keyboard grid and as a text list, Escape closing and focus returning to the card.
- At 360 px the four portfolio cards stack in one column and the NAV buckets render as a table with a text total rather than a stacked bar, with no horizontal overflow; card actions are 44 px targets, and the board is axe-clean (no serious/critical violations) with the cap meter's accessible name stating the remaining amount in words.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm can earn from more than crops, and that an asset can carry a liability.
- **Likely misconception:** that ancillary income is free money. The insurance gate, the cap meter and the decommissioning line correct that: every stream has a prerequisite and a tail.
- **First success:** hosting one agritourism weekend and reading the settled receipt.
- **Teaching order:** agritourism with insurance, then energy with its liability, then the digester, then custom work with caps, then retirement.
- **Safe practice:** practice mode; offerings are seasonal and previewed, and a retirement can be previewed before confirm.

## Usability risks

- **Annual settlement is expected monthly** - prevention: the card says "pays once a year, next 30 Nov"; recovery: the receipt shows the year it covered.
- **The decommissioning liability is forgotten at exit** - prevention: the liability chip is on the card and repeated in the retirement checklist; recovery: the payable remains visible in NAV.
- **The cap is read as a target** - prevention: the meter shows a limit, not a goal, with the guard's reason; recovery: the next phase resets it.
- **Trust risk - agritourism gross is remembered as cash** - prevention: "estimated" on the offering, "settled" only on the receipt; recovery: the journal compares both.
- **An enterprise action is disabled with an invisible reason** - prevention: a greyed button shows "Needs a non-crop policy above 20 heads" or "Settled this year - next 30 Nov" on its face; recovery: the insurance card or the receipt.
- **The cap meter is read as a goal to fill** - prevention: the meter is drawn as a limit with the guard's reason, not a progress bar with a target; recovery: the dominance guard explains when farm work must come first.

## Emotional experience and pacing

- **Before:** curiosity about what else the farm could be.
- **During:** the pleasure of balancing a portfolio - insurance, dates, caps, liabilities.
- **After:** satisfaction when several streams post; caution when one carries a tail.
- **Peak and ending:** the peak is the first year the ancillary streams beat the crops; the ending is the retirement checklist and the NAV. Remove spreadsheet tedium: each card must answer "what now?" in one line.

## Juice and feedback moments

- **Offering posted** (level 2): the calendar day fills and the labour posting appears; reduced motion: static; sound: a small crowd murmur, opt-in.
- **Annual settlement** (level 3): the contract line settles and the net counts to its final value; reduced motion: final receipt; sound: a soft meter stop, opt-in.
- **Digester running** (level 2): the gas and digestate meters fill together; reduced motion: final meters; sound: a low hum, opt-in.
- **Enterprise retired** (level 2): the card closes and the remaining liability stays in amber; reduced motion: static; sound: one low note, opt-in.

## Open questions

- How many ancillary streams can a student hold before the board needs a filter?
- Should liabilities be netted into the headline NAV or always shown separately?
- Does agritourism teach more as a revenue line or as a labour-and-coverage puzzle?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Agritourism above 20 heads is blocked without an active non-crop policy.
- [ ] Each annual settlement posts at most once per year.
- [ ] The ancillary cap and the dominance guard are visible before accepting a job.
- [ ] Energy conversion stops crop development and enters NAV once.
- [ ] Digestate application returns nutrients within setback and capacity rules.
- [ ] Retirement shows disposal proceeds, remaining payables and the NAV effect.
- [ ] Estimated revenue is visually distinct from settled revenue everywhere.
- [ ] Any value the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or enterprise/site id appears on the board; enterprise, field and site pickers show human names with their context.
- [ ] Headcount, days, units and settlement year are bounded, unit-labelled and defaulted; estimated revenue is labelled everywhere and never styled as settled.
- [ ] Each card shows current state (coverage, cap remaining, liability) next to the choice and the full deal before commitment.
- [ ] Each enterprise dialog ends in an in-dialog receipt, and the portfolio board is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: an annual settlement posting at most once per year, and the agritourism insurance gate above 20 heads.

## Core dependencies (out of scope)

- Offering definitions, standing and weather scaling are engine and catalog models; the UI shows the estimate and the settled receipt.
- Energy output, export metering and annual settlement are engine authority; the UI displays posted values.
- Digester herd gates, biogas revenue and digestate nutrients are engine rules; the UI explains them.
- Ancillary caps, dominance and late liability are engine authority; the UI shows the remaining cap.
- Structure values, decommissioning liabilities and NAV are engine and scoring authority; the UI shows both bases.
