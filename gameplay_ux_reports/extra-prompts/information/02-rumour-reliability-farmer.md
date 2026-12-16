# Rumour-reliability farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/02-rumour-reliability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Town board already ranks rumours by a published reliability band with a word, dots and a percentage, names the speaker and age, and shows events and knowledge flags, but there is no measured track record, no confirm/contradict action, and a knowledge flag cannot change a field risk or a work order.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/02-rumour-reliability-farmer.e2e.ts` · 8 expected · 4 unexpected · 0 flaky · 96 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every rumour row shows its speaker, reliability tag and age | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().getByText('Town board') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).fi… (artifact: ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--a2fe1-er-reliability-tag-and-age-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--a2fe1-er-reliability-tag-and-age-/error-context.md) |
| Attending an event grants a flag that is visible on the shelf and changes a risk or… | UNEXPECTED FAIL | Error: the event card names the phase it needs · expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().locator('li').filter({ hasText: /Grants/ }).first().getByText(/morning\|afternoon\|evening/) · Expected: visible (artifact: ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--6a081--work-order-recommendation-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--6a081--work-order-recommendation-/error-context.md) |
| A rumour's outcome (confirmed or contradicted) updates the speaker's track record | gap holds | gap: no rumour-outcome tool exists - every town-board row publishes trackRecord 'not-recorded' and the board has no confirmed/contradicted control [assertion: Error: expect(locator).toBeVisible() failed] |
| No screen shows a hidden wildlife or pest draw behind a rumour | verified | passed end to end |
| No speaker, rumour, flag or event id appears on a player surface; cards read by name,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().getByText(/It is a rumour, not a quote/).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--83838-read-by-name-claim-and-tag-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--83838-read-by-name-claim-and-tag-/error-context.md) |
| The event's evening and cash cost are unit-labelled and previewed before attendance,… | UNEXPECTED FAIL | Error: the event card names the phase the hours and fee buy · expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().locator('li').filter({ hasText: /Grants/ }).first().getByText(/morning\|afternoon\|evening/) · Expected: visible (artifact: ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--3c776-rs-in-a-receipt-afterwards-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/extra-prompts-information--3c776-rs-in-a-receipt-afterwards-/error-context.md) |
| A flag's field picker offers only fields the flag affects and says why the others are… | gap holds | gap: RR-01 - the knowledge-flag shelf is a read-only list with no field picker, and adjustedRiskRate is only read by advice fidelity, so no field can be offered or greyed with a reason [assertion: Error: expect(locator).toBeVisible() failed] |
| A speaker without a track record, and a rumour without a truth rate, show honest states… | verified | passed end to end |
| At 360 px the board and event dialog have no horizontal overflow, targets are 44 px,… | gap holds | gap: the board, shelf and event cards render 26-32 px controls, below the 44 px target, and no event dialog can be opened to measure [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Every rumour row shows its speaker, reliability tag and age` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().getByText('Town board') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).fi….
- **New truth** - `Attending an event grants a flag that is visible on the shelf and changes a risk or…` fails before its gap marker: Error: the event card names the phase it needs · expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().locator('li').filter({ hasText: /Grants/ }).first().getByText(/morning|afternoon|evening/) · Expected: visible.
- **New truth** - `No speaker, rumour, flag or event id appears on a player surface; cards read by name,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().getByText(/It is a rumour, not a quote/).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `The event's evening and cash cost are unit-labelled and previewed before attendance,…` fails before its gap marker: Error: the event card names the phase the hours and fee buy · expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Town board' }).first().locator('li').filter({ hasText: /Grants/ }).first().getByText(/morning|afternoon|evening/) · Expected: visible.



### Notes

- 2 tests share one strict-mode cause: `getByText(/morning|afternoon|evening/)` in the Grants event row matches both the outline badge `afternoon` (`getByText('afternoon', { exact: true })`) and the destructive badge `cannot attend: needs the afternoon phase - this session is in morning`.
- 1 test: strict-mode ambiguity on `getByText('Town board')` - it matches the card title `<div data-slot="card-title" class="font-heading text-base font-medium">Town board</div>` and the paragraph `<p class="text-xs text-muted-foreground">The whole town board is one voice today (Neighbou…</p>`.
- 1 test: text missing - the Town board rumour rows end in `hit rate not published` but no element matches `/It is a rumour, not a quote/` (20 s timeout, `element(s) not found`).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Every rumour row shows who said it, its reliability tag and its age.
- The trust signal is readable and visibly affects how the board ranks rumours.
- Attending an event grants a knowledge flag the player can see and use.
- A flag changes a risk rate or a work-order recommendation, not just a badge.
- Events cost an evening, sometimes cash, and the trade-off is clear before going.
- After a rumour is confirmed or contradicted, the tag's track record is visible so the player learns to discount.
- A town board of cards, an event calendar, a flag shelf and a field risk card with "because you know..." notes.
- Empty and unavailable states that stay honest about missing track records.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rumour row with speaker, tag, reliability and age | yes | partial | partial | `info-desk.tsx:782-864`; raw form `get_information` |
| Reliability as word plus icon plus number | yes | no | no | `info-desk.tsx:597-607`, `803-814` |
| Ranking driven by the trust signal | yes | no | no | `info-desk.tsx:730-736` |
| Measured truth rate with sample size | no | no | no | `info-network.ts:799-800` publishes `not-recorded` |
| Confirm or contradict a rumour | no | no | no | No rumour-outcome tool in the registry |
| Event calendar with phase, hours and fee | yes | partial | partial | `info-desk.tsx:910-1022`; `info-events.ts:27` |
| Attend preview and receipt | partial | partial | no | Blocked reason `933-939`; no `attend_event` deal line |
| Knowledge-flag shelf with source and effect | yes | no | no | `info-desk.tsx:1024-1069` |
| Flag changes a risk rate or work order | no | no | no | `info-desk.tsx:1099-1103`; `glossary.ts:939-944` |
| Field risk card naming the flag | partial | no | no | `info-desk.tsx:1071-1104` shows chips, then says flags do not change them |
| Empty and unavailable states | yes | no | no | `info-desk.tsx:775-779`, `843-847` |
| Compare speakers by past hits and misses | no | no | no | Only a grouped speaker list `876-908` |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

- The board's trust signal is a published tag band, not a measured rate: `townBoardRumours` hard-sets `trackRecord: 'not-recorded'` and `reliabilityBasis: 'published-tag-band'` (`info-network.ts:799-800`), and the UI prints "hit rate not published" on every row (`info-desk.tsx:840-848`). The prompt's "truth rate is readable" and "see the tag's track record" have no data behind them.
- There is no way to close a rumour as confirmed or contradicted; the tool registry has only `attend_event` in `info-events.ts:27`, and no outcome is ever recorded.
- A knowledge flag cannot change a field risk band or a work order. The Field risk section says "No knowledge flag changes these bands today: flags tighten the published error band of advice reads only. A flag-adjusted field risk is not published." (`info-desk.tsx:1099-1103`), and the glossary repeats it (`glossary.ts:939-944`). This is the prompt's central "make flags matter" goal.
- The flag shelf hard-codes "no expiry date" (`info-desk.tsx:1054-1055`) even though the projection carries `expiresAt: null` explicitly (`observe.ts:2923`); there is no expired-flag state with a date.
- The Town board sits above every tab of the Info desk (`info-desk.tsx:1215-1221`), so it dominates the subscription, skill and settings tabs as well; there is no progressive disclosure of the board.
- `row.claim.subjectId` is printed raw in the claim sentence (`info-desk.tsx:833-839`) - a player surface showing an id instead of a crop or market name.
- Attend has no deal block: `action-summary.ts:470-487` has no `attend_event` case, so the fee and owner hours appear only after Review in raw receipt rows (`outcome-banner.tsx:595-608`). The event card does show phase, hours, fee and the flag it grants (`info-desk.tsx:949-983`).
- The event form's `eventId` is a free-text field when opened from the tool browser; only the Attend button on the card prefills it (`info-desk.tsx:999-1006`; no `eventId` options in `entity-options.ts`).
- There is no "because you know..." note on a field risk chip, no flag inspection action, and no flag field picker.
- The speaker section is a plain grouped list (`info-desk.tsx:876-908`); it cannot compare two speakers on one topic, show past hits and misses, or show a sample size.
- Reliability is displayed as a percentage of a published band (`info-desk.tsx:810-812`), which a student can still read as a measured hit rate; the disclaimers at `749-752` and `771-773` are small muted text.
- There is no inbox badge for new rumours and no "tonight's first affordable event" default.

## Proposed UX

- **Town board card, collapsed by default:** a headline row ("4 rumours · 2 speakers · 1 event tonight"), then three rumour slips. Each slip: speaker crest and name, topic tag, reliability chip with dots plus word ("often right · 60% published band"), age chip ("claim about 2 days old"), a stale badge in words, the claim in one sentence with the subject named ("corn may go up between day 12 and day 18 - a rumour, not a quote"), and one line "track record: no outcome recorded yet".
- **Board controls:** "Most reliable first" / "Board order" stay, with the existing note that the order is the published band, not a measured hit rate.
- **Speakers view:** one row per speaker with each topic it spoke on, its published band, and "hits/misses: not recorded" as a distinct state; when the engine records outcomes, show "right 4 of 5" with the sample size.
- **Rumour detail:** a slip drawer with the full claim, speaker history, the published band's basis, and two actions - "Ask around" (a read tool) and "Close as confirmed/contradicted" (disabled with "the town does not record outcomes yet" until the engine supports it).
- **Event calendar:** tonight's events as cards with phase, owner hours, fee (or "free"), the knowledge kind expected and "what you already know" chips. `Attend` opens the normal action dialog with a deal block: "Evening: 2 owner hours · Fee $50.00 · Cash after $950.00 · Expected: a knowledge flag for advice fidelity (never a guarantee)". After attendance, a receipt line names the flag granted or says "no new knowledge".
- **Knowledge-flag shelf:** one chip per flag with its source event, "advice band −25%" and "no expiry date" only when the engine says so. Each chip opens a short note: what it changes, where, and what it does not change ("it does not change a field risk band").
- **Field risk card:** the existing chips plus a line "Knowledge flags do not change these bands (not published)" when true, and "because you know Grain Rescue" when a flag-adjusted band is ever published.
- **Primary flow:** read a rumour → check the speaker → open the event calendar → attend (with preview) → see the flag on the shelf → revisit the field risk card.
- **Empty state:** "The town is quiet today. Check the event calendar, or read the board tomorrow morning." **Unavailable state:** "This speaker has no track record yet. Their tag will appear after two confirmed rumours."

## Data and server needs

- The reliability band already exists per tag (`info-network.ts:173-181`) and is projected with the board (`observation.ts:3068-3073`); a measured hit rate and per-speaker outcomes need an engine record that does not exist.
- A `close_rumour` (or `review_rumour`) tool with an outcome enum and an optional note would let the UI fulfill the confirm/contradict loop; it is engine work.
- Publish a flag-to-field-risk effect, or keep the explicit "not published" state; the UI must not simulate it (`glossary.ts:939-944`).
- Project flag expiry (`observe.ts:2923` already sends `expiresAt: null`) so the shelf can distinguish "no expiry" from "expiry not published".
- `eventOffers` already carries phase, owner hours, fee, flag and attended state (`observe.ts:2926-2936`); add the deal lines to the frontend summary rather than a new route.
- No new Elysia route is needed; the Town board rides `desks.information` (`observation.ts:3060-3074`).

## Accessibility

- Reliability is a word plus dots plus a percentage; the dots are `aria-hidden` and the word carries the meaning (`info-desk.tsx:803-814`).
- A rumour card's `aria-label` already reads "speaker, tag rumour, reliability, age" (`info-desk.tsx:796`); extend it with the stale state and the claim subject's display name.
- Confirmed/contradicted outcomes, once they exist, use plain labels, never colour alone.
- Reduced motion: flag chips appear without a bounce; event cards do not slide.
- The board is keyboard navigable; closing a slip returns focus to its row.
- At 360 px the board, calendar and shelf stack in one column; Attend buttons and speaker cards are 44 px targets; axe must be clean with the event dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows people can be wrong and that a track record is evidence, not truth.
- **Likely misconception:** "A rumour repeated by three people is more true." The board shows repeats as one speaker's rows and says independent agreement cannot be shown when the board is one voice (`info-desk.tsx:882-887`).
- **First success:** attending one event and seeing a flag appear on the shelf.
- **Teaching order:** what a rumour is → who said it → how reliable they have been → what an event teaches → how a flag changes a decision.
- **Safe practice:** Practice mode with a fixed town cast; attending and closing rumours costs nothing there.

## Usability risks

- **A truth rate is read as certainty** - prevention: the chip shows the band and, when available, the sample size; recovery: the speaker view lists actual hits and misses.
- **A flag is assumed permanent** - prevention: every flag chip shows expiry or the words "no expiry date"; recovery: the shelf keeps expired flags greyed with their date once the engine dates them.
- **A repeated rumour feels more credible** - prevention: the card groups repeats under one speaker instead of inflating the count; recovery: the compare view shows independent sources.
- **Trust risk: the tag looks like an engine truth value** - prevention: the card says "based on past rumours" and never shows a hidden pressure number; recovery: the player can read whatever hit and miss records exist.
- **The Attend button is disabled with no visible reason** - prevention: an unaffordable or sold-out event stays listed with "starts tomorrow" or the shortfall (`info-desk.tsx:933-939`); recovery: the calendar offers the next slot.
- **A missing truth rate is read as a perfect record** - prevention: a speaker with no confirmed rumours shows "no track record yet", not 100% or a blank; recovery: the tag appears after two confirmed rumours.

## Emotional experience and pacing

- **Before:** the cosy curiosity of a small town.
- **During:** social judgment - who to trust, which evening to spend.
- **After:** the quiet satisfaction of knowing something that changes tomorrow's work.
- **Peak and ending:** the peak is a rumour that turns out true and a flag that saves a field; the ending is a town board that feels like a network the player has learned to read, not a slot machine.

## Juice and feedback moments

- **Flag earned** (level 2): the chip snaps onto the shelf with its source event; reduced motion: it fades in; sound: a short brass note, opt-in.
- **Rumour confirmed** (level 2, once outcomes exist): the slip stamps "confirmed" and the speaker's tag ticks up; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Town milestone** (level 3): after five confirmed rumours the board gains a small almanac ribbon; reduced motion: static ribbon; sound: a brief fair bell, opt-in.

## Open questions

- How many rumours per day keep the board interesting without turning it into a checklist?
- Should truth rate be a percentage, a band or a simple hit count for students?
- Do knowledge flags need to expire, or does a permanent flag teach the wrong lesson about evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every rumour row shows its speaker, reliability tag and age.
- [ ] Attending an event grants a flag that is visible on the shelf and changes a risk or work-order recommendation - or the game says the engine does not publish that change.
- [ ] A rumour's outcome (confirmed or contradicted) updates the speaker's track record, or the card states that outcomes are not recorded yet.
- [ ] No screen shows a hidden wildlife or pest draw behind a rumour.
- [ ] No speaker, rumour, flag or event id appears on a player surface; cards read by name, claim and tag.
- [ ] The event's evening and cash cost are unit-labelled and previewed before attendance, and the granted flag appears in a receipt afterwards.
- [ ] A flag's field picker offers only fields the flag affects and says why the others are greyed out.
- [ ] A speaker without a track record, and a rumour without a truth rate, show honest states instead of zeros.
- [ ] At 360 px the board and event dialog have no horizontal overflow, targets are 44 px, and axe is clean.

## Core dependencies (out of scope)

- Seeded rumour generation, reliability tags and truth rates are engine-owned; the UI displays the published tag and never invents a rate.
- Knowledge-flag effects on risk rates are decided by the engine; today flags only tighten advice error bands, and a flag-adjusted field risk is not published.
- Event content and flags come from the engine's event system; the UI does not author them.
- Rumour outcome recording, speaker hit rates and flag expiry are engine state that does not exist yet.
