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

## Acceptance criteria

- [ ] A student can see that Orchard Ridge is a sensitive crop and where it is.
- [ ] A spray near the orchard shows the buffer and wind check before commitment.
- [ ] Notification and complaint actions update standing visibly with a reason.
- [ ] A drift complaint offers a repair path.
- [ ] The neighbour is represented as a working relationship, with no home-life content.

## Core dependencies (out of scope)

- Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules. The UX shows them.
- The catalog entry (45 acres, pumpkin, 1.2 km east, sensitive flag) is catalog data; the UX reads it.
