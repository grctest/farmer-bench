# Paid-consultation farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/06-paid-consultation-farmer.md`. Focus: the Guided Farm experience of hiring a specialist, paying a fair fee, waiting the promised nights for a scoped answer, and never being able to spam the same expert past their limit.

## Player fantasy

You are sitting at the kitchen table with a letter half-written to a specialist you cannot quite afford. You want to know the fee before you send it, know how many nights the reply will take, get an answer that stays inside the expert's lane, and be told honestly when that expert has no more time for you this season. No free omniscience, no mystery charges.

## Goals

- **Know the price:** every specialist card shows the fee, the reply time and the remaining requests before the player commits.
- **Pay for what you get:** the fee is a real cash outlay, itemised in the letter receipt.
- **Wait honestly:** a reply arrives only after the promised nights, with a visible "in transit" state in between.
- **Stay in scope:** the reply is marked with the specialist's domain and does not answer outside it.
- **Respect the cap:** the per-specialist limit is visible and blocks a request with a plain reason.
- **Learn from the answer:** the reply suggests actions in a closed vocabulary, each linkable to a real decision.

## Where it appears

- **Guided Farm:** the More Tools specialist directory, the request letter dialog, the pending-replies inbox card and the reply letter with its scope stamp.
- **Manual:** the consultation request form with a specialist picker and a domain filter - brief.
- **AI cockpit:** the request call, the fee debit, the nights elapsed and the delivered reply - brief.

## Core loop

1. **Notice** the specialist directory in More Tools: three experts, each with a domain.
2. **Read** a card: fee, reply nights, requests left this season.
3. **Draft** a request and see the question you are asking, the fee and the expected reply day.
4. **Confirm** the request and watch the fee leave the account.
5. **Wait** through the promised nights; the inbox shows the letter in transit.
6. **Read** the reply, check its scope stamp, and apply one suggestion to a real field decision.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse specialists | More Tools | - | Cards with domain, fee, reply time and cap left |
| Draft a request | Specialist card | Question, field | Shows the fee, reply day and scope preview |
| Confirm and pay | Request dialog | Cash | Debits the fee and queues the letter |
| Track a reply | Pending inbox | Letter | Shows nights elapsed and expected delivery |
| Read a reply | Inbox | Letter | Opens the answer with its scope stamp and suggestions |
| Apply a suggestion | Reply letter | Field, action | Queues the suggested work order for confirmation |

- **Control specificity:** the specialist is a card picker grouped by domain and the field is a field picker; the question is a bounded textarea carrying a topic hint from the specialist's domain rather than a free-form identifier.
- **Bounds, units, defaults:** the fee is display-only with a currency unit, the reply day uses the calendar's day format, and the draft defaults to the domain topic and to the field the player came from, when there is one.
- **Picker over id:** specialists are chosen by portrait, domain words and cap meter, and fields by name and crop, so no specialist or field id is ever typed.

## Screens and panels

- **Specialist directory:** one card per expert with a portrait, domain words ("soils and irrigation"), a fee tag, a reply-night chip and a cap meter ("2 of 3 left").
- **Request letter dialog:** the question, the chosen field, the fee, the expected reply day and a line "the answer will stay within this specialist's domain".
- **Pending replies:** a letter icon per request with "sent day 12, reply day 14" and a nights-remaining count.
- **Reply letter:** the answer in plain language, a scope stamp ("within soils and irrigation"), a confidence and age line, and up to three suggestions with apply buttons.
- **Cap meter:** a small row of stamps on the specialist card; filled stamps are used requests.
- **Empty state:** "No replies pending. Specialists answer in 1-3 nights - browse the directory to send a question."
- **Unavailable state:** "This specialist has no fee published. The request is free." only when the engine actually says so; otherwise "Fee unavailable - request disabled."

## Feedback and consequences

- **Before commitment:** the letter shows the fee, the cash after sending, the reply day and the cap left.
- **After commitment:** a journal line "Sent a soils question to Dr. Vale: $80, reply expected day 14", and the cap meter loses one stamp.
- **Warnings:** "This request would use your last consultation with this specialist" and "Cash after the fee would fall below the season reserve".
- **Never hide:** the fee, the reply day, the cap, the scope stamp or the fact that a suggestion is advice rather than a settled action.
- **In-dialog receipt:** the sent letter keeps a receipt - specialist, question, fee charged, cash after, reply day - with a "Track it" action, and the reply letter's receipt records the applied suggestion.
- **The deal is visible before commitment:** the draft shows the question, the domain scope line, the fee, cash after, reply day and cap left in one block before Confirm and pay.

## Progression and unlocks

- **New player:** one specialist with a short reply time, so the wait is one night.
- **Early:** the cap meter appears; a second specialist with a different domain joins.
- **Mid:** replies start suggesting multi-step actions, and the player compares scopes.
- **Later:** the directory shows the whole season's consultation history on each card.

## Failure and recovery

- "Not enough cash for this consultation." -> the shortfall is shown and the letter stays drafted.
- "Dr. Vale has no consultations left this season." -> the cap meter is explained and a different specialist is suggested.
- "The reply is late. It was promised day 14, it is day 15." -> a late badge on the envelope, with the fee still charged and stated.
- "This question is outside the specialist's domain." -> the dialog asks the player to rephrase or pick another expert.
- Every failed request leaves the cash and the cap untouched.

## Workers and automation

- The specialist is not crew and cannot be assigned to farm work; only the player sends and reads the letters.
- A courier may carry the reply; the pending card names the nights in transit.
- An automation may remind the player that a reply is due, but never sends a request or applies a suggestion without confirmation.

## Accessibility and comfort

- The cap meter is read as "2 of 3 consultations left", not as filled dots alone.
- Scope stamps are text with an icon, never colour alone.
- The fee is tabular currency; the reply day uses the same day format as the calendar.
- Reduced motion: the letter does not fly in; it appears in the inbox.
- The directory, letter and reply are keyboard navigable, and the reply returns focus to its envelope.
- "Cap" is explained once as "the most times you can ask this specialist in one season".
- Keyboard path: directory -> specialist card -> draft -> Confirm and pay -> pending inbox -> reply; Escape closes the letter with a discard guard when the question changed, and focus returns to the card.
- At 360 px the directory cards and letter stack in one column with no horizontal overflow; cap stamps and Confirm are 44 px targets; axe reports no serious or critical violations with the letter dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows experts cost money, take time and have specialties.
- **Likely misconception:** "A paid expert knows everything instantly." The request dialog states the wait and the scope before the fee.
- **First success:** sending one request and reading a scoped reply a night later.
- **Teaching order:** who the specialist is -> what they cost -> how long they take -> what they will answer -> how many times -> what to do with the answer.
- **Safe practice:** Practice mode with a free first consultation and a two-night wait compressed into one.

## Usability risks

- **The fee is charged without a clear receipt** - prevention: the letter previews the fee and the journal repeats it; recovery: the balance sheet itemises consultations.
- **A reply reads as omniscient** - prevention: the scope stamp sits at the top of the letter and out-of-scope suggestions are absent; recovery: the player can ask a different specialist.
- **The cap is discovered only on refusal** - prevention: the cap meter is on the card and in the dialog; recovery: the refusal names the reset season and another expert.
- **Trust risk: a suggestion is mistaken for a guaranteed outcome** - prevention: suggestions are labelled advice with a confidence line; recovery: applying one goes through the normal action preview.
- **The fee is charged for a request the specialist cannot answer** - prevention: the scope line names the domain and the dialog refuses out-of-domain questions before payment; recovery: the player can rephrase or choose another specialist without a charge.
- **The cap is read as remaining cash or a rating** - prevention: the meter reads "2 of 3 consultations left" in words with the reset season; recovery: a refusal names the season reset and another expert.

## Emotional experience and pacing

- **Before:** the hopeful hesitation of spending money on advice.
- **During:** the pleasant wait - checking the inbox, watching the nights count down.
- **After:** either a useful, clearly-scoped answer or a fair explanation of why it was thin.
- **Peak and ending:** the peak is opening a reply that reframes a field decision; the ending is a specialist card whose stamps show a relationship, not a vending machine.

## Juice and feedback moments

- **Letter sent** (level 1): the envelope slides into the pending slot with the fee stamp; reduced motion: it appears; sound: none.
- **Reply arrives** (level 2): the envelope opens with the specialist's crest and the scope stamp; reduced motion: static letter; sound: a single chime, opt-in.
- **Suggestion applied** (level 2): the field card gains a small "consulted" tag; reduced motion: tag appears; sound: none.

## Open questions

- Is one night per reply the right wait, or should distance from the farm matter?
- Do students understand "domain scope" from a stamp, or do they need a sentence?
- Should the cap reset at a season boundary or a rolling window?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every specialist card shows the fee, the reply time and the cap left.
- [ ] A reply arrives only after the promised nights and carries a scope stamp.
- [ ] The per-specialist cap visibly blocks a request with a plain reason.
- [ ] A reply suggestion is applied only through a normal action preview.
- [ ] No specialist id, field id or raw tool name appears in the directory, letter or reply; the scope stamp is words.
- [ ] The fee and reply day are shown with units and the cap left is visible before Confirm; the question is bounded with a domain hint.
- [ ] The sent letter's receipt repeats fee, cash after and reply day, and the cap meter loses one stamp.
- [ ] An out-of-domain or capped request is refused with a plain reason before any fee is charged.
- [ ] At 360 px the directory and letter have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Fees, reply latency, specialist scopes, caps and the suggestion vocabulary are engine-owned; the UI displays the published values and never invents a reply.
- The cash debit is engine settlement; the UI shows the receipt and does not compute its own fee.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
