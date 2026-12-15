# Crop consultant / agronomist - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Something is eating your crop or yellowing your leaves, and you're not sure whether to spray, fertilize, wait or walk the field. You pay a crop consultant for a diagnosis - knowing all the while that she also sells inputs, so her advice might be self-serving. A good farmer learns when to trust the advice and when to ask someone else.

## Goals

- Let the player consult an agronomist (fee, three-day reply, crop topic) and then decide whether to investigate, treat, change the plan, get a second opinion or do nothing.
- Make the conflict of interest visible before the player acts on a "treat" suggestion.
- Keep advice and intervention separate: no crop state changes until the player runs a real tool.
- Teach scouting, PHI/REI and label gates around any actual spray.
- Preserve the duality: the same expert appears as a paid information source and a specialist; both surfaces must agree on price and bias.

## Where it appears

- **Guided Farm:** Crop health card with scouting findings and "Ask an agronomist"; consultant panel; brief composer; reply card with a "sells inputs" ribbon; action plan card linking to spray or fertilize; second-opinion flow; spray-day panel with PHI/REI.
- **Manual:** request_consultation form (specialist: agronomist, topic: crop); spray_field and apply_fertilizer forms; info-source directory entry `crop_consultant`; professional-fee ledger line.
- **AI cockpit:** the trace shows the agent writing a brief, waiting three days, weighing the conflict, optionally seeking a second opinion, and then choosing a gated spray or no action. A decision line records the conflict handling.

## Core loop

1. **Notice** - a crop card shows spots, yellowing, pests or a nutrient flag, plus growth stage.
2. **Scout** - open the crop panel and read the observed symptoms and the spray window.
3. **Consult** - write a brief, pay $150, and wait three days for the reply.
4. **Weigh** - read the suggestion with its confidence, bias and conflict badge; if it says "treat" but the consultant sells the product, prompt a second opinion.
5. **Act** - if treating, open spray or fertilize, check label, PHI/REI and cost, and confirm. Next: scout the response or record a no-action decision.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Crop card | Field | Symptoms, pest pressure, stage |
| Ask agronomist | Crop card / consultant panel | Brief (>= 12 chars), topic crop | Charges $150; queues a 3-day reply |
| Read reply | Reply card | - | Suggestion, confidence, bias, conflict |
| Get second opinion | Reply card | Brief | Another consult if budget allows |
| Spray field | Action plan | Product, rate, acres | Gated application with cost |
| Apply fertilizer | Action plan | Product, rate, acres | Nutrient change with cost |
| Change plan | Field plan | Plan | Updates the season plan |
| Investigate | Action plan | Field | Opens scouting detail |
| No action | Reply card | Reason (optional) | Records the decision |
| Cancel consult | Consult card | Confirmation | Standing adjustment; fee outcome stated |
| Write a brief | Brief composer | Crop and field prefilled pickers (name and stage, never ids); symptom checklist; brief 12-4000 characters with a counter; topic fixed to crop | "What the consultant sees" updates live; budget chips show 24 total / 6 with her; the $150 fee sits beside Submit |

## Screens and panels

- **Agronomist panel:** $150, 3-day reply, confidence meter and a prominent "May profit from recommendations" badge. Budget chips show consults used (24 total / 6 with her).
- **Brief composer:** crop and field prefilled, symptom checklist, free-text brief with a 12-character minimum, and a "What the consultant sees" summary.
- **Reply card:** suggestion chip, explanation, confidence, bias note, conflict ribbon, and buttons "Act", "Second opinion", "Dismiss".
- **Action plan card:** the concrete next step (spray, fertilize, scout, plan change) with expected cost and any label/PHI/REI gate.
- **Information-source entry:** the `crop_consultant` listing shows the same $150 price and the same bias disclosure, so the two surfaces don't contradict each other.
- **Spray-day panel:** product, rate, PHI, REI, weather window, pollinator warning and total cost.

## Feedback and consequences

- **Before the consult:** fee, lag, topic and conflict disclosure.
- **At the reply:** a notice on the inbox and a card with "advice only - your crop has not changed".
- **Before treatment:** label, PHI/REI, pollinator and cost preview.
- **After treatment:** crop state changes, the cost posts, and the journal ties the action back to the advice.
- **Conflict handling:** when the reply is low-confidence or conflict-flagged, the primary button is "Second opinion", not "Buy now".
- No path lets the $150 fee alone improve the crop.
- **In-dialog receipt:** the consult receipt states the fee, reply day, "advice only - your crop has not changed" and the conflict badge if flagged; the spray/fertilize receipt lists product, rate, acres, cost and PHI/REI dates. Both stay until dismissed, and the journal ties the treatment back to the advice.
- The spray-day panel shows the deal before Confirm (rate x acres, total, PHI/REI dates, weather window) - no cost is discovered after application.

## Progression and unlocks

- Unlocks with the first pest or nutrient symptom, or after the scouting tutorial.
- First task: scout, consult, and act or consciously decline.
- Later layers: multiple crops, PHI/REI planning, second opinions, and comparing the consultant's advice with your own scouting history.
- Complexity grows with crop variety and treatment options, not with hidden menus.

## Failure and recovery

- **Out-of-scope brief:** "The agronomist covers crop questions. Try the vet for animals or the nutritionist for feed." No charge.
- **Short brief / exhausted budget:** inline copy, no charge.
- **Conflict without second opinion:** the UI warns and offers the second-opinion path; it does not silently accept "treat".
- **PHI/REI block:** "This field can't be sprayed for another 4 days (PHI). Harvest is at risk." with the dates.
- **No cash:** the consult and spray buttons show the shortfall and the next way to raise cash.
- **Pending reply overdue:** the card stays visible with "still waiting", never a silent drop.
- Cancelling shows the standing and fee outcome first.

## Workers and automation

- The agronomist is a counterparty; standing appears in the consultant panel and Records directory.
- Sprayer capacity and staff still bind the real spray action; the crew panel shows who and what is free.
- The plan queue can chain "consult -> second opinion -> spray" with a preview, but each step keeps its own cost.
- In AI mode the agent may consult and act; the cockpit shows the conflict badge and whether a second opinion was sought, so a student can judge the model's choice.

## Accessibility and comfort

- The conflict badge uses an icon, text and a tooltip - never colour alone.
- Suggestion chips have plain-language definitions on focus.
- Forms keep crop/field required fields first and collapse advanced rate options.
- Money in dollars; rates with units; PHI/REI as dates plus day counts.
- Live-region announcement when the reply lands.
- Reduced motion removes drifting pest icons; the symptom list remains.
- At 360 px the consultant panel, reply card and spray-day panel stack with no horizontal overflow, and "Act"/"Second opinion" keep 44 px targets.
- Axe is clean for serious/critical; the conflict ribbon's text is part of the reply's accessible name, and the PHI/REI block is announced as text, not colour.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop symptom and knows a spray needs a label and a window.
- **Likely misconception:** "the consultant is neutral." She also sells inputs, so the conflict ribbon is shown before a "treat" suggestion is acted on.
- **First success:** scout, consult, and then either run a gated spray or record a no-action decision with a reason.
- **Teaching order:** read symptoms, write a useful brief, weigh advice with its bias, then act through the real tool.
- **Safe practice:** the reply card's "Second opinion" and "Dismiss" paths let a student practise judgment before any spray is booked.

## Usability risks

- **Acting on a conflicted "treat" suggestion** - prevention: a low-confidence or conflicted reply makes "Second opinion" the primary button; recovery: the action plan links to a gated spray with PHI/REI and cost.
- **Assuming the fee fixed the crop** - prevention: the reply card states "advice only - your crop has not changed"; recovery: the journal ties any change to the treatment, not the consult.
- **Spraying inside a PHI window** - prevention: the spray-day panel shows PHI and REI dates; recovery: the block names the dates and the harvest risk.
- **Letting the two surfaces disagree** - prevention: the information-source entry shows the same $150 price and bias disclosure as the consultant panel; recovery: differences are impossible by construction, and any mismatch is a defect.
- **A missing confidence or bias value shown as neutral** - prevention: with no confidence the card says "confidence not stated" instead of filling a green meter; recovery: the second-opinion path stays primary.
- **An unmeasured nutrient read as 0** - prevention: untested values read "not tested"; recovery: the panel offers a soil test and the reply names what was assumed.

## Emotional experience and pacing

- **Before:** uncertainty - something is eating the crop and the right response is unclear.
- **During:** healthy skepticism while reading advice that may be self-serving.
- **After:** justification when the treatment works, or satisfaction when declining was right.
- **Peak and ending:** the conflict ribbon appearing on a treat suggestion is the peak; the recorded decision is the ending. Remove the feeling of being sold to.

## Juice and feedback moments

- **Reply ready** (level 2): the card lands with a live-region notice and the conflict ribbon if flagged; reduced motion: static card; sound: soft bell, opt-in.
- **Second opinion chosen** (level 1): the new brief pre-fills and the budget chip decrements; reduced motion: same; sound: none.
- **Spray applied** (level 3): the field treatment shows and the symptom list updates; reduced motion: final symptom list; sound: sprayer hiss, opt-in.
- **PHI/REI block** (level 1): the block shows the dates and the harvest risk text; reduced motion: same; sound: none.

## Open questions

- Do students notice the conflict ribbon before clicking "treat", or only afterwards?
- Is $150 advice most useful early when symptoms are vague, or late when a decision is close?
- Should a conflicted reply ever be blocked outright rather than nudged toward a second opinion?

## Acceptance criteria

- [ ] A student can scout, consult and then either treat or decline, with the reason recorded.
- [ ] The reply never changes crop state, and the conflict of interest is visible before acting.
- [ ] A low-confidence or conflicted reply steers to a second opinion.
- [ ] Spray/fertilize shows label, PHI/REI, cost and a confirmation before applying.
- [ ] The fee posts once, and the treatment cost posts separately.
- [ ] The specialist and information-source surfaces show consistent price and bias.
- [ ] Out-of-scope and budget rejections charge nothing and name the right specialist.
- [ ] The pending consult and its due day are inspectable.
- [ ] The brief is bounded with a live counter, crop and field are pickers named by visible state, and the fee is beside Submit.
- [ ] The advice receipt says the crop did not change; the treatment receipt lists cost and PHI/REI; both stay in-dialog until dismissed.
- [ ] The spray-day panel shows rate x acres, total and PHI/REI dates before Confirm, and a block names the first legal date.
- [ ] An unmeasured nutrient or unstated confidence reads "not tested"/"not stated", never 0 or neutral.
- [ ] At 360 px there is no overflow, targets meet 44 px, the reply-to-spray path is keyboard-complete with Escape and focus return, and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Crop-pest dynamics, nutrient response, advice accuracy/bias and the effect of a treatment are engine-owned. The UX only makes them visible.
- The full label/chemical catalog and PHI/REI rules are core compliance systems; the UI reflects them.
- Whether the consultant's conflict should force a second opinion is a core rule question; the UX can strongly nudge but cannot change the rule.
