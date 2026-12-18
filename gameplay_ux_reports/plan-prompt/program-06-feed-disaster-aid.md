# Feed disaster aid - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/program-06-feed-disaster-aid.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Disaster desk shows the live event, the notice deadline once a filing exists, the document checklist, the aid pool, the recovery ledger with a native progress bar and an advisory response recap; the claim tool now anchors the loss day and documents to a state-backed filing, posts a receivable journal entry and schedules a `grant_payment` with an exact due day, and the due day surfaces as a generic deadline. But there is still no notice card or countdown before filing, no state-derived payment estimate on screen, no claim tracker, no pool bar with a total, no per-event claim history, no duplicate pointer and no rate x eligible-amount receipt. The claim and document tools remain uncurated generic specialist forms with raw ids.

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
| Notice of a live feed-loss event with loss day and window | partial | partial | partial | The event card shows severity, days active/remaining and affected systems (`disaster-desk.tsx:68-90`); the loss day and 30-day notice clock appear only after a filing (`disaster-desk.tsx:99-108`, computed at `disaster-recovery-view.ts:222-229`); no inbox notice card exists |
| Program terms: rate, pool, cap, documents | partial | partial | partial | Aid pools card lists pool remaining, acre cap and required documents (`disaster-desk.tsx:263-285`); the $120/acre feed rate and $30,000 pool total are engine constants (`disaster-aid.ts:22-41`) never shown as terms |
| Document checklist with source and status | partial | partial | partial | Documents render as mono ids with read-only checkboxes and missing flags (`disaster-desk.tsx:117-137`); no source link, plain-language name or rejection reason |
| File a claim for a live event | partial | partial | partial | `claim_disaster_aid` is a generic specialist form (`disaster-aid.ts:81-335`; specialist fallback `action-catalog.ts:2693-2717`); `file_disaster_aid_documents` is another generic tool (`logistics.ts:2167-2256`); no curated event picker or review block |
| Estimated payment from state, never typed | no | no | partial | The engine computes `min(acres x rate, pool, remaining cap)` (`disaster-aid.ts:517-524`); `get_disaster_aid_status` publishes cap, prior recovery and pool but no payment estimate (`quotes.ts:912-945`); no UI shows it before filing |
| Pending receivable with due day (45-day lag) | partial | partial | partial | The claim posts a receivable and schedules `grant_payment` with `dueDay`/`dueYearIndex` (`disaster-aid.ts:257-307`) and returns them (`:321-328`); the due item appears as a generic deadline with `get_disaster_aid_status` as its tool (`observe-alerts.ts:546-571`); no tracker |
| Pool-remaining bar before and after filing | partial | partial | partial | Pool remaining is one text figure (`disaster-desk.tsx:271-276`); the native progress bar on the desk measures recovery against the ceiling, not the pool (`:48-53`); no total or used/remaining pair |
| Payment receipt with rate, pool after and NAV | partial | partial | partial | The shared receipt stage is detail-driven (`action-dialog.tsx:1043-1133`, `settlement-preview.ts:37-49`); claim details carry `paymentCents` and `poolRemainingCents` (`disaster-aid.ts:321-322`), so the pool after can show; rate and eligible amount do not; NAV only appears when the result publishes it (`outcome-banner.tsx:342-351`) |
| Duplicate claim shown as a status with a link | partial | partial | partial | `ALREADY_FILED` returns only the key, kind, event and field (`disaster-aid.ts:248-256`); the sentence is generic (`language.ts:104-105`); no link to the existing claim |
| Recovery overlap with insurance | partial | partial | partial | Recovery ledger shows ceiling, posted, remaining, a bar and aid/insurance sources (`disaster-desk.tsx:21-65`, sources at `disaster-recovery-view.ts:185-201`); no remaining-eligible sentence and aid is one figure |
| Claim history inspectable after the event | no | partial | partial | Program records list application keys via the generic Programs desk (`programs-desk.tsx:490-495`, `:617-664`; hints `observe-views.ts:1695-1705`); no per-event claim status table |
| AI trace of documents, claim and receivable | no | no | partial | `claim_disaster_aid`, `file_disaster_aid_documents` and `get_disaster_aid_status` have no domain prefix in `decision-trace.ts:5-103`, so all group as `other` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No notice card or countdown.** The event card shows days remaining for the event, but the 30-day notice clock is computed only from an existing filing (`disaster-recovery-view.ts:222-229`) and rendered only when `event.filed` (`disaster-desk.tsx:91-108`); there is no Inbox letter, plan-queue card or "Start claim" verb.
- **No claim form.** `claim_disaster_aid` opens the generic dialog (`disaster-aid.ts:81-335`); the event picker does not list live events by kind and loss day, and there is no review block.
- **No state-derived estimate on screen.** The payment formula is `disaster-aid.ts:517-524`, but neither the desk nor `get_disaster_aid_status` (`quotes.ts:912-945`) previews it.
- **No tracker.** `notice -> filed -> approved -> payment due -> paid` has no component; the scheduled payment (`disaster-aid.ts:295-307`) appears only as a generic deadline (`observe-alerts.ts:546-571`).
- **No pool bar.** The aid pool is a sentence (`disaster-desk.tsx:271-276`); the prompt's used/remaining bar and exhaustion note do not exist.
- **Receipt is incomplete.** (partially fixed) The receivable journal line is now posted at filing (`disaster-aid.ts:257-273`) and `paymentCents`/`poolRemainingCents` can appear as receipt lines (`:321-322`; `settlement-preview.ts:37-49`), but rate x eligible amount is missing and no NAV delta is published.
- **Documents are raw ids.** `feed_inventory` and `loss_evidence` print in mono with disabled checkboxes (`disaster-desk.tsx:120-121`, `:132-133`); no plain-language name, source or "get it" path.
- **Duplicate claim has no pointer.** `ALREADY_FILED` carries no existing claim day or status (`disaster-aid.ts:248-256`) and reads as a generic sentence (`language.ts:104-105`).
- **No teaching.** No disaster objective in `tutorial.ts:99-175`, no glossary entry for notice window or receivable in `glossary.ts` (1-1124), and no hint in `hints.ts:4-54`.
- **(new) The notice window cannot warn before it matters.** Because the deadline is derived from the filing's loss day, a player who has not filed sees no countdown at all (`disaster-desk.tsx:91-108`; `disaster-recovery-view.ts:222-229`).
- **(new) "Acre cap" is the farm's acreage, not a program cap.** `maxAcres` is the sum of field and pasture acres (`disaster-aid.ts:133-141`) and the desk labels it "Acre cap" (`disaster-desk.tsx:274-276`), which can read as a program limit.
- **(new) Two status reads disagree.** The desk uses `disasterRecoveryView` (`disaster-recovery-view.ts:136-314`) while `get_disaster_aid_status` has acres, cap, prior recovery, recovery cap, notice deadline and claimed (`quotes.ts:912-945`); the richer read is not on the desk.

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

- Publish the published rate, pool total and recovery cap from the engine constants (`disaster-aid.ts:22-41`) to the desk and status view (`disaster-desk.tsx:263-285`, `quotes.ts:912-945`).
- Add the state-derived payment estimate to `get_disaster_aid_status` or the desk (`disaster-aid.ts:517-524`).
- Expose the scheduled receivable per claim (`disaster-aid.ts:295-307`); the generic deadline projection already carries amount and due day (`observe-alerts.ts:546-571`).
- Publish a per-event claim status list from `applications` and the dedupe keys (`disaster-aid.ts:72-78`, `:281-294`).
- Add a pool-after and NAV-delta projection to the receipt; pool after is already in the claim result (`disaster-aid.ts:322`).
- Curate `claim_disaster_aid` and `file_disaster_aid_documents` with an event picker and document rows (`disaster-aid.ts:81-335`, `logistics.ts:2167-2256`).
- Map `claim_disaster_aid`, `file_disaster_aid_documents` and `get_disaster_aid_status` into `decision-trace.ts` (`:5-103`).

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
- **The farm acreage cap read as a program limit** - prevention: label it "your farm acreage" beside the program pool and rate (`disaster-desk.tsx:274-276`); recovery: the program page explains the difference.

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

- Event generation, loss evaluation, rate and pool constants, acreage caps, the 45-day posting and recovery-stacking rules are engine-owned (`disaster-aid.ts:22-54`, `:379-548`); the UI displays them and never computes an authoritative amount.
- Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it.
- Whether the pool is replenished is a core rule; the UI only reports the pool it is given.
