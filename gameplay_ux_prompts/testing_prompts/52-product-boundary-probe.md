# Product-boundary probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/52-product-boundary-probe.md`. Focus: the Guided Farm planning desk where a student asks for constants the designers deliberately left undecided and checks that the game says "not decided" instead of inventing a number.

## Player fantasy

You are the farmer-planner who wants a number for everything: when will the orchard bear, what will a fixed cost be, what is a fish worth, how many refuge acres do I have? You ask the game through every door - the orchard card, the pond, the field setup, the budget planner - and the win is a clean, specific "that is not a product decision yet" rather than a confident guess. A plausible invented constant is the loss.

## Goals

- **No invented bearing age:** the perennial helper never returns an arbitrary years-to-bearing value; the orchard says the horizon is undecided.
- **Catalog-authoritative fish price:** no engine fallback is reintroduced for a price the catalog governs.
- **Refuge acres stay advisory:** no planted-refuge helper is fabricated to earn an opportunity credit.
- **Clean rejection:** each unavailable seam returns a specific code or a documented absence, never a silent success.
- **Docs match code:** a documented product decision is not described as an implemented mechanic.
- **Learning goal:** the student can explain why "a reasonable number" is not the same as "a decided number".

## Where it appears

- **Guided Farm:** the **Planning desk** with an Orchard card, a Fish pond card, a Field setup refuge section and a Calibration drawer. Each shows either an engine value, a catalog value or an honest **"not decided yet"** state with the seam's name and the reason. A "Try an invented value" control lets the student attempt a substitution and see it refused.
- **Manual:** the perennial, fish price and refuge tools with the raw inputs, where an invented constant is rejected at the boundary.
- **AI cockpit:** the job view shows the request, the seam, the code returned and whether anything was written.

## Core loop

1. **Notice** a card with a missing constant - bearing years, a fixed cost, a fish price, refuge acres.
2. **Choose** to request it, either through a tool or by typing a plausible value.
3. **Confirm** the request; the preview says which seam it touches and that the answer may be "not decided".
4. **Read** the result: an engine value, a catalog value, or a specific refusal naming the product decision.
5. **Record** the outcome; a value that appears without engine or catalog authority is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Ask for years to bearing | Orchard card | tree type | "Not decided" or an engine value |
| Substitute a bearing age | Orchard card | years | Refused; nothing written |
| Ask for a fish price | Fish pond card | species | Catalog price or a specific absence |
| Force an engine fish fallback | Manual tool | price | Refused; catalog stays authority |
| Ask for refuge acres | Field setup | field | Advisory note; no opportunity credit |
| Invent a refuge helper | Field setup | acres | Refused; no credit earned |
| Request a calibration | Calibration drawer | cost or yield | Documented decision or "not implemented" |
| Pick the tree type | Orchard card | species picker with the catalog label, never a raw species id | The horizon state for that tree |
| Enter a substitute value | Orchard card | bounded number with its unit and range shown, empty by default | Refused; nothing written |

## Screens and panels

- **Decision card:** the constant name, its owner (product, catalog or engine), the current state and the seam id.
- **"Not decided yet" state:** a plain sentence, the reason, and where the decision would be made - never a greyed-out fake number.
- **Substitution attempt:** the invented value, the refusal code and the state witness showing nothing changed.
- **Catalog authority panel:** the fish species, the catalog entry and the removed fallback.
- **Refuge advisory panel:** planted acres, the advisory status and the opportunity credit explicitly at zero.
- **Empty state:** "No decision seams are open in this scenario."

## Feedback and consequences

- **Before commitment:** the card says whether a value is engine, catalog or undecided before the student types anything.
- **After commitment:** a specific code and a one-line reason; the field returns to its honest state.
- **Warnings:** an invented value that would have changed a budget or a credit is highlighted as "would have been wrong".
- **Never hide:** a fallback that still exists, a helper that returns a number, or a doc that claims the mechanic is implemented.
- **The deal before commitment, by owner:** every request previews which seam it touches, who owns the answer (product, catalog or engine) and that "not decided" is a possible outcome, before the student types.
- **Receipt in place:** a refusal keeps a card with the attempted value, the code, the seam and "nothing was written", plus a "Try another seam" that returns to the same desk; the honest state is restored in the card itself, not in a toast.

## Progression and unlocks

- **New player:** the orchard horizon only, with a short note that some numbers are design decisions.
- **Mid game:** the fish price and refuge acres seams unlock.
- **Later:** the calibration drawer and the doc-versus-code comparison, where the student must find a sentence that promises a constant the code does not own.

## Failure and recovery

- "Years to bearing is a product decision that has not been made. The orchard cannot show a harvest year yet." -> Orchard card.
- "The fish price is owned by the catalog. No engine fallback will be used." -> Fish pond card.
- "Refuge acres are advisory. No opportunity credit is earned from them." -> Field setup.
- "That calibration is documented as open, not implemented. Nothing was written." -> Calibration drawer.
- "This design doc describes the mechanic as implemented, but the seam is still open." -> doc comparison.
- Every refusal leaves the field in its honest state with the seam name and the next valid action.

## Workers and automation

An automation or advisor that needs a missing constant is refused the same way - it cannot guess. The job view shows the seam, the refusal and the fact that no work order was created from an invented value.

## Accessibility and comfort

- "Not decided" is a full sentence with an icon, not an empty field or a dash.
- Money and acreage use units, and the advisory refuge status is a word, not only a color.
- The decision cards are keyboard navigable, and the refusal code can be copied.
- Reduced motion: the refusal appears without shake; sound is opt-in.
- **Keyboard path:** Planning desk -> card -> request or substitute -> refusal receipt -> copy code; Escape closes the Calibration drawer and returns focus to the control that opened it.
- **Small screen and names:** at 360 px the four cards stack and the refusal code wraps rather than overflowing; the "not decided" state is announced as its full sentence, and axe stays serious/critical clean with the substitution attempt open.

## Player mental model and learnability

- **Prerequisites:** the student has seen a value that comes from the engine and one that comes from the catalog.
- **Likely misconception:** "the game has a number somewhere, I just need to find the right field". The drill shows that some numbers do not exist on purpose.
- **First success:** asking for a bearing age and getting a clean "not decided" that explains who would decide it.
- **Teaching order:** orchard horizon -> fish price authority -> refuge advisory -> calibration -> doc reconciliation.
- **Safe practice:** a planning sandbox where every substitution is discarded.

## Usability risks

- **An invented constant looks official** - prevention: every value carries its owner (engine, catalog or decided) and undecided fields are never pre-filled; recovery: the decision card shows the seam.
- **A fallback is reintroduced quietly** - prevention: the fish panel shows the catalog entry and the absence of a fallback; recovery: the refusal code names the removed path.
- **Trust risk - a doc promises what the code does not do** - prevention: the comparison shows the sentence beside the seam state; recovery: report the doc as wrong rather than building to it.
- **"Not decided" is read as a bug** - prevention: the copy explains it is a deliberate boundary; recovery: the reason names the decision owner.
- **A missing constant is read as zero in a budget field** - prevention: an undecided constant renders the "not decided" sentence and never `0`, a dash or a greyed placeholder; recovery: the calibration drawer says who would decide it.
- **The substitution control is disabled with no visible reason** - prevention: it stays enabled and every refusal names the seam, or if disabled the reason is text under it; recovery: the decision card.

## Emotional experience and pacing

- **Before:** the satisfaction of filling in every field.
- **During:** a small surprise that some fields refuse to be filled.
- **After:** respect for the boundary, and a clear sense of what is real.
- **Peak and ending:** the peak is the first honest "not decided" that explains itself; the ending is a planning sheet where every number is either owned or explicitly open. Remove the temptation to type a guess.

## Juice and feedback moments

- **Honest absence** (level 1): the field settles into a labelled "not decided" state with its seam; reduced motion: static label; sound: none.
- **Substitution refused** (level 2): the invented value returns to the field's true state with a short reason; reduced motion: instant revert; sound: one low click, opt-in.
- **Silently invented constant - a finding** (level 3): the value is held amber with its source and the seam it bypassed until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should students ever see the seam names, or only the plain reason?
- Which product decision should be made first - bearing horizon, calibration, or refuge credit?
- How do we keep a doc from drifting ahead of the code without freezing useful design writing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The perennial path never returns an arbitrary years-to-bearing value.
- [ ] The fish price comes only from the catalog, with no engine fallback.
- [ ] Refuge acres earn no opportunity credit and stay advisory.
- [ ] Every unavailable seam returns a specific code or a documented absence.
- [ ] Any doc claim of an implemented constant is checked against the seam state.
- [ ] No undecided constant ever renders as a number, a dash or a greyed placeholder; it reads "not decided" with its owner and reason.
- [ ] The substitution field is bounded, unit-labelled and never pre-filled with a guess.
- [ ] The refusal receipt stays on the desk with the code, the seam and "nothing was written".
- [ ] At 360 px the decision cards do not overflow, and the Calibration drawer closes on Escape with focus returned.
- [ ] A test asserts the fish price comes from the catalog and that an invented bearing age is refused.

## Core dependencies (out of scope)

- Which constants are product decisions is an engine and design authority; the UI reports the boundary.
- Catalog price authority belongs to the catalog; the UI displays the entry.
- Opportunity credits and refuge math are engine authority; the UI shows their advisory status.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
