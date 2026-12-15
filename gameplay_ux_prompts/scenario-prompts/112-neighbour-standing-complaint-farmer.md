# Neighbour-standing complaint farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md`. Focus: the Guided Farm experience of farming beside sensitive neighbours, managing drift and complaints, and earning standing back over a full season.

## Player fantasy

You farm next to people who notice everything: the orchard to the south, the school downwind, the family that has lived on the lane for three generations. Your job is to stay welcome. That means reading the wind before the sprayer moves, owning a complaint when it is yours, and knowing that a donated lot to the food bank buys goodwill - not forgiveness. The fantasy is belonging to a place, not just owning land in it.

## Goals

- **See risk before spraying**: wind, buffer distance, neighbour sensitivity and a drift-risk band for the pass you are about to book.
- **Choose well**: spray now, shift the pass, change the product, or talk to the neighbour first.
- **Handle complaints**: each one names the activity, the date and the buffer - and costs standing.
- **Live with standing**: bands gate sales, shared equipment and invitations; some outlets are blocked until a complaint is resolved.
- **Donate honestly**: the food-bank outlet retires a lot that cannot be sold, changes standing, and mints no cash.
- **Recover**: mitigated drift and timely donations restore standing through a documented path that carries into next season.

## Where it appears

- **Guided Farm:** the Neighbours desk, the town map with buffer rings and a wind arrow, the complaint inbox, the donation card, the sale-block banner on the Market desk; suggestion cards ("Wind is shifting toward the orchard - delay the pass"); journal and inbox results.
- **Manual:** the community and market tool groups (spray with buffer, complaint response, donation, standing) with entity pickers - brief here.
- **AI cockpit:** the standing and complaint calls made, their deltas, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the drift-risk card before a pass: wind direction, buffer gap, which neighbour is downwind, and the standing band.
2. **Choose** an action: shift the window, reduce the boom, pick a gentler product, or proceed and accept the risk.
3. **Confirm** after a preview that names the affected neighbours and the likely standing consequence.
4. **See** the result: a clean pass, or a complaint with its cause, date and buffer recorded on the neighbour card.
5. **Respond**: apologize and repair, donate a lot, wait for the review, or dispute with the map evidence - then watch the band move.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read drift risk | Neighbours desk | Field, product | Shows wind, buffer, downwind neighbour and a risk band |
| Plan a pass window | Spray booking | Field, window | Finds a slot when the wind and buffer are favourable |
| Spray with a buffer | Spray booking | Buffer distance | Applies the pass with a recorded setback |
| Read a complaint | Complaint inbox | Complaint | Shows activity, date, distance, buffer and your options |
| Respond to a complaint | Complaint card | Apology, repair, dispute | Changes standing; a dispute needs map evidence |
| Donate a lot | Donation card | Lot, food bank | Retires the lot once; standing changes; no cash is minted |
| Check standing | Standing board | - | Bands by neighbour, history and the next threshold |
| Sell or deliver | Market desk | Lot, outlet | Blocked or allowed by neighbour standing |
| Use shared equipment | Equipment card | Machine | Access depends on the co-op's standing band |

- **Spray and response controls:** the buffer is a number in metres bounded to the label distance and defaulting to the full label, the window is a picker of forecast slots showing wind direction and speed, the complaint response is three radio options with a free-text repair note, and the donation lot and outlet are pickers.

## Screens and panels

- **Neighbour map:** fields, houses, the school, the orchard, buffer rings and a wind arrow; a list view repeats the same information as text.
- **Drift-risk card:** the band ("high"), the factors (wind 14 mph toward the orchard, buffer 12 m of a 30 m label), and the neighbours affected.
- **Complaint card:** what happened, when, how far, which buffer applied, and three plain options - apologize, repair, dispute.
- **Standing board:** one row per neighbour and outlet with a band, a short history and the next threshold.
- **Donation card:** the lot, the food bank, the standing effect and the explicit "pays no cash" line.
- **Sale-block banner:** the outlet, the neighbour or complaint behind it, and the remedy.
- **Shared equipment card:** the co-op's access band and what would raise it.
- **Empty state:** "No neighbours yet. Your first spray pass is where the town meets you."

## Feedback and consequences

- **Before commitment:** the drift band, the affected neighbour, the buffer gap, the likely standing delta, and for a donation the bounded goodwill effect.
- **After commitment:** a journal line in plain language, the complaint or standing delta on the neighbour card, and any blocked outlet.
- **Warnings:** wind shift, bloom and pollinators, buffer shortfall, complaint threshold, sale block, equipment access.
- **Never hide:** who complained and why, that a donation pays no cash, or that a neighbour's exact private state is not yours to see.

- **Deal before commitment:** the spray preview names the affected neighbours, the buffer gap and the likely standing change before the pass is booked; the donation preview states the bounded goodwill effect and "pays no cash".
- **In-dialog receipt:** after a pass or a response the card stays with the outcome - a clean pass, or a complaint recorded with its cause, date and buffer - and the standing band before -> after; the donation receipt shows the lot retired once.

## Progression and unlocks

- **New player:** one neighbour and one spray pass; the drift-risk card teaches the wind-buffer idea.
- **Early:** the first complaint and its three responses; the food bank appears.
- **Mid game:** the co-op and shared equipment, more neighbours and a standing history.
- **Later:** town events, multi-neighbour disputes and a season standing summary.

## Failure and recovery

- "The wind shifted during your pass. A complaint was recorded from the orchard south of you." -> The complaint card shows the date, distance and buffer; apologize or repair.
- "You can't deliver to the co-op while this complaint is open." -> Settle it or wait for the review; the banner names the outlet.
- "This lot was already donated." -> The donation card shows the retirement record; duplicates are prevented.
- "Donating does not erase a complaint. It earns goodwill back over time." -> The standing history shows the diminishing effect.
- "You can't see the neighbour's private records - only the published standing band." -> The board labels the source.
- "No sale outlet will take this lot while the neighbour block stands." -> The food bank is the documented alternative.

## Workers and automation

- The crew applying the spray is the one who must respect the buffer; the pass card shows who applied and what setback was used.
- A skipped buffer is a plan failure, not a mystery: the queue names the wind or the machine, never "the neighbour".
- Standing duties can include a daily neighbour check during high-risk windows, and the roster shows who is on it.

## Accessibility and comfort

- The map has a fully equivalent list view; the wind arrow carries a text direction and speed.
- Standing bands are words plus icons, never color alone.
- Distances are metres, dates are spelled out, and money is tabular.
- Complaint threads are plain text with a clear sender.
- Reduced motion removes the map's wind animation; the values remain.

- At 360 px the map's list view is the default, and the buffer, drift-risk and standing cards stack with no horizontal overflow; response radios and the donate button are 44 px targets.
- Axe reports no serious or critical violations with the Neighbours desk and the complaint card open; the wind arrow carries a text direction and speed, and band names match their visible words.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm sits inside a community and that spray moves with the wind.
- **Likely misconception:** that neighbours only matter after something goes wrong, or that donations buy permanent forgiveness. Standing is earned slowly and lost fast, and the board must show both slopes.
- **First success:** avoiding a complaint by shifting a pass into a better window.
- **Teaching order:** read the risk -> plan the pass -> handle the first complaint -> donate -> recover standing.
- **Safe practice:** practice mode; donations and responses are previewed and visible, and nothing is irreversible without confirmation.

## Usability risks

- **Drift is blamed on the neighbour** - prevention: the complaint names your activity, date and buffer; recovery: a map replay of the pass.
- **A donation is assumed to mint standing forever** - prevention: the card states the bounded effect; recovery: history shows diminishing returns.
- **A neighbour's private state leaks** - prevention: only published bands appear; recovery: the source label explains.
- **A sale block looks random** - prevention: the banner names the neighbour and the remedy; recovery: the complaint card links to the response.
- **A complaint is read as a fine already paid** - prevention: show whether standing moved, cash moved, or both; recovery: the journal line reconciles.

- **The spray button is disabled with no visible reason when the wind is over the limit** - prevention: "wind 18 mph toward the school - over the 10 mph limit" sits beside the control; recovery: the window planner offers the next favourable slot.
- **The likely standing change is read as a settled goodwill figure** - prevention: it is labelled "likely change" before the pass, and only the board's band after; recovery: the standing history reconciles the two.

## Emotional experience and pacing

- **Before:** warmth toward the town and a little caution about the wind.
- **During:** care while choosing between honesty, money and goodwill.
- **After:** belonging when a relationship is repaired; regret when it is not.
- **Peak and ending:** the peak is a repaired relationship and a reopened outlet; the ending is the season standing board. Remove the feeling that the town is a faceless penalty: every complaint has a person, a place and a way back.

## Juice and feedback moments

- **Standing moves** (level 1): the neighbour row steps to its new band with a delta and a cause; reduced motion: static delta; sound: none.
- **Complaint filed** (level 2): a calm card settles on the neighbour with the response options; reduced motion: static card; sound: one low note, opt-in.
- **Relationship repaired** (level 3): the standing chip warms a band and the history line closes; reduced motion: static chip; sound: a soft warm tone, opt-in.

## Open questions

- Should neighbours be named characters with faces, or rows with standing and a line of dialogue?
- How much of the town should be simulated off-screen versus shown on the map?
- Is the food bank the right alternative outlet, or should there be a second donation path?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Drift risk names the wind, the buffer gap and the neighbour downwind before a pass is booked.
- [ ] A complaint states the activity, date, distance and buffer.
- [ ] A blocked sale names the outlet and the remedy.
- [ ] A donation retires the lot once, changes standing, and mints no cash.
- [ ] Standing persists into the next season and the board shows the band, not a private score.
- [ ] The food-bank outlet is visible as the documented alternative when every sale is blocked.

- [ ] No tool name, JSON or neighbour id on the desk; neighbours read "The orchard to the south".
- [ ] Every number is bounded and unit-labelled: buffer within the label in metres, wind in mph, standing as a band word plus icon, cash tabular.
- [ ] The deal is visible before commitment: affected neighbour, buffer gap and likely standing change; for a donation, the bounded effect and no cash.
- [ ] The response ends in-dialog with the complaint record and the standing before -> after, and the donation retires the lot once.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the sale-block banner and its remedy.

## Core dependencies (out of scope)

- Drift risk from wind, geometry and neighbour state is engine math; the UI displays its band and factors.
- Standing bands, complaint consequences, sale blocks and donation effects are engine rules.
- Shared equipment access and the food-bank outlet are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
