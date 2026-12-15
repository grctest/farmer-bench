# Neighbour orchard (Orchard Ridge) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-16-neighbour-orchard.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your neighbour grows pumpkins a short drive east, and they are sensitive to everything you put in the air. You want to be the farmer who sprays carefully, gives notice, keeps the buffer, and still has a good relationship at the end of the season.

## Goals

- Make a sensitive-crop neighbour a real factor in spray decisions.
- Teach buffers and notification by showing distance, bearing and wind direction together.
- Make standing something you can see, earn and lose.
- Keep the interaction working rather than social: a neighbour is a counterparty, not a character with a home life.

## Where it appears

- **Guided Farm:** the Neighbours directory card, the map with the orchard and its buffer ring, the spray planner's neighbour warnings, and the standing history.
- **Manual:** community, reputation and spray work-order tools in the tool browser.
- **AI cockpit:** a neighbour view with standing, recent interactions and drift decisions that affected them.

## Core loop

1. **Notice.** The spray planner says "Wind toward Orchard Ridge" or the orchard card shows a standing change.
2. **Choose.** Notify the neighbour, adjust the spray window, change the product or buffer, or skip.
3. **Confirm.** The preview shows the distance, the buffer status and the expected standing effect.
4. **See.** The spray proceeds or waits, and the orchard's history records the notification or complaint.
5. **Next.** Repair a complaint with a response or a donation, or plan the next spray with the wind in mind.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View the orchard | Neighbours directory | card | Detail with acres, crop, distance, bearing, sensitivity and standing |
| Notify before spraying | Spray planner, or orchard card | spray window | Notification recorded in the relationship history |
| Adjust buffer | Spray planner → Buffer | distance | Drift check updates |
| Trade or donate | Orchard card → Trade / Donate | good, quantity | Standing-adjusted settlement or a gift |
| Respond to a complaint | Orchard card → Complaints | response | Standing effect with a recorded reason |
| Check standing | Orchard card | none | Band, score and history |
| Set the buffer | Spray planner → Buffer | metres, bounded, defaulting to the required buffer | Drift check and required distance update live |

## Screens and panels

- **Orchard card:** "Orchard Ridge, farm", 45 acres of pumpkin, 1.2 km east, a "Sensitive crop" badge, standing band and last interaction.
- **Map view:** the orchard plot, a buffer ring and a wind arrow when a spray is being planned.
- **Standing history:** a timeline of notifications, trades, donations and complaints.
- **Spray warning strip:** inside the spray planner, a short "neighbour check" row that turns from green to amber to red.
- **Empty state:** "No interactions yet. Notify them before your first spray nearby."

## Feedback and consequences

- **Before commitment:** "Orchard Ridge is 1.2 km east, downwind. Buffer respected: 30 m of 30 m required." or "Buffer short by 12 m."
- **Warnings:** "This spray could drift toward a sensitive crop." "No notification sent yet."
- **After commitment:** standing moves with a signed delta and a reason, the history entry is written, and a complaint (if any) appears with its cause.
- Nothing about the drift consequence should be log-only.
- **The deal, visible before commitment:** the spray preview restates distance, bearing, buffer met or short, notification state and the expected standing effect in one strip.
- **In-dialog receipt:** the recorded notification or completed spray stays in the planner with its history entry and "Done", so a complaint is never the first sign of what happened.

## Progression and unlocks

- **First week:** the orchard appears on the map and in the directory.
- **First nearby spray:** the notification and buffer guidance.
- **First complaint:** the response and repair flow.
- **Later:** trades and donations as relationship-building options.

## Failure and recovery

- **Drift complaint:** "Orchard Ridge filed a drift complaint. Standing dropped." Buttons: Respond, Donate, Adjust next spray.
- **Buffer short:** "Increase the buffer or wait for the wind to shift." Buttons: Adjust, Wait.
- **Sensitive-crop spray warning:** the orchard is flagged sensitive, so the required buffer is shown and the spray can be held before it happens.
- **Missing counterparty:** "This neighbour isn't available right now." The card stays visible with a retry.

## Workers and automation

- The spray hand's work order reads the neighbour sensitivity; the player sees the check before confirming.
- No automatic notification unless the player enables it, and then the history shows exactly what was sent.
- Standing uses the same bands as crew and other neighbours so the concept transfers.

## Accessibility and comfort

- Wind direction is words plus an arrow; distance is in the player's units.
- Sensitive-crop status is a text badge, not only an orange icon.
- Buffers are shown as a number and a map ring.
- The history timeline is a keyboard-scrollable list.
- Reduced motion stops pulsing map elements.
- Complaint dialogs explain the complaint kind in plain language.
- The spray warning strip, buffer control and notify action are reachable by keyboard, the orchard card and map stack at 360 px with no horizontal overflow, and Notify and Adjust keep 44 px targets.
- Axe reports no serious or critical violations with the spray planner open, and the "Sensitive crop" badge is part of the orchard's accessible name, not only a visual icon.

## Player mental model and learnability

- **Prerequisites:** the student knows wind carries spray and that a neighbour can be affected.
- **Likely misconception:** a notification replaces the buffer. Notice is courtesy; the buffer and the wind direction still decide whether the spray is safe.
- **First success:** plan a spray with the orchard downwind, see the buffer row satisfied, notify, and spray without a complaint.
- **Teaching order:** the orchard card and map ring, the spray warning strip, the buffer check, then notification and complaint repair.
- **Safe practice:** the first nearby spray is in a light wind away from the orchard, and the warning strip is visible before confirm.

## Usability risks

- **Spraying with a short buffer** - prevention: the strip shows "Buffer short by 12 m" in red; recovery: `Adjust` the buffer or `Wait` for the wind.
- **Forgetting to notify** - prevention: "No notification sent yet" appears in the preview; recovery: `Notify` from the strip.
- **Treating a complaint as log-only** - prevention: the complaint appears on the orchard card with the standing delta; recovery: `Respond`, `Donate` or `Adjust next spray`.
- **Confusing the orchard with the generic neighbour** - prevention: the card names Orchard Ridge, its crop and its sensitivity badge; recovery: the detail view repeats distance and bearing.
- **A buffer value that is short but looks satisfied** - prevention: the strip says "Buffer short by 12 m" in words, not only red; recovery: `Adjust` keeps the spray window and the product selected.
- **A standing drop with no visible cause** - prevention: the history entry is written at the same moment as the delta and names the complaint or notification; recovery: `Respond` or `Donate` from the card.

## Emotional experience and pacing

- **Before:** awareness of the neighbour over the fence.
- **During:** the tension of a wind direction you cannot control.
- **After:** relief at a clean spray; regret at a complaint.
- **Peak and ending:** the wind shifting away at the right moment is the peak; the standing history is the ending. Remove the feeling that the orchard is an obstacle rather than a neighbour.

## Juice and feedback moments

- **Buffer satisfied** (level 1): the warning strip turns green with the distance text; reduced motion: same; sound: none.
- **Notification sent** (level 1): the history entry posts and the strip clears the notice warning; reduced motion: same; sound: none.
- **Drift complaint** (level 2): the orchard card shows the standing drop with a reason and repair buttons; reduced motion: static card; sound: none.

## Open questions

- Is a 30 m buffer legible on the map without a scale?
- Does notification feel meaningful if the buffer is already met?
- Should the orchard's standing affect trade prices as much as the family farm's?

## Acceptance criteria

- [ ] A student can see that Orchard Ridge is a sensitive crop and where it is.
- [ ] A spray near the orchard shows the buffer and wind check before commitment.
- [ ] Notification and complaint actions update standing visibly with a reason.
- [ ] A drift complaint offers a repair path.
- [ ] The neighbour is represented as a working relationship, with no home-life content.
- [ ] No raw tool name, JSON or neighbour id appears on the orchard card; it reads "Orchard Ridge" with a "Sensitive crop" badge in text.
- [ ] Buffer distance is bounded, defaults to the required buffer and follows the player's unit setting, and the required buffer is shown beside the chosen one.
- [ ] The spray preview restates distance, bearing, buffer status, notification state and expected standing effect before confirm.
- [ ] The notification or completed spray ends in an in-dialog record with its history entry, not only a toast.
- [ ] At 360 px the planner does not overflow horizontally, axe is clean of serious/critical violations, and a test names the buffer-short block.

## Core dependencies (out of scope)

- Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules. The UX shows them.
- The catalog entry (45 acres, pumpkin, 1.2 km east, sensitive flag) is catalog data; the UX reads it.
