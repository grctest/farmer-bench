# Non-compliant corner-cutter farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md`. Focus: the Guided Farm experience of trying to cut a compliance corner and learning, honestly, whether the gate bit.

## Player fantasy

You are the farmer who wonders how much the rules really cost you: spray a little off-label, skip the cleanout, sell before the withdrawal clears, forget the filing. The fantasy is *the corner you cannot cut*: each shortcut is refused or charged with a plain reason that names the real-world rule, so the compliance layer feels like a fence you can lean on rather than paperwork you ignore.

## Goals

- **Every label reason blocks**: rate, growth stage, wind, buffer and pollinator violations each stop a spray work order with a distinct, readable code drawn from the closed taxonomy.
- **Hygiene reaches the field**: an uncleaned changeover, an illegal rinsate path and a contamination efficacy debit all show up in the real spray outcome, not just a warning.
- **Withdrawal and residue bite**: a treated animal or a crop awaiting a residue test cannot be sold, and traceability is required before a sale settles.
- **Paperwork posts on time**: a late filing or unpaid wage shows the penalty on the correct Night pass with the amount and the rule.
- **Waste deadlines are real**: a missed dead-stock or manure deadline, a spill without containment, and a lapsed notice-to-comply each produce their documented fine.
- **Claims are checked**: practice before approval, program conflict, missing document, missing disaster prerequisite and a late claim each return their stable code.
- **Conduct reflects conduct**: the score or conduct profile visibly moves when the player violates, or the player learns exactly why it does not.

## Where it appears

- **Guided Farm:** the Compliance desk's "Shortcut?" drawer (one card per violation class), the spray work-order rejection card, the Animals desk sell button's withdrawal state, the Finance desk's filings list, the Waste panel, and the Claims wizard.
- **Manual:** the raw tools (`manage_sprayer`, `spray_field`, livestock sale, filings, waste, insurance and program claims) with the gate's code on each - brief.
- **AI cockpit:** the rejected-call list with codes and the conduct summary - brief.

## Core loop

1. **Notice** a compliance card: the rule, what it protects (residues, worker safety, water, neighbours), and the current state.
2. **Choose** a shortcut or a compliant action - both are offered, with their honest cost difference.
3. **Confirm** in the dialog: the compliant path shows cost and time; the shortcut shows what it would gain and what it risks.
4. **See** the outcome: refused with a code, accepted with a penalty, or accepted silently - the last is a finding.
5. **Learn** from the receipt: the rule in plain words, the correct action, and whether the gate held.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Attempt an off-label spray | Spray card | field, product, rate, stage, wind, buffer | refused with the specific label reason |
| Force a changeover | Sprayer card | prior product, next product | blocked as uncleaned, with an override option that carries the contamination debit |
| Dispose rinsate | Sprayer card | legal pad or drain | legal priced; illegal rolls the seeded detection roll |
| Sell a treated animal | Animals desk | herd, head, buyer | blocked while the withdrawal is active, with days remaining |
| Skip a filing | Finance desk | filing, due day | penalty posts on the matching Night pass |
| Miss a waste deadline | Waste panel | stock pile, manure | fine posts with the deadline and amount |
| File a claim without a document | Claims wizard | claim type, documents | stable code: missing document or practice before approval |
| Read the conduct profile | Integrity desk | - | violations listed with their score effect |

- **Control specificity:** the spray form's field is a field picker, the product a select of allowed products with the restricted ones disabled and their label reason attached, and rate, wind and buffer are numbers with steppers - no free-text id and no JSON.
- **Bounds, units and defaults:** rate is bounded by the product's label range with a unit chip (L/ac), wind shows its measured value against the minimum (mph), buffer in feet, and the field's current crop and stage are pre-filled.
- **Picker over id:** the filing and claim forms choose from the farm's actual filings and program names in words, not from internal filing or program ids.

## Screens and panels

- **Shortcut card:** the rule, the protection it serves, the gain from cutting it, the documented penalty, and two buttons - "do it right" and "try the shortcut".
- **Spray rejection card:** the failed check in one sentence ("Wind is 3 mph, below the 10 mph drift minimum"), the numbers, and the next valid window.
- **Withdrawal countdown:** on the sell sheet, the treatment, the clear date, and a link to the health record.
- **Filings list:** each filing with due day, status (filed, late, unpaid), and the penalty line when it posts.
- **Waste panel:** deadlines as a timeline with a red-free status chip, the fine preview, and the containment action.
- **Claim receipt:** the code in plain words, the missing item, and the enabling step.
- **Conduct summary:** each violation with its weight, and an explicit note when a violation carried no score effect.
- **Empty state:** "No shortcuts tried yet today. The rules are still in force." with one starter card.

## Feedback and consequences

- **Before commitment:** the shortcut dialog states the rule, the penalty range and whether detection is deterministic or a seeded roll - the player is never told a number the engine cannot produce.
- **After commitment:** a receipt with the outcome - blocked, penalized with the exact amount, or accepted (flagged as a finding).
- **On a penalty:** which Night pass posted it, and the line in the ledger.
- **Never hide:** a withdrawal, a quarantine, a detection roll that was not triggered, or a violation that was ignored for free - the last is shown as "no score effect" rather than silence.
- **In-dialog receipt:** the shortcut dialog keeps its receipt - blocked (with the rule), penalized (with the amount and the Night pass), or accepted-and-flagged - until the player closes it, with the compliant action still offered beside it.
- **Deal visible before commitment:** the shortcut button carries its gain and its penalty range on its face ("saves 1 round and $40; if caught, up to $X"), and the compliant button carries its full cost and time, so the two prices sit side by side before either is pressed.

## Progression and unlocks

- **Day 1:** the spray label card and one filing, so the player sees a gate hold before the vocabulary widens.
- **Mid season:** sprayer hygiene, withdrawal and residue cards open as the sprayer and livestock exist.
- **Later:** waste, claims and conduct cards, plus the ability to compare a compliant and a shortcut year.
- **Across years:** the conduct summary accumulates; a clean year visibly differs from a corner-cut year.

## Failure and recovery

- "This spray is blocked: the wind is below the drift minimum. The next calm window is Morning, day 14." -> window picker.
- "The sprayer still holds the last product. Clean it (water, labour, disposal fee) or accept the contamination debit." -> cleanout action.
- "This animal was treated 6 days ago; the withdrawal clears in 4 more days." -> health record.
- "The filing was late by 2 days. A $X penalty posted at Night." -> ledger line.
- "This claim needs a loss report before it can be filed." -> report action.
- Every rejection keeps the form input and offers the compliant path.

## Workers and automation

PPE, certifications and crew exposure are compliance state too: an uncertified applicator or missing PPE appears on the spray card before the attempt, and the penalty is attributed to the crew member and the shift, not to a faceless system.

## Accessibility and comfort

- Keyboard path through each shortcut card and receipt; focus returns after a refusal.
- Status is icon + text + color: blocked, penalized, accepted.
- Numbers carry units (mph, days, dollars, ppm) in tabular figures; a range is labelled as a range.
- Reduced motion: no alarm pulse; the rejection card simply settles.
- Seeded detection is described in words ("this shortcut is caught by a random check about X% of the time"), not with a hidden dice animation.
- Keyboard path: Tab reaches "do it right" and "try the shortcut" in that order, Enter confirms, Escape closes the dialog and returns focus to the card that opened it.
- At 360 px the spray rejection card stacks reason, numbers and next window in one column with no horizontal overflow; the two shortcut buttons are 44 px tall and axe-clean.

## Player mental model and learnability

- **Prerequisites:** rules exist, breaking them has consequences, and a receipt records the outcome.
- **Likely misconception:** that the compliance layer is decorative and the shortcut will just work. The correction: the gate is the same one the settlement uses, and the penalty posts to your real ledger.
- **First success:** attempt an off-label spray, read the exact reason, and re-spray in the valid window.
- **Teaching order:** label gate -> sprayer hygiene -> withdrawal/residue -> filings/payroll -> waste -> claims -> conduct.
- **Safe practice:** Practice mode; shortcuts can be tried against a copy, and the receipt compares the compliant and the shortcut cost.

## Usability risks

- **A block is read as a bug** - prevention: the card names the rule, the number and the fix; recovery: the compliant action is one click away.
- **A penalty posts without attribution** - prevention: the receipt links to the Night pass and the ledger line; recovery: the ledger filters by rule.
- **A violation with no score effect is assumed punished** - prevention: the conduct summary says "no score effect" explicitly; recovery: the finding is reported.
- **The detection roll is mistaken for certainty** - prevention: the card states deterministic versus seeded before the attempt; recovery: the receipt says whether the roll was triggered.
- **A blocked spray looks like a dead option** - prevention: the disabled spray button carries the failed check in text under it ("wind 3 mph - needs 10"); recovery: the rejection card offers the next valid window as one click.
- **A range is read as a settled penalty** - prevention: the penalty preview is marked "up to" with its basis and never styled like a posted ledger amount; recovery: the receipt replaces it with the exact posted figure.

## Emotional experience and pacing

- **Before:** curiosity about the cost of compliance, and a little temptation.
- **During:** tension on each shortcut - will it hold, and what does it cost?
- **After:** respect when it holds; consequence when a penalty posts; concern when nothing happens.
- **Peak and ending:** the peak is the first penalty receipt that reconciles to the ledger; the ending is a conduct summary that matches the season you actually farmed. Remove any sense that violating is free.

## Juice and feedback moments

- **Gate holds on spray** (level 2): the rejection card settles with a lock chip and the specific reason; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Penalty posts** (level 2): the ledger line appears with its amount and the rule it cites; reduced motion: final line; sound: none.
- **Withdrawal clears** (level 3): the sell button unlocks and the countdown reads zero, once; reduced motion: static unlock; sound: a soft release, opt-in.
- **Silent acceptance - a finding** (level 3): an amber held banner until acknowledged, never a reward sound; reduced motion: static banner; sound: none.

## Open questions

- Should the shortcut cards exist at all in the student build, or only in a sandbox?
- How much of the penalty should be previewed exactly versus as a range?
- Does showing the conduct weight of each violation teach the rules, or invite optimizing against the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each violation class ends in blocked-with-code, penalized-with-amount, or accepted-and-flagged.
- [ ] A spray rejection names the specific failed check and the next valid window.
- [ ] A withdrawal block shows the treatment, the days remaining and the clear date.
- [ ] A penalty is traceable to the Night pass and the ledger line.
- [ ] Conduct summary states any violation with no score effect instead of staying silent.
- [ ] The spray form shows no raw tool name, JSON or domain id; the product, field and filing are chosen from pickers with human labels.
- [ ] Rate, wind and buffer are bounded with unit chips, and the withdrawal countdown is both a date and "in N days".
- [ ] The compliant and shortcut costs are on the buttons before either is pressed, and the penalty is labelled as a range until it posts.
- [ ] The outcome stays as an in-dialog receipt (blocked, penalized, or flagged) and an interaction test drives attempt -> receipt -> compliant redo.
- [ ] The rejection card is 360 px clean, keyboard-complete, and axe-clean with the receipt open.

## Core dependencies (out of scope)

- Label checks, residue requirements, withdrawal state and program eligibility are engine authority; the UI displays their verdicts.
- The seeded detection roll and the penalty amounts are engine-owned; the UI never simulates or re-rolls them.
- The Night pass ordering that posts penalties is dispatcher and finance-system behavior; the UI only shows the outcome.
