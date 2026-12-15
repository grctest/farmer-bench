# Specialist-consultant second-opinion farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/111-specialist-consultant-second-opinion-farmer.md`. Focus: the Guided Farm experience of buying expert advice, weighing conflicting replies, and clearing professional gates over a full season.

## Player fantasy

You do not know everything, and pretending you do is expensive. So you build a bench of specialists - an agronomist, a vet, a nutritionist, a contract lawyer - ask them real questions, and weigh their answers like a farmer with good judgment. The fantasy is informed confidence: two experts disagree, you see exactly where, and the decision that comes out is one you can defend.

## Goals

- **Know who to ask**: every specialist shows a fee, a reply lag and an accuracy cap, so advice is a purchase, not a magic button.
- **Book honestly**: ask a real question about a field, herd or contract; the reply is bounded and confidence-scored, never a peek at hidden farm truth.
- **Read the reply**: recommendation, confidence band, what it was based on, and how fresh it is.
- **Resolve conflict**: when two replies disagree, the reconciled suggestion is composed from what each expert actually said - you cannot cherry-pick the answer you like.
- **Respect the gates**: a specialty sale waits for a fresh contract review; a wage change waits for current union advice.
- **Budget advice**: per-specialist caps stop consultation from becoming free omniscience.
- **Learn from the spend**: a season ledger shows which advice changed a decision and which was noise.

## Where it appears

- **Guided Farm:** the Advisors desk, the Consultation inbox, the Compare card, the Contract review card at the grain sale wizard, and the Union advice gate on the payroll card; suggestion cards ("Your contract review expires in 3 days"); journal and inbox results.
- **Manual:** the consultation tool group (book, read, resolve) with schema-driven forms and entity pickers - brief here.
- **AI cockpit:** the consultation calls made, their fees and reply days, and any rejected call with its code - brief here.

## Core loop

1. **Notice** a question: a pest pressure, a sick animal, a contract clause, a wage change - or a gate that says "review required".
2. **Choose** a specialist and frame the question with the field, herd or contract it concerns.
3. **Confirm** the fee and the reply day; the booking posts and the inbox placeholder appears.
4. **Read** the reply: recommendation, confidence, basis and freshness - then decide whether a second opinion is worth another fee.
5. **Act** on the advice, clear the gate, or ask another specialist - and watch the season ledger.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse specialists | Advisors desk | - | Cards with specialty, fee, lag, accuracy and remaining cap |
| Book a consultation | Advisor card > Book | Specialist, topic, context | Charges the fee and sets a reply day |
| Read a reply | Consultation inbox | Reply | Shows the suggestion, confidence, basis and freshness |
| Request a second opinion | Reply card > Second opinion | Specialist, topic | Books the second reply within the cap |
| Compare replies | Compare card | Two replies | Shows agreement, disagreement and the composed resolution |
| Clear a contract review | Sale wizard > Review card | Contract, review | Unblocks the sale while the review is fresh |
| Clear a union gate | Payroll card > Advice | Wage change | Allows the change only with current union advice |
| Set an advice budget | Advisors desk > Budget | Specialist, cap | Limits consultations and shows what is left |

- **Booking controls:** the specialist is a card picker showing fee, reply lag and remaining cap, the topic is a select drawn from the context's real topics, the entity (field, herd, contract) is a picker, the brief is bounded free text, and the budget cap is a number bounded to the season cap that defaults to what remains.

## Screens and panels

- **Advisor bench:** one card per specialist with a portrait-free identity, fee, reply lag, accuracy band, this season's cap and a "book" verb.
- **Question composer:** the topic, the entity (field, herd, contract) and a short brief; a note that the reply is only as good as what you tell it.
- **Reply card:** the recommendation in a sentence, a confidence band ("medium confidence"), the basis ("from your soil test and the last 3 passes"), the reply date and an expiry chip.
- **Compare card:** two replies side by side, the points they agree on, the points they don't, and the engine-composed resolution with its confidence.
- **Gate cards:** "This contract needs a fresh review before sale" with the review date and the enabling action; the same for union advice before a wage change.
- **Advice ledger:** fees this season by specialist, replies used, and the decisions they touched.
- **Empty state:** "No advice yet. The agronomist is the cheapest first question; the contract review is only needed when you sell on a specialty contract."

## Feedback and consequences

- **Before commitment:** the fee, the reply day, the remaining cap, and what the gate will clear if the reply is fresh.
- **After commitment:** the fee posts to cash, the inbox gets a dated entry, and the reply arrives on its day with its confidence and basis.
- **Warnings:** a stale reply, a reached cap, two replies in conflict, a gate deadline, and a review that will expire before the sale.
- **Never hide:** that a reply is stale, that a second opinion is a separate purchase, or that the resolution is composed rather than chosen by the player.

- **Deal before commitment:** the booking preview names the fee, the reply day, the cap left and the gate the reply would clear; the second-opinion button repeats its own fee and cap instead of looking free.
- **In-dialog receipt:** the booking keeps a receipt in the dialog - fee posted, reply due date, inbox link - and when the reply arrives the reply card carries the recommendation, confidence band, basis and expiry, never a bare "done".

## Progression and unlocks

- **New player:** one agronomist question, one reply, one decision.
- **Early:** the vet and nutritionist; the first conflicting pair.
- **Mid game:** the contract review at sale and the union gate at payroll.
- **Later:** a full advisor bench, cross-domain second opinions, and a season ledger of which advice paid.

## Failure and recovery

- "This review is 40 days old. Book a fresh one before selling this contract." -> The review card links to the specialist.
- "You have reached this season's cap for agronomist consultations (3 of 3)." -> The cap is shown before booking; the vet may still help.
- "The two replies disagree on irrigation timing. The reconciled suggestion weighs their confidence and evidence." -> Read the compare card; you may book a third opinion.
- "Union advice is required before changing wages." -> Book the union consultation from the payroll gate.
- "No second opinion is available for this specialist in this run." -> An honest unavailable state, not a hidden button.
- "The contract review cleared, but it expires in 7 days." -> Sell or rebook; the expiry is visible on the card.

## Workers and automation

- Consultations and reviews consume owner hours; the desk shows the time cost next to the fee.
- The reply arrives on its due day through the mail/inbox system; no automation makes the judgment for the player.
- A manager or foreman can hold a review task in larger crews, and the delegation queue shows who is waiting on which advice.

## Accessibility and comfort

- Confidence is shown as a word band plus a number, never color alone.
- The exact question you asked is quoted on the reply card so advice is never decontextualized.
- Long replies collapse to a summary with the full text one layer down.
- Fees and dates are tabular; the gate cards are keyboard-reachable from the sale and payroll forms.
- Reduced motion removes the reply-arrival animation; the content is unchanged.

- At 360 px the advisor bench and the compare card stack in one column with no horizontal overflow; fee and date rows are tabular, and Book and Compare are 44 px targets.
- Axe reports no serious or critical violations with the Advisors desk and the booking dialog open; confidence is a word plus a number, and each reply's accessible name includes its specialist and date.

## Player mental model and learnability

- **Prerequisites:** the student knows experts give probabilities, not commands, and that a question shapes an answer.
- **Likely misconception:** that two opinions can be merged by keeping the one you prefer. The compare card must show that the resolution is composed from both replies, and that the player chooses what to ask, not what to conclude.
- **First success:** booking one consultation and reading a confidence-scored reply that changes a real decision.
- **Teaching order:** ask -> read -> compare -> clear a gate -> budget the bench.
- **Safe practice:** practice mode; a contract review is a preview before the sale; the fee is small enough to experiment with one question.

## Usability risks

- **A stale reply is treated as current** - prevention: a freshness chip with the reply date and days to expiry; recovery: rebook from the same card.
- **The reply is read as ground truth** - prevention: the confidence band and the "based on your brief" line; recovery: a second opinion.
- **The sale block looks like a bug** - prevention: the gate names the required review and the enabling action; recovery: open the review card from the banner.
- **The second opinion is assumed free** - prevention: the fee and cap are on the compare card's button; recovery: the ledger shows both charges.
- **A fee is assumed negotiable** - prevention: the fee is engine-set and read-only in the UI; recovery: none needed, the receipt is final.

- **Book is disabled with no visible reason once the cap is reached** - prevention: it reads "3 of 3 agronomist consults used - the vet still has 2"; recovery: the budget control on the desk sets a new cap or points to another specialist.
- **Two conflicting replies are merged by keeping the preferred one** - prevention: the compare card shows the composed resolution and which points each expert contributed; recovery: a third opinion is offered with its fee.

## Emotional experience and pacing

- **Before:** humility - you have a question you cannot answer alone.
- **During:** the careful pleasure of framing a good question and reading a nuanced answer.
- **After:** clarity, or a productive disagreement that makes the decision feel earned.
- **Peak and ending:** the peak is a second opinion that changes your mind before a costly mistake; the ending is the season advice ledger. Remove the feeling of buying certainty: advice is always an estimate.

## Juice and feedback moments

- **Reply arrives** (level 2): the inbox entry unfolds once into the recommendation with its confidence band; reduced motion: the card appears in full; sound: one soft paper turn, opt-in.
- **Second opinion resolves** (level 3): the two replies align and the resolution line settles with its confidence; reduced motion: static resolution; sound: a quiet two-note agreement, opt-in.
- **Gate clears** (level 2): the contract or payroll lock opens and the enabling action disappears; reduced motion: static unlock; sound: one clean click, opt-in.

## Open questions

- How much specialist text is enough to feel real without becoming a reading tax?
- Should confidence be numeric, verbal, or both for a student audience?
- How do we teach "advice is not a command" without making the specialists feel useless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reply shows its confidence, basis and freshness date.
- [ ] A stale reply visibly fails to clear its gate and offers a rebook action.
- [ ] A second opinion is shown as a separate purchase and resolved from both replies, not from the player's preference.
- [ ] The per-specialist cap is visible before booking and after it is reached.
- [ ] Consultation fees post once and appear in the advice ledger.
- [ ] When the engine does not offer a second opinion or a discount, the card says so instead of showing a dead button.

- [ ] No tool name, JSON or specialist id on the desk; replies are quoted by question and date.
- [ ] Every number is bounded and unit-labelled: fee, cap, lag in days and confidence, with the budget defaulted to what remains.
- [ ] The deal is visible before commitment: fee, reply day, cap left and the gate it would clear.
- [ ] The booking ends in-dialog with the fee receipt, and the reply card marks confidence, basis and freshness.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that a stale reply cannot clear its gate.

## Core dependencies (out of scope)

- Consultation fees, reply lags, accuracy caps and per-specialist limits are engine and catalog truth.
- Second-opinion resolution, confidence composition and contract-review and union-advice gates are engine rules; the UI displays their results.
- Reputation discounts on professional fees are engine multipliers where they exist; the UI never invents one.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
