# Greenhouse / protected high-value crop farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md`. Focus: the Guided Farm experience of a protected-cultivation enterprise over a full season.

## Player fantasy

You run a greenhouse, a nursery bench and a wash-pack line, and nothing else. Your day is a climate you can feel through the glass: vent before humidity spikes, read the sticky cards before the first lesion, release a beneficial before the spray reflex wins. You want to feel like a grower with a steady hand - raising something valuable under cover, grading it well, and closing a specialty contract because the lot was good enough for it.

## Goals

- **Stand up the protected enterprise**: build a structure, enable climate, and see capital, frost buffer, usable acres and the nightly energy bill *before* committing.
- **Raise and place transplants**: sow dated batches, watch cells and expiry, and plant out with the capped establishment bonus visible at the moment it applies.
- **Tend the canopy**: scout sticky cards, act on a count band without being handed hidden pest pressure, and choose beneficials or a labelled spray.
- **Harvest and pack**: harvest a lot, run it through the wash/pack/cool/grade line within daily capacity, and understand trim loss and grade outturn.
- **Sell high-value lots**: pick direct or specialty channels with certification, standing and delivery windows in view, then read the receivable line by line.
- **Learn the margin**: a season view of structure and line capital, nightly energy, labor and lot revenue - with an honest "not enough settled data yet" wherever the engine cannot support a projection.

## Where it appears

- **Guided Farm:** a Greenhouse card on the farmstead map; a Protected desk with Climate, Transplants, Scouting, Postharvest, Market and Season tabs; suggestion cards ("Humidity has been high for 3 nights - vent tonight"); journal lines and inbox results; the daily and nightly plan queue.
- **Manual:** the protected-cultivation tool group (`build_protected_structure`, `manage_greenhouse`, `raise_transplants`, `plant_transplants`, `process_harvest_lot`, `sell_direct`) with entity pickers instead of free-text ids - brief here.
- **AI cockpit:** a protected job view showing calls, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Greenhouse card: covered acres, climate mode (vent / heat / closed), temperature and humidity with a drift arrow, sticky-count band, disease-factor chip, transplant alerts, line capacity used, and last night's energy cost.
2. **Choose** the next honest action: enable or adjust climate, scout, release beneficials, sow or plant out a batch, harvest, pack and grade, sell.
3. **Confirm** after a preview that names cost (capital, energy, labor), the affected houses or batches, the expected effect, and which numbers are estimates.
4. **See** the result: the Night energy posting in the ledger, updated climate, a consumed batch, graded lots minted, a receivable posted.
5. **Plan** tomorrow: a batch expires in 3 days, the line is at capacity, a specialty delivery window opens - stage it on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build a protected structure | Protected desk > Structures, or Shop > Structures | Acres, structure type, site field | Debits capital and creates a NAV-bearing structure with field bounds and a frost buffer |
| Enable / adjust climate | Greenhouse > Climate | `vent` / `heat` / `closed` | Turns climate on for the house; Night advances temperature and humidity and bills energy |
| Scout sticky cards | Greenhouse > Scouting | House or bay | Returns a count band with bounded noise and feeds the disease factor |
| Release beneficials | Greenhouse > Scouting | Species, rate, house | Posts cost and changes live pest and yield factors |
| Raise transplants | Nursery > Bench | Crop, cells, sow date | Starts a dated batch with cell capacity and an expiry date |
| Plant transplants | Nursery > Plant out, or Field > Plant | Batch, field, date | Consumes the ready batch once and applies the capped establishment bonus through a planting work order |
| Harvest | Field card > Harvest | Field, crew, date | Creates a harvest lot with quantity and quality |
| Pack and grade | Postharvest desk > Line | Lot, line, grade target | Consumes the source lot, mints graded lots, posts labor and energy, records trim loss |
| Sell direct or spot | Market > Lots | Lot, channel, quantity | Itemized ticket with grade-table pricing; posts cash or a receivable |
| Sign / settle specialty contract | Market > Contracts | Contract, delivery, lot | Locks terms, enforces the delivery window, settles the receivable |
| Raise transplants (detail) | Nursery > Bench | Crop picker; cells bounded by bench capacity ("1,200 of 2,400 cells free"), defaulting to the free space; sow date defaulting to today with the expiry date previewed | Starts a dated batch; an over-capacity entry is clamped with the free-cell count shown inline |

## Screens and panels

- **Greenhouse header (always visible):** covered acres, climate mode, temperature and humidity with a drift arrow, sticky-count band, disease-factor chip, transplant alerts, line capacity used, last night's energy.
- **Climate panel:** three mode cards (vent / heat / closed) each with a "what Night will do tonight" line and an expected-energy range labeled as an estimate.
- **Transplants:** a batch table (crop, cells, sown date, days to expiry, ready chip), a bench capacity bar, and a plant-out action that names the field and the bonus.
- **Scouting:** sticky counts shown as a band with a trend line - never a false-precision integer - plus beneficial cards (target pest, cost, houses) and the labelled spray alternative.
- **Postharvest:** a line card with daily capacity, labor and energy; a lot queue; a grade-outturn table; and a trim-loss readout per lot.
- **Market:** channel cards that state their gates (certification, standing, delivery window), a lot picker, and a ticket preview.
- **Season:** structure capital, line capital, nightly energy, labor and lot revenue as settled rows; any forward projection is separate, labelled, and can read "not enough settled data yet".
- **Empty state:** "No greenhouse yet. Build a small structure, enable climate, and raise your first transplant batch."

## Feedback and consequences

- **Before commitment:** structure capital and the nightly energy estimate; the climate effect on temperature and humidity; batch cells and expiry; line capacity and expected trim; the grade-table price range; channel requirements and the delivery window.
- **After commitment:** the Night energy ledger line ("Greenhouse energy: 2 houses, $42.10"), the settled climate state, the consumed batch, the graded lots, the receivable.
- **Warnings:** humidity drift above the comfort band, a rising sticky band, a climbing disease factor, a batch expiring, the line over capacity, a delivery window closing, a missing certification.
- **Never hide:** whether a price is grade-table-derived or contracted, why a caller-supplied price was rejected, or which value is an estimate rather than a settlement.
- **The deal is visible before commitment:** the Review step restates capital or energy cost, affected houses or batches, expected effect, and which figures are estimates (energy, grade range, trim) versus settled - before confirm.
- **In-dialog receipt:** enabling climate, packing a lot or settling a contract ends with a receipt in the dialog - seal, energy or crates or receivable settled, grade and trim lines, the lesson, and "Do another".

## Progression and unlocks

- **New player:** one small structure, one crop, one direct sale - "Enable climate" -> "Plant your first transplants" -> "Sell your first graded lot".
- **Mid game:** a second house, beneficial releases, the grade line, and specialty contract terms.
- **Later:** multiple crops and houses, climate automation, standing-based channel access, and a season-over-season margin comparison.

## Failure and recovery

- "This field is already protected. Choose another field for the structure." -> back to the site picker.
- "This batch expired 2 days ago and cannot be planted." -> raise a new batch; the expired batch stays visible with a discard action.
- "The line is at capacity today (120 of 120 crates). The next slot is tomorrow." -> queue the lot or sell it raw where a channel accepts it.
- "This channel rejects the lot: grade is below its minimum." -> grade again or pick another channel.
- "The specialty delivery window closed at the end of day 214." -> renegotiate, or sell spot where unit-eligible.
- "That price does not match the settled grade price. Settled price: 214¢/crate." -> accept the settled price or cancel.
- "Energy posted: $42.10 for 2 houses." -> a ledger line with a link, never a silent debit.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Line labor appears as a work order: the pack crew assigned, hours, and what is skipped when nobody is free.
- Night is a recurring event, not a worker: a "Tonight" preview shows the climate plan and the expected energy before the player ends the day.
- A climate controller, once owned, appears as an asset with condition and last run - and never removes the manual vent/heat action.

## Accessibility and comfort

- Full keyboard path: map -> Greenhouse card -> tabs (arrow keys, Home/End) -> dialog -> confirm; focus is trapped in dialogs and restored on close.
- No color-only status: humidity, sticky band, disease and grade each carry an icon and a word.
- Units everywhere with tabular figures: sq ft, crates, $/crate, kWh-equivalent, %RH, °C.
- Charts (humidity, sticky trend, grade outturn) have a text summary and a data-table toggle.
- Reduced motion removes the climate and count-up animations; the settled numbers remain.
- 8th-grade copy; "sticky card", "beneficial", "trim loss" and "establishment bonus" are explained on first use.
- 360 px width is the reference phone: the three climate mode cards stack, the line card's grade table scrolls inside itself, and the ticket does not widen the page.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the pack dialog open, and each control's accessible name matches its visible label ("Pack and grade", not "process_lot").

## Player mental model and learnability

- **Prerequisites:** plants grow under cover; humidity and heat affect disease; a batch is a finite input; a graded lot sells differently from a raw lot.
- **Likely misconception:** "A greenhouse means no weather." The structure buffers frost but humidity and heat still drift overnight, and energy is a real daily cost - the Climate panel must show the drift and the bill together.
- **First success:** planting the first transplant batch and watching the establishment bonus appear on the field card.
- **Teaching order:** build the structure, enable climate, raise and plant transplants, scout, release a beneficial, harvest, pack and grade, sell direct, then sign a specialty contract.
- **Safe practice:** practice mode with a starter greenhouse; direct sales are previewed; contracts can be inspected before signing; climate mode changes are reversible.

## Usability risks

- **The sticky count is read as exact pest pressure** - prevention: show a band, a trend and "estimate from sticky cards"; recovery: scout again after a day and compare the trend.
- **The first energy bill is a surprise** - prevention: tonight's estimate appears before enabling or adjusting climate; recovery: the ledger line links back to the Climate panel.
- **A transplant batch silently expires** - prevention: an expiry countdown and an alert that names the plant-out action; recovery: the expired batch stays visible with a discard action.
- **A graded lot's price is mistaken for the raw lot's price** - prevention: the ticket names grade, source lot and grade-table line; recovery: open the lot passport.
- **Trust risk: a margin card shows a payback number the engine cannot support** - prevention: only settled costs and actual revenue are shown; any projection is labelled and needs player-entered assumptions; recovery: the card reads "not enough settled data yet".
- **A house with no humidity reading shows 0% RH and looks dry** - prevention: "sensor not reporting" with the last reading and its date; recovery: service the sensor from the Climate panel before venting blindly.
- **The pack dialog accepts more crates than the line can run today** - prevention: bounded input with "78 of 120 crates left" beside it; recovery: the excess is queued for tomorrow and named, never silently dropped.

## Emotional experience and pacing

- **Before:** curiosity and ambition - a protected farm feels like a workshop for valuable plants.
- **During:** attentiveness to a living climate, with small satisfactions when a beneficial release eases a pest flare or a lot grades out clean.
- **After:** pride in a well-graded lot; sober acceptance when a batch expires or a delivery window closes.
- **Peak and ending:** the first specialty settlement is the peak; the season margin view is the ending. Remove the feeling of fiddling with vents that gives no visible consequence.

## Juice and feedback moments

- **Night climate settles** (level 1): the humidity arrow moves to its settled value with a neutral tone; reduced motion: static delta text; sound: none.
- **Beneficial release** (level 2): the pest-pressure band eases and a beneficial chip appears on the house; reduced motion: chip and number only; sound: a soft wing flutter, opt-in.
- **Graded lot minted** (level 2): the lot passport flips from source lot to graded lot with a grade stamp; reduced motion: static stamp; sound: one soft stamp, opt-in.
- **First specialty settlement** (level 3): the receivable posts and the contract row seals; reduced motion: final numbers; sound: a warm chime, opt-in.

## Open questions

- How much climate granularity (per house versus per bay) can a student manage before the nightly ritual becomes a spreadsheet?
- Should beneficials and sprays share one recommendation card, or stay separate so the biological choice feels deliberate?
- Does the grade line teach trim loss better as a number or as a visual outturn pile?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building a structure previews capital, frost buffer and nightly energy before confirm.
- [ ] Climate changes state what Night will do and post an itemized energy line afterwards.
- [ ] A transplant batch shows cells, expiry and the establishment bonus, and is consumed exactly once.
- [ ] Sticky counts are presented as noisy estimates, never as hidden pest pressure.
- [ ] A beneficial release visibly changes pest or yield factors and is distinguishable from a spray.
- [ ] The line enforces daily capacity and shows trim loss and grade outturn for every graded lot.
- [ ] Every sale channel shows its gates (certification, standing, delivery window) before a lot is chosen.
- [ ] Any margin projection the engine cannot settle shows "not enough settled data yet".
- [ ] No raw tool name, JSON or id appears on the Protected desk; houses, batches and lots are pickers labelled by crop, date and grade.
- [ ] Every number (acres, crates, kWh, $/crate, %RH, C) is bounded, unit-labelled and defaulted where safe; estimates (energy, grade range) are marked and a missing reading says "not published".
- [ ] The climate, pack and contract dialogs show their deal - tonight's energy estimate, trim and grade outturn, receivable - before confirm, and end in an in-dialog receipt.
- [ ] With the pack dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the Night consequence: enabling climate posts one itemized energy line and updates the settled humidity, and a batch cannot be planted twice.

## Core dependencies (out of scope)

- Night climate simulation, humidity drift, energy billing and the disease factor are engine models; the UI displays their results.
- Structure capital/NAV, frost buffer and protected-field bounds are engine rules.
- Transplant batch expiry and the establishment-bonus cap are engine authority.
- Grade-table pricing, trim loss and channel acceptance are engine and catalog truth.
- A fixed-seed protected-cultivation margin is unproven; the UX must not promise a payback number the engine cannot settle.
