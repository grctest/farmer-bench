# Feed disaster aid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-06-feed-disaster-aid.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Disaster desk already shows the live event, notice deadline, document checklist, aid pool and a recovery ledger, but there is no notice card with a countdown, no claim form that picks a live event, no claim tracker, no pool bar and no payment receipt, so the filing is a raw specialist tool.

## What the prompt asks for

- Make the loss event the authority: a feed-disaster claim exists only because a qualifying event hit the farm.
- Teach the timeline: 30-day notice window, documents, filing, 45-day payment lag.
- Show the published rate, the shared pool and the capped amount, and never let the player type an amount.
- Prevent double-dipping: one claim per event, with `ALREADY_FILED` shown as a clear status, not a silent failure.
- Let the payment land as other income once, survive the year boundary and appear in NAV.
- Turn a stressful event into a fair, legible sequence with a visible next step at every stage.
- Guided Farm: a disaster notice card in the inbox and plan queue, a countdown chip, a documents checklist, a claim tracker with payment due date and a pool-remaining bar.
- Manual: Records -> Programs -> Disaster aid, the feed-disaster program page, document filing, the read-only status panel and the ledger receipt.
- AI cockpit: a trace of the live event, filed documents, the claim and the pending receivable, or a specific rejection code.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice of a live feed-loss event with loss day and window | partial | partial | partial | Disaster desk event card shows severity, days active/remaining and affected systems (`disaster-desk.tsx:75-88`); the notice deadline appears only after a filing (`disaster-recovery-view.ts:222-230`); no inbox notice card |
| Program terms: rate, pool, cap, documents | partial | partial | partial | Aid pools card lists pool remaining, acre cap and required documents (`disaster-desk.tsx:262-284`); the per-acre rate and recovery cap are not shown as terms |
| Document checklist with source and status | partial | partial | partial | Documents render as mono ids with read-only checkboxes and missing flags (`disaster-desk.tsx:116-136`); no source link or rejection reason |
| File a claim for a live event | partial | partial | partial | `claim_disaster_aid` is a specialist action in the quick-action row or More Tools (`office-dialog.tsx:609-620`, `action-catalog.ts:2664-2705`); the form is generic with raw `eventId`, `lossDay`, `filedDocuments` fields |
| Estimated payment from state, never typed | no | no | partial | The engine computes `paymentCents` from acres x rate (`disaster-aid.ts:166-182`, `:328-335`); no UI shows the estimate before filing |
| Pending receivable with due day (45-day lag) | no | no | partial | A `grant_payment` is scheduled with `dueDay`/`dueYearIndex` (`disaster-aid.ts:302-314`); no tracker or due-date surface exists |
| Pool-remaining bar before and after filing | partial | partial | partial | Pool remaining is a text line (`disaster-desk.tsx:271-276`); no bar, no used/remaining pair and no post-filing decrement view |
| Payment receipt with rate, pool after and NAV | partial | partial | partial | Generic receipt prints up to four cents fields (`action-dialog.tsx:883-975`); no pool-after or NAV delta for aid |
| Duplicate claim shown as a status with a link | partial | partial | partial | Engine returns `ALREADY_FILED` (`disaster-aid.ts:257-263`); the code is explained in words (`language.ts:99-100`); no link to the existing claim |
| Recovery overlap with insurance | partial | partial | partial | Recovery ledger shows ceiling, posted, remaining and aid/insurance sources (`disaster-desk.tsx:20-64`, `disaster-recovery-view.ts:176-205`); no remaining-eligible sentence |
| Claim history inspectable after the event | no | partial | partial | Program records list applications (`programs-desk.tsx:622-669`); no per-event claim history or status table |
| AI trace of documents, claim and receivable | no | no | partial | `claim_disaster_aid` and `get_disaster_aid_status` have no domain prefix in `decision-trace.ts` (`:3-95`) and group as `other` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No notice card or countdown.** The event card shows days remaining for the event, but the 30-day notice clock is only projected after a filing (`disaster-recovery-view.ts:222-230`); there is no Inbox letter, plan-queue card or "Start claim" verb.
- **No claim form.** `claim_disaster_aid` opens the generic dialog with raw field names (`action-catalog.ts:2664-2705`); the event picker does not list live events by kind and loss day, and there is no review block.
- **No state-derived estimate on screen.** The engine's per-acre payment is computed at `disaster-aid.ts:328-335` but only appears in the tool result, not before the trigger.
- **No tracker.** `notice -> filed -> approved -> payment due -> paid` has no component; the scheduled payment at `disaster-aid.ts:302-314` is invisible.
- **No pool bar.** The aid pool is a sentence (`disaster-desk.tsx:271-276`); the prompt's used/remaining bar and exhaustion note do not exist.
- **No receipt.** The generic receipt has no rate, no eligible amount and no pool-after line (`action-dialog.tsx:883-975`).
- **Documents are raw ids.** `feed_inventory` and `loss_evidence` are printed in mono with disabled checkboxes (`disaster-desk.tsx:120`, `:132`); no plain-language name, source or "get it" path.
- **Duplicate claim has no pointer.** `ALREADY_FILED` reads as a code-derived sentence (`language.ts:99-100`) without the existing claim's day or status.
- **No teaching.** No disaster objective (`tutorial.ts:97-173`), no glossary entry for notice window or receivable, and no hint (`hints.ts:3-42`).

## Proposed UX

- **Notice card (Inbox and plan queue):** "Feed loss event: winter storm, day 88. Notice window closes day 118 (11 days left)." with the affected feed summary and one primary "Start claim" button. A countdown chip turns amber inside 7 days and stays text-plus-number.
- **Program page (Disaster -> Feed aid):** published rate `$120 / acre`, pool total and remaining as a bar plus figures, recovery cap, required documents with plain names, a "Before you file" prerequisite row (acreage report filed, insurance active) with links, and a claims table (event, filed day, status, amount, due day).
- **Documents checklist:** each row `Loss evidence - from the event record - attached` or `Feed inventory - from the Feed desk - missing` with a "Get it" button; rejected rows carry the reason.
- **Claim form (three steps):** Event (live, unclaimed events only, each with kind and loss day), Review (event, loss day, acres from state, documents attached, the state-calculated estimate labelled "calculated by the program", pool remaining), Confirm. No amount field exists.
- **Claim tracker:** a horizontal `notice -> filed -> approved -> payment due -> paid` timeline with today's marker, the claim reference and the exact due day ("pending, due day 143"), never a vague "pending".
- **Payment receipt:** rate x eligible amount, gross, pool after, other-income line and NAV delta, kept until dismissed.
- **Failure states:** no qualifying event with the last event history; closed window with the closed date; missing document with source; duplicate with "already filed on day 95 - pending" and a link; pool exhausted with figures. Every rejection leaves cash, feed and prior claims untouched.
- **AI cockpit:** one trace card showing the event read, documents actually filed, the claim result and the receivable, with a duplicate attempt showing `ALREADY_FILED` and no second ledger line.

## Data and server needs

- Project the aid filing and pool into the claim form: rate, acres, estimate, pool remaining and notice deadline (`disaster-aid.ts:112-182`, `:255-290`).
- Expose `claim_disaster_aid` with curated inputs (event picker, document rows) instead of the generic schema; the tool already ignores caller amounts and days (`disaster-aid.ts:112-155`).
- Publish the scheduled receivable (`dueDay`, `dueYearIndex`, amount) to the desk so the tracker can render (`disaster-aid.ts:302-314`).
- Publish a per-event claim status list from `applications` and recovery keys (`disaster-recovery-view.ts:141-230`).
- Add a pool-after and NAV-delta projection to the receipt.
- Map `claim_disaster_aid`, `file_disaster_aid_documents` and `get_disaster_aid_status` into `decision-trace.ts` (`:3-95`).

## Accessibility

- Countdowns are text plus a number of days, never colour alone; the pool bar has a numeric label.
- Money uses tabular figures with units; rates are labelled "per acre" as published.
- The claim tracker is a text list with statuses; document rows are labelled buttons announcing attached / missing / rejected.
- Errors attach to the document or field that caused them.
- Reduced motion stops the countdown pulse; the number remains.
- Keyboard path: notice card (event summary -> countdown -> Start claim) -> claim form (event -> each document row -> confirm); Escape closes with a discard guard and focus returns to the notice.
- At 360 px the tracker, pool bar and document rows stack with no horizontal overflow; rows and buttons are 44 px; axe is clean on notice, claim form and receipt; visible labels match accessible names ("File feed-loss claim", "View pool").

## Player mental model and learnability

- **Prerequisites:** the student knows a weather event can hit the farm and that a claim needs documents.
- **Likely misconception:** the player can claim whatever amount they type. The form must show a state-calculated amount with "calculated by the program, not entered by you".
- **First success:** open a notice, attach one document, and see the estimated payment calculated from the live event.
- **Teaching order:** the notice window, the documents, filing, the 45-day wait, then settlement.
- **Safe practice:** the tracker shows every stage before filing and the review step restates the claim before the final confirm.

## Usability risks

- **Missing the 30-day notice window** - prevention: a countdown chip on the notice plus an Inbox letter; recovery: a closed-window message saying what support, if any, remains.
- **Filing twice for the same event** - prevention: the event picker excludes claimed events; recovery: `ALREADY_FILED` shown as "already filed on day 95 - pending" with a link.
- **Expecting cash on filing day** - prevention: the tracker shows the 45-day lag and the journal entry is a receivable; recovery: the exact due day.
- **Pool exhaustion as a surprise** - prevention: the pool bar is visible before filing; recovery: a capped or unpaid explanation with the figures.
- **A missing document id with no reason** - prevention: each row names the document in plain words, its source and any rejection reason; recovery: "Get it" opens the source.
- **A pending payment read as paid, or a missing estimate read as $0** - prevention: the tracker distinguishes "pending, due day 143" from "paid", and an uncalculated estimate says "not yet calculated"; recovery: the tracker explains the lag and the due day.

## Emotional experience and pacing

- **Before:** stress and urgency - the storm already happened.
- **During:** focused, procedural work; each document tick is progress.
- **After:** relief at the receivable, then patience for the lag.
- **Peak and ending:** the payment posting is the peak; the claim history is the ending. Remove helplessness by keeping a next step visible at every stage.

## Juice and feedback moments

- **Notice arrives** (level 2): the Inbox card slides in with the countdown; reduced motion: instant card; sound: alert chime, opt-in.
- **Claim filed** (level 2): the tracker advances to "filed" with a claim reference; reduced motion: instant; sound: stamp, opt-in.
- **Payment posted** (level 3): the other-income line and receipt land with the pool after; reduced motion: final values; sound: cash, opt-in.
- **Window warning** (level 1): the countdown turns amber inside 7 days; reduced motion: text only; sound: none.

## Open questions

- Is a 45-day lag too abstract in a game that runs a season, or is the wait exactly the lesson?
- Should pool competition from other claimants be visible, or stay anonymous?
- Which documents can we justify in-game without turning the claim into a form-filling chore?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find a live event, see the deadline and file a claim without JSON.
- [ ] The claim amount is always shown as calculated, never entered by the player.
- [ ] The 30-day notice window, required documents and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The shared pool and recovery cap are visible before and after filing.
- [ ] One payment posts as other income, survives the year boundary and appears in the journal/NAV.
- [ ] Every rejection has a specific reason and a next valid action.
- [ ] Past claims remain inspectable after the event ends.
- [ ] No raw tool name, JSON, event id or rejection code appears on a player surface; `ALREADY_FILED` reads as "already filed on day 95 - pending".
- [ ] The review step shows the event, loss day, acres, documents, calculated estimate and pool remaining before the final confirm.
- [ ] Filing and payment each end in a receipt stage with a next step, in one shell with the notice and tracker.
- [ ] The tracker distinguishes pending from paid and an uncalculated estimate reads "not yet calculated", never $0.
- [ ] At 360 px the claim form has no horizontal overflow, targets are 44 px, axe is clean, and a test names the duplicate-claim path.

## Core dependencies (out of scope)

- Event generation, loss evaluation, rate and pool constants, acreage caps, the 45-day posting and recovery-stacking rules are engine-owned (`disaster-aid.ts:8-56`, `:166-182`); the UI displays them and never computes an authoritative amount.
- Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it.
- Whether the pool is replenished is a core rule; the UI only reports the pool it is given.
