# Advisor-standing farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/14-advisor-standing-farmer.md`. Focus: the Guided Farm experience of knowing which advisors have earned trust, seeing that standing actually shape the advice you get, and never being shown the hidden truth behind it.

## Player fantasy

You are at the kitchen table with three advisors and a pot of coffee. One has been right for years, one is new and eager, one is charming and often wrong. You want to see their standing plainly - not a secret score, but a band you can read - and you want the advice you get to reflect it. What you do not want is an advisor who somehow knows the exact truth and lets it slip.

## Goals

- **Read standing plainly:** each advisor shows a band, what earned it and how fresh it is.
- **See weighting work:** the advice row says how much the advisor's standing shaped the recommendation.
- **Keep truth hidden:** no advice payload, tooltip or journal line reveals the engine's hidden truth.
- **Change a decision:** a standing-weighted recommendation can change a planting or spraying work order.
- **Earn standing:** confirmed advice raises a band; contradicted advice lowers it.
- **Stay fair:** a high band is a track record, not a guarantee.

## Where it appears

- **Guided Farm:** the advisor shelf on the farm desk, the advice row's weighting chip, the standing detail card and the decision trail on the field card.
- **Manual:** the `get_advice`, `get_info_network` and `get_standing` forms with an advisor picker - brief.
- **AI cockpit:** the advice calls with the standing band and the applied weight, and the hidden-truth field marked withheld - brief.

## Core loop

1. **Notice** the advisor shelf: three faces, three bands.
2. **Open** an advisor and read the band, its history and the advice they are offering.
3. **Compare** the same question across advisors with different standing.
4. **Read** the weighting chip on the advice row.
5. **Act** on the advice through the normal work order.
6. **Check** the outcome and watch the band move.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse advisors | Advisor shelf | - | Cards with band, domain and last advice |
| Read advice | Advisor card | Question | Opens the advice with its source, confidence and age |
| Inspect standing | Advisor card > Standing | Advisor | Shows the band, the evidence behind it and the trend |
| Compare weighting | Advice row | Advisor | Shows the weight applied to this recommendation |
| Apply to a decision | Advice row | Field, action | Queues the work order with the advisor cited |
| Record an outcome | Decision trail | Advice id | Marks the advice confirmed or contradicted |
| Choose an advisor | Manual advisor forms | Advisor | Advisor picker showing name, domain and band, never a raw advisor id |
| Ask a question | Advice row | Question | Bounded text with the field's current concern as the default; the row previews which advisors have an answer |

## Screens and panels

- **Advisor shelf:** one card per advisor with a band badge ("Established", "Promising", "Mixed"), a domain line and an age chip for the last advice.
- **Standing detail card:** the band, the number of confirmed and contradicted tips, a small trend line and a plain sentence explaining what moves it.
- **Advice row:** the recommendation, the source, the confidence, the age and a weighting chip ("weighted by standing: strong").
- **Decision trail:** the advice, the work order it fed and the settled outcome, linked.
- **Empty state:** "No advisors yet. The first one arrives with the morning post on day 2."
- **Unavailable state:** "This advisor has no published standing. Their advice is shown unweighted."

## Feedback and consequences

- **Before commitment:** the advice row shows the band, the weight and the age before the player acts.
- **After commitment:** a journal line "Sprayed field 2 on Ada's advice (Established, weighted strong)".
- **At settlement:** the trail records confirmed or contradicted, and the band moves with a short explanation.
- **Warnings:** "This advisor's band is based on only two tips" and "This advice is older than the crop stage".
- **Never hide:** the band, the weight, the age, or a withheld-truth marker where a value is private.
- **Deal visible before commitment:** the advice row repeats the advisor, band, weight, age and the exact work order it will queue before the player applies it; the standing effect never lands after the fact.
- **In-dialog receipt:** after applying, the row keeps a receipt with the advisor's seal, the work order in words, the band before and after and the day - it stays until dismissed.

## Progression and unlocks

- **New player:** one advisor with a neutral band, so the badge is explained simply.
- **Early:** a second advisor appears and the compare view opens.
- **Mid:** the weighting chip becomes meaningful as bands diverge.
- **Later:** the standing card shows a season-long trend and a "most reliable" ribbon.

## Failure and recovery

- "This advisor has no advice on that question." -> the shelf suggests who does.
- "The standing band is not available for this advisor." -> advice is shown unweighted with an honest note.
- "This advice was contradicted. The band has been lowered." -> the card stays with its history.
- "You cannot record an outcome before the day settles." -> the trail shows the settlement day.
- Every failed comparison keeps both advisors and their histories intact.

## Workers and automation

- Advisors are not crew; they do not act on the farm.
- A crew hand can carry out the work order, and the trail keeps the advisor's name attached to it.
- An automation may surface an advisor's suggestion, but the weighting and the player's confirmation stay visible.

## Accessibility and comfort

- Bands are words plus a small meter, never colour alone; the meter has a text value.
- The weighting chip reads as "strong, moderate or light" with the number behind it available on demand.
- Advice rows read as "advisor, band, claim, confidence, age" to screen readers.
- Reduced motion: the band meter moves without a bounce; sound is opt-in.
- The shelf and detail card are keyboard navigable, with focus returning to the advisor card.
- "Standing" is explained once as "how reliable this advisor has been so far".
- Keyboard path: Tab reaches the shelf cards, Enter opens standing, Escape closes the detail card and returns focus to the advisor; the compare view is arrow-key navigable.
- 360 px: the shelf stacks to one card per row with no horizontal overflow, band chips are 44 px targets, and axe reports no serious/critical violations; the band meter's accessible name includes the band word and sample size, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a track record is evidence and that advice can be biased.
- **Likely misconception:** "A high standing means the advisor knows the true value." The detail card says standing is earned from outcomes and the hidden truth is never shown.
- **First success:** comparing two advisors and seeing the weighting change which advice is emphasized.
- **Teaching order:** who the advisor is -> how standing is earned -> how it weights advice -> how to check the outcome -> how the band moves.
- **Safe practice:** Practice mode with a replayed advice set and no cash at stake.

## Usability risks

- **A band is read as a guarantee** - prevention: the band is labelled a track record and paired with its sample size; recovery: the detail shows hits and misses.
- **The weighting is invisible, so standing feels decorative** - prevention: the weighting chip is on every advice row; recovery: the compare view shows the same question at different weights.
- **A hidden truth leaks through a tooltip or journal line** - prevention: published fields are listed and the truth is marked withheld; recovery: the player can report the leak with the advice id.
- **Trust risk: the band looks like a secret engine score** - prevention: the detail explains what moves it and shows the evidence; recovery: the history is open to inspection.
- **Apply is disabled with no visible reason** - prevention: when an advisor has no applicable advice, the button says why on its face and the shelf names an advisor who can help; recovery: switch advisor from the row.
- **An estimate dressed as settled: the weighting chip is read as a guarantee** - prevention: the chip says "weighted by standing", never "recommended because true", and confidence stays beside it; recovery: the standing detail shows hits and misses.
- **Mobile overflow in the compare view** - prevention: the two advisor columns stack vertically at 360 px with the advisor name repeated on each block; recovery: the detail card collapses to one advisor at a time.

## Emotional experience and pacing

- **Before:** the comfortable skepticism of asking around.
- **During:** the pleasure of weighing people you have come to know.
- **After:** a quiet sense of having made the call yourself.
- **Peak and ending:** the peak is a trusted advisor being right on a hard call; the ending is a shelf that feels like a relationship map. Remove the feeling that an invisible hand is choosing for you.

## Juice and feedback moments

- **Band rises** (level 2): the badge ticks up with a small stamp; reduced motion: static badge; sound: a short warm chime, opt-in.
- **Weighted advice applied** (level 2): the work order gains the advisor's small seal; reduced motion: seal appears; sound: none.
- **Season ribbon** (level 3): the most reliable advisor earns a ribbon on the shelf; reduced motion: static ribbon; sound: a brief fanfare, opt-in.

## Open questions

- Do students understand "standing" better than "reputation" or "trust"?
- Should the weight be a word, a number, or both?
- How much of the band's history should be visible before it feels like a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advisor shows a standing band and the advice row shows the weight applied.
- [ ] No advice payload reveals the engine's hidden truth.
- [ ] A standing-weighted recommendation can change a real work order.
- [ ] Confirmed and contradicted outcomes visibly move the band.
- [ ] No raw advisor id, tool name or JSON appears on the shelf, advice row or standing card; ids live only in a hover title or the manual form.
- [ ] The standing band is always shown with its sample size and a word, never colour or a bare meter.
- [ ] The advice row shows the advisor, band, weight and age before the work order is queued, and the receipt repeats them after.
- [ ] A keyboard-only player can reach the shelf, open a standing card, compare two advisors and Escape back to the shelf with focus restored.
- [ ] A test names the weighting behaviour: the same question yields different emphasis for two different bands.

## Core dependencies (out of scope)

- Standing computation, advice weighting and the hidden truth are engine-owned; the UI displays the band and the weight and never derives either.
- The reputation and price effects attached to standing are engine settlement; the UI shows them where published.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
