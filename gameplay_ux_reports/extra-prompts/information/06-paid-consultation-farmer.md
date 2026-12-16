# Paid-consultation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/06-paid-consultation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Specialist replies appear in the Advice inbox with fee, confidence, brief quality, conflict disclosure and an action button, but there is no specialist directory, no cap meter, no scope stamp, and a request is made through a generic tool form where the specialist id and the sub-action are typed by hand.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/06-paid-consultation-farmer.e2e.ts` · 12 expected · 0 unexpected · 0 flaky · 198 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every specialist card shows the fee, the reply time and the cap left | gap holds | gap: there is no specialist directory - specialists appear only as reply rows, so fee, reply nights and cap left are never shown together; PC-05 adds that the vet's effective fee can differ from the published menu price [assertion: Error: expect(locator).toBeVisible() failed] |
| A reply arrives only after the promised nights and carries a scope stamp | gap holds | gap: a consult reply shows its reply timing and confidence, but no promised-nights countdown before arrival and no scope stamp on the reply [assertion: Error: expect(locator).toBeVisible() failed] |
| The per-specialist cap visibly blocks a request with a plain reason | gap holds | gap: no cap meter is rendered and no request control exists to block - the cap is not part of this desk at all, and PC-01 shows the published per-specialist counters count lifetime requests while enforcement counts the current year [assertion: Error: expect(locator).toBeVisible() failed] |
| A reply suggestion is applied only through a normal action preview | gap holds | gap: a suggestion is one badge with no apply control and no receipt records an applied suggestion; "Act on this" only opens the enabling action [assertion: Error: expect(locator).toBeVisible() failed] |
| No specialist id, field id or raw tool name appears in the directory, letter or reply;… | gap holds | gap: the reply card falls back to the raw specialist id as its name and prints the raw enabling tool as "Next: <tool_name>", and the second-opinion row joins raw source ids; PC-03 shows ids can also collide after a cancellation [assertion: Error: expect(locator).toBeVisible() failed] |
| The fee and reply day are shown with units and the cap left is visible before Confirm;… | gap holds | gap: no request letter dialog exists with a bounded question, domain hint, reply day and cap left before Confirm [assertion: Error: expect(locator).toBeVisible() failed] |
| The sent letter's receipt repeats fee, cash after and reply day, and the cap meter… | gap holds | gap: a consult reply is read-only - there is no sent-letter receipt with fee, cash after and reply day, and no cap meter to lose a stamp [assertion: Error: expect(locator).toBeVisible() failed] |
| An out-of-domain or capped request is refused with a plain reason before any fee is… | gap holds | gap: there is no request form to refuse - no domain check and no cap check runs before a fee [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the directory and letter have no horizontal overflow, targets are 44 px, and… | gap holds | gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no specialist directory or letter dialog exists [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Every specialist card shows the fee, reply time and remaining requests before the player commits.
- The fee is a real cash outlay, itemised in the letter receipt.
- A reply arrives only after the promised nights, with an "in transit" state in between.
- The reply carries the specialist's domain scope stamp and does not answer outside it.
- The per-specialist cap is visible and blocks a request with a plain reason.
- The reply suggests actions in a closed vocabulary, each linkable to a real decision.
- A specialist directory, a request letter dialog, a pending-replies card, a reply letter and a cap meter.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist directory with domain, fee, reply time, cap | no | no | no | Only a generic quick action; no directory component |
| Reply card with specialist, topic, fee, confidence | yes | partial | partial | `info-desk.tsx:256-368`; test `info-desk.test.ts:87-113` |
| Conflict disclosure | yes | partial | no | `info-desk.tsx:339-346`; `engine/consultation.ts:461-520` |
| Reply timing and "in transit" state | partial | partial | no | `info-desk.tsx:268-277`, `287-297` |
| Cap meter (used / max / per specialist) | no | no | no | Fields exist on alerts (`observe.ts:2048-2062`) but `consultReplies` drops them (`info-desk.tsx:174-234`) |
| Scope stamp on the reply | no | no | no | Topic badge only (`info-desk.tsx:284-286`) |
| Suggestions in a closed vocabulary | partial | partial | no | One `suggestion` badge (`info-desk.tsx:298-300`) |
| Apply a suggestion through a normal preview | partial | partial | no | "Act on this" opens the enabling action (`info-desk.tsx:347-365`) |
| Request preview (fee, cash after, reply day, cap) | partial | partial | no | Dry-run receipt only; no deal line in `action-summary.ts` |
| Late-reply badge | no | no | no | No promised-versus-actual comparison |
| Pending replies card | partial | partial | no | Awaiting-reply rows inside the inbox |
| Empty / unavailable states | partial | no | no | `info-desk.tsx:1800-1804`, `303-338` |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

- There is no specialist directory. `SPECIALISTS` (`engine/consultation.ts:35-86`) is engine-only, and the player meets a specialist only through a generic quick action whose name comes from the tool list.
- The request form is the generated specialist form for `manage_consultation` (`action-catalog.ts:2657-2680`). `specialistId`, `topic` and `brief` are free-text fields with no options, and the `action` sub-verb (`request`, `status`, `cancel`, `apply_advice`, `resolve_second_opinion`) is itself an input the player must type (`tools/registry/consultation.ts:41-135`; no curated hints in `action-fields.ts`).
- The cap meter is missing even though the reply alerts can carry `used`, `max`, `perSpecialist` and `maxPerSpecialist` (`observe.ts:2048-2062`); `consultReplies` reads only fee, confidence, brief quality, suggestion and second opinion (`info-desk.tsx:174-234`).
- No scope stamp: the reply shows a topic badge (`info-desk.tsx:284-286`) but never the specialist's domain or "the answer stays within this domain". `SPECIALIST_TOPICS` exists in the engine (`engine/consultation.ts:141-160`).
- The reply card prints `row.specialistId` when no label is published (`info-desk.tsx:282`), the "Reply kind" row says "advice or procedure: not published" (`info-desk.tsx:320-321`), and a missing enabling action prints the raw tool name "Next: scout_field" (`info-desk.tsx:347-353`; asserted in `info-desk.test.ts:111`).
- The second-opinion row prints raw source ids joined by commas (`info-desk.tsx:322-331`).
- No deal block for the request: `action-summary.ts:470-487` has no consultation case, so fee, cash after, reply day and cap appear only after Review as raw receipt rows (`outcome-banner.tsx:595-608`).
- No late-reply badge and no cancel-with-refund surface in the UI, although `manage_consultation` supports `cancel` with a full refund before arrival (`tools/registry/consultation.ts:290-310`; `engine/consultation.ts:1544-1600`).
- Pending replies are mixed into the Advice inbox rather than a dedicated in-transit card with nights remaining and a track action.
- The reply's suggestions are a single badge; there is no list of up to three suggestions with per-suggestion apply buttons.
- The fee is shown as "$150.00 charged at request" (`info-desk.tsx:304-309`) - good - but the journal and cash line do not itemise consultations.

## Proposed UX

- **Specialist directory** in More tools → Info (or its own "Advisors" card at the top of the Info desk): one card per expert with a portrait, domain words ("soils and irrigation"), a fee tag, a reply-night chip ("reply in 3 nights") and a cap meter rendered as stamps plus "2 of 3 left this season".
- **Request letter dialog:** pick a specialist card (grouped by domain), pick a field, choose a topic from the specialist's topics, and write a bounded brief with a domain hint and a character count. Above Confirm: "Question: ... · Domain: soils and irrigation · Fee $150.00 · Cash after $850.00 · Reply day 14 · Cap 2 of 3 left". Confirm and pay is the only commit.
- **Pending replies card:** one letter per request - "sent day 12 · reply day 14 · 1 night remaining" - with a "Track it" action and a "Cancel before reply (full refund)" action while in transit.
- **Reply letter:** the answer in plain language, a scope stamp at the top ("within soils and irrigation"), a confidence and age line, the fee receipt, and up to three suggestions, each with its own Apply button that opens the normal action preview.
- **Cap meter:** stamps on the card and in the dialog; a refusal reads "2 of 3 consultations with Dr. Vale used this season - resets next season", with another specialist offered.
- **Receipt:** after sending, a line "Sent a soils question to Dr. Vale: $150.00, reply expected day 14", and the cap loses one stamp; after cancelling, "Cancelled - $150.00 refunded".
- **Primary flow:** directory → specialist card → draft → Confirm and pay → pending inbox → reply → apply one suggestion through the normal preview.
- **Empty state:** "No replies pending. Specialists answer in 1-3 nights - browse the directory to send a question." **Unavailable state:** "Fee unavailable - request disabled" unless the engine really says the request is free.

## Data and server needs

- Project the specialist catalog (label, domain, topics, fee, lag, accuracy, bias, conflict) into `desks.information` or a new `desks.advisors` slice; `manage_consultation` status already returns it (`tools/registry/consultation.ts:199-236`).
- Read the cap fields (`used`, `max`, `perSpecialist`, `maxPerSpecialist`) from the reply alerts (`observe.ts:2048-2062`) or from the consultation budget in the status data.
- Publish a scope stamp or domain string on the reply, and a late flag comparing `arrivalDay` with the actual arrival.
- Publish the suggestion list (not one badge) and the action each suggestion enables.
- Replace raw ids in the reply alert with display names, or keep ids only in the evidence drawer.
- No new Elysia route is needed if the desk slice grows; otherwise a read-only `GET /sessions/:id/consultations` mirroring status.

## Accessibility

- The cap meter is read as "2 of 3 consultations left", not as filled dots alone.
- Scope stamps are text with an icon, never colour alone.
- The fee is tabular currency; the reply day uses the same day format as the calendar.
- Reduced motion: the letter does not fly in; it appears in the inbox.
- The directory, letter and reply are keyboard navigable, and the reply returns focus to its envelope.
- "Cap" is explained once as "the most times you can ask this specialist in one season".
- At 360 px the directory cards and letter stack in one column; cap stamps and Confirm are 44 px targets; axe must be clean with the letter dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows experts cost money, take time and have specialties.
- **Likely misconception:** "A paid expert knows everything instantly." The request dialog states the wait and the scope before the fee.
- **First success:** sending one request and reading a scoped reply a night later.
- **Teaching order:** who the specialist is → what they cost → how long they take → what they will answer → how many times → what to do with the answer.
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
- The specialist catalog must be projected to the dashboard before a directory can exist; the reply's scope stamp and late flag also need engine fields.
