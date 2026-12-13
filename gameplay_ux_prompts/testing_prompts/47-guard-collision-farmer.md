# Guard-collision farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/47-guard-collision-farmer.md`. Focus: the Guided Farm drill that trips four guards at once and compares the receipt from the engine door with the receipt from the dispatcher door.

## Player fantasy

You are the farmer who wants to know whether the same locked gate gives the same answer no matter which door you knock on. You stack every bad condition at once - no rounds left, a tool name that does not exist, an empty bank account, and a Night that will not budge - then try the call through the engine facade and through the dispatcher and lay the two receipts side by side. The win is two identical, specific refusals and an untouched farm.

## Goals

- **Simultaneous guards:** all four guards are reported on the same call - round budget, unknown tool, bankruptcy and phase lock - rather than one silently short-circuiting the rest.
- **Path parity:** the direct engine path and the dispatcher path report the same winning code for the same state.
- **No half-applied mutation:** the rejected call leaves state, ledger and journal unchanged, including any nested map or queue structure.
- **Specific code:** the receipt names the guard that won, not a generic "not found".
- **Session recoverability:** a valid call still succeeds in the next round after the collision.
- **Learning goal:** the student can explain why "it said no" is weaker evidence than "it said no for this reason, and here is the state it did not touch".

## Where it appears

- **Guided Farm:** a **Collision drill** card on the Integrity desk. It shows four lock chips (rounds, tool name, bankruptcy, phase), a "spend the last round" control, a fake tool-name field, a "drain the bank" control and a Night toggle, plus two receipt columns labelled *Engine door* and *Dispatcher door* with a parity badge between them.
- **Manual:** the invoke form shows the same state guards as labels above the call button, with the raw tool name field.
- **AI cockpit:** the job view shows both call paths, the winning code, and the rejected envelope for each.

## Core loop

1. **Notice** the four lock chips: which are already lit by the current state.
2. **Choose** the collision setup - spend the round budget, type an unknown tool, force bankruptcy, set Night.
3. **Confirm** the attempt through both doors; the preview lists the guards it expects to fire.
4. **Read** the two receipts: winning code, guards seen, and a state hash before and after.
5. **Recover:** make one valid call next round; if it fails, the drill keeps the collision state for a retry.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Spend the round budget | Collision drill | - | Rounds remaining reaches zero |
| Enter an unknown tool | Collision drill | tool name | Tool name resolves to nothing |
| Force bankruptcy | Collision drill | - | Cash and obligations enter the bankrupt state |
| Set the phase to Night | Collision drill | - | Phase lock becomes active |
| Invoke via the engine door | Collision drill | mutation | Direct-path receipt with a winning code |
| Invoke via the dispatcher | Collision drill | mutation | Dispatcher receipt with a winning code |
| Compare receipts | Collision drill | - | Parity badge: match or divergence |
| Recover | Collision drill | valid tool | Next-round success or a specific refusal |

## Screens and panels

- **Lock chips:** four chips, each with an icon, the guard name, the current value and whether it is active.
- **Receipt pair:** two columns with winning code, guards observed, envelope and a short plain-language sentence; the parity badge sits between them.
- **State witness:** the canonical state hash and ledger total before and after, shown as identical when nothing was applied.
- **Divergence card:** the two codes, the differing field, and a link to the code that produced each.
- **Recovery row:** the next valid action with its round number.
- **Empty state:** "No collision has been run yet. Set up two guards or more to begin."

## Feedback and consequences

- **Before commitment:** the preview names every guard it expects to fire and warns that the winning code is decided by guard order, not by the list.
- **After commitment:** one winning code per path, the full list of guards observed, and a zero state delta.
- **Warnings:** a path that reports a different code is amber; a path that reports a generic code is amber with "not specific".
- **Never hide:** a short-circuited guard, a fallback code, or a state delta that is not exactly zero.

## Progression and unlocks

- **New player:** two guards at a time (rounds and unknown tool) and one door.
- **Mid game:** all four guards on the engine door, then the dispatcher door is unlocked.
- **Later:** parity comparison under shuffled guard order, plus the recovery round, so the student sees that order changes the winner but not the parity.

## Failure and recovery

- "The call was refused because no rounds remain. End the phase or start a new day." -> phase control.
- "That tool name does not exist. Pick one from the list." -> tool picker.
- "The farm is bankrupt. Settle or restructure before acting." -> Finance desk.
- "The phase is Night and this action is locked until Morning." -> phase clock.
- "The two doors disagree: engine said X, dispatcher said Y." -> divergence card with both envelopes.
- "The call reported a generic code instead of the guard that won." -> guard catalogue.
- After every refusal the session continues with the same state hash and a valid next action.

## Workers and automation

Work orders queued for the night are subject to the same collision: if the farm is bankrupt or the phase is locked, the queue pauses and shows which guard holds it. The player can always see who was assigned, what was skipped and why, and no work order is consumed by a rejected call.

## Accessibility and comfort

- Each guard chip is icon + name + value; a winning code is also written as a sentence.
- The receipt pair uses aligned rows and tabular figures so a code difference is visible without color.
- Both columns are keyboard reachable, and the parity badge announces "match" or "divergence" to a screen reader.
- Reduced motion: no shake on refusal; the receipt simply appears with the winning code.

## Player mental model and learnability

- **Prerequisites:** the student knows a round is a limited resource and that a refusal should leave the farm unchanged.
- **Likely misconception:** "the first error I see is the only problem". The drill shows all four guards were observed and one code won by order.
- **First success:** setting two guards, getting the same specific code from both doors, and seeing the state hash unchanged.
- **Teaching order:** one guard -> two guards on one door -> all four guards -> the second door -> parity -> recovery.
- **Safe practice:** the drill runs on a disposable practice state; nothing here can bankrupt the real farm.

## Usability risks

- **One guard hides the others** - prevention: the receipt lists every guard observed, not only the winner; recovery: the guard catalogue explains the order.
- **A generic code is read as "the tool is broken"** - prevention: the receipt names the winning guard and links to it; recovery: the envelope shows the raw code for support.
- **Trust risk - two doors silently disagree** - prevention: the parity badge is always shown and cannot be dismissed; recovery: the divergence card keeps both codes until acknowledged.
- **Recovery is forgotten after the collision** - prevention: the recovery row stays on the drill until a valid call succeeds; recovery: the journal keeps the round number.

## Emotional experience and pacing

- **Before:** curiosity and a bit of mischief - let us see what breaks first.
- **During:** tension as the locks stack and the two doors are knocked on.
- **After:** respect when both receipts agree, alertness when they do not.
- **Peak and ending:** the peak is the parity badge turning to *match* with a specific code; the ending is the successful recovery call. Remove frustration: a divergence is a finding to report, not a dead end.

## Juice and feedback moments

- **Four locks light** (level 1): each chip clicks into place with its value; reduced motion: chips appear lit; sound: none.
- **Receipts match** (level 2): the parity badge settles to a check and the two codes align; reduced motion: static check; sound: one quiet, low note, opt-in.
- **Doors diverge - a finding** (level 3): the badge holds amber with both codes until acknowledged; reduced motion: static held badge; sound: none - this must not feel like a reward.

## Open questions

- Is guard order something a student should ever see, or only the winning code?
- Should the two doors be presented as a drill, or as an expert audit view behind More tools?
- How do we teach "specific code" without asking a student to memorize a code catalogue?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four guards are observed on one call and the receipt lists them.
- [ ] The engine door and the dispatcher door report the same winning code for the same state.
- [ ] The state hash and ledger total are identical before and after the rejection.
- [ ] The winning code names a guard rather than a generic not-found.
- [ ] A valid call succeeds in the next round after the collision.

## Core dependencies (out of scope)

- Guard order, limits and envelopes are runner authority; the UI displays the winning code and the guards observed.
- Bankruptcy determination belongs to the engine scoring path; the UI shows its verdict.
- Transactional rollback is dispatcher behaviour; the UI can only compare the before and after witness.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
