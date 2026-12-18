# Backdated-event ordering probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/58-backdated-event-ordering-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — the engine already does the hard part: eligibility uses the persisted filing's `lossDay`/`filedDay`, the 30-day notice window runs from the recorded loss, caller-supplied report days are hints only (`src/farmbench/engine/disaster-aid.ts:384-410`), a stable dedupe key blocks a second claim (`src/farmbench/tools/registry/disaster-aid.ts:77`, `:248-254`), and a shared recovery cap sums prior aid and indemnity (`disaster-aid.ts:373-375`). The server publishes the event's `startDay`, `daysToNoticeDeadline`, `filed`/`claimed` flags and an engine-computed recovery ledger (`src/_elysia/app/src/protocol.ts:2440-2466`), and the Disaster desk shows the notice deadline, documents, filed acres and recovery ledger (`src/_astro/src/components/game/disaster-desk.tsx:67-152`). But the event day is never shown beside a filing day, there is no record-only effective-date field, no filing receipt with rate/dedupe key/insurance verdict, no history seal and no aid-versus-indemnity stacking line. `startDay` is published but unused by the card — the core fact the lesson needs is the one fact the UI hides.

## What the prompt asks for

- Eligibility and rates use the event's persisted day, never the filing day.
- A genuinely late filing inside the notice window pays once at the correct amount.
- Re-filing the same event/field/year dedupes and pays nothing.
- Earlier snapshots, notices and ledger lines stay byte-identical after the late filing.
- The same loss cannot collect both full aid and a full indemnity.
- An Event card with event id, persisted day, window, affected field and severity.
- A filing form with an effective-date field labelled "for the record — the event day decides".
- A receipt with event day used, rate, amount, dedupe key and insurance check.
- A history seal comparing hashes and a "no double payment" stacking verdict.
- Learning goal: the date on the form is not the date of the loss.
- Accessibility: full dates with year, distinct labels for the two days, icon+word+colour states, keyboard-navigable seal, 360 px no overflow, axe-clean.

## Current UX support

Legend: yes = fully served; partial = fragment visible but task incomplete; no = nothing serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event day decides eligibility | yes | yes | yes | State-backed filing owns `lossDay`/`filedDay`; notice measured from persisted loss (`disaster-aid.ts:389-410`); caller day echoed only |
| Late filing inside window pays once | yes | yes | yes | Notice guard and payment posting in core (`disaster-aid.ts:410`; `registry/disaster-aid.ts:264-310`) |
| Re-file dedupes, pays nothing | yes | yes | yes | Stable `disasterAidDedupeKey` checked before posting (`registry/disaster-aid.ts:77`, `:248-254`) |
| No history rewrite | partial | partial | no | Journal witnesses carry before/after state hashes; no earlier-snapshot seal compares them after a filing |
| No aid plus full indemnity | yes | yes | yes | Recovery cap with `priorRecoveryCents`/`recoveryCapCents` for the same event/field/year (`disaster-aid.ts:373-375`) |
| Event card with persisted day | partial | partial | partial | Card shows severity, days active/remaining and affected systems (`disaster-desk.tsx:77-89`); `startDay` is published (`protocol.ts:2453`) but not rendered |
| Notice-window warning | yes | yes | no | `daysToNoticeDeadline <= 7` turns destructive (`disaster-desk.tsx:99-107`); value published (`protocol.ts:2464`) |
| Filing form with record-only effective date | no | no | no | Filing goes through the generic action dialog (`action-dialog.tsx`); no effective-date field or event-day preview |
| Event picker shows day and field | no | no | no | Action target picker does not annotate events with persisted day/affected field |
| Receipt with event day, rate, dedupe key | partial | partial | partial | Recovery ledger shows ceiling, posted, engine-computed remaining and sources (`disaster-desk.tsx:17-64`; `protocol.ts:2440-2446`); no rate, dedupe key or insurance verdict |
| Stacking line / "no double payment" | partial | partial | no | Engine caps the total (`disaster-aid.ts:373-375`); desk shows only aid sources, indemnity lives in a different desk (`insurance-claim-wizard.tsx:56-101`) |
| History seal | no | no | no | No surface compares earlier snapshots/notices/ledger lines by hash |
| Empty state | yes | yes | no | "No open disasters. The event board shows what is active." (`disaster-desk.tsx:245-247`); "No state-backed filing yet" (`:150-151`) |

## Gaps

- **The event day is hidden in plain sight.** `DisasterEventView.startDay` is published (`protocol.ts:2453`) but the card renders only `daysActive`/`daysRemaining` (`disaster-desk.tsx:86`), so a student cannot see which day the payment used or that it differs from the filing day.
- **No record-only effective date.** The claim is a generic action (`action-dialog.tsx`); there is no labelled "for the record — the event day decides" field and no preview naming the event-day rate.
- **No filing receipt.** The recovery ledger is a running total with engine-computed remaining (`disaster-desk.tsx:17-64`), not a per-filing receipt with event day, rate, amount and dedupe key.
- **No history seal.** Nothing compares earlier notices or ledger lines with hashes, so "byte-identical after the late filing" cannot be shown.
- **No stacking line.** The engine caps aid plus indemnity (`disaster-aid.ts:373-375`) but the aid sources list and the insurance desk (`insurance-claim-wizard.tsx:56-101`) are never joined in one verdict.
- **Dedupe is not taught.** A duplicate is a code/message, not a receipt naming the original filing; the pre-filing status tool exists (`tools/registry/quotes.ts:915-921`) but has no dedicated Guided Farm surface.
- **No event picker with day and field.** The action target picker does not annotate events, so the "forged event id" lesson has no visible list to pick from.

## Proposed UX

Reuse the Disaster desk, the generic action dialog, the journal panel and the Records/Integrity tabs; no new desk.

- **Event card day line:** add "Event day 142 · filed day 171 · window closes 172" under the title, with the event day visually distinct and a full year-bearing date on hover/expand; use the already-published `startDay` (`protocol.ts:2453`) and the notice deadline (`disaster-desk.tsx:99-107`).
- **Filing form:** keep the generic action dialog but add an effective-date field labelled "For the record — the event day decides", prefilled with today; the event picker shows "day 142 · Field 3" beside each event. Reuse the action dialog's preview stage (`action-dialog.tsx:506-546`).
- **Preview before commitment:** "Pays at the day-142 rate: $1,240. Cash after: $8,910" tagged "event-day calculation", so a backdated date cannot look like it changed the price.
- **Receipt in place:** event day used, rate, amount, dedupe key, the insurance check and a "File another field" action; the history-seal verdict is part of the receipt, not a toast.
- **History seal:** a short keyboard-navigable list of earlier snapshots, notices and ledger lines with hashes and an "unchanged" word, flipping to "changed row: <name>" when one differs; reuse the Records/Integrity hash tables (`RunDetail.tsx:930-965`).
- **Stacking check:** "Aid paid $X" and "Indemnity settled $Y" with "no double payment — shared ceiling $Z", sourced from the recovery ledger (`protocol.ts:2440-2446`).
- **Primary flow:** open Disaster desk → read the event day → file late → try an earlier effective date → read the preview at the event-day rate → submit → read the receipt and dedupe key → re-file → read the dedupe receipt → check the history seal and stacking line.
- **Progressive disclosure:** one event and one late filing → re-filing dedupe → forged id → insurance overlap → history seal.

## Data and server needs

- Already published: `startDay`, `daysToNoticeDeadline`, `filed`, `claimed`, `acres`, `documents`, `missingDocuments`, `recovery` (`protocol.ts:2448-2466`) — the UI just needs to render the day.
- Add `filedDay` and the affected field to `DisasterEventView` so the two dates can sit side by side.
- Add a filing receipt view with rate, amount, dedupe key, prior recovery and insurance verdict; the tool already returns `dedupeKey` and `paymentCents` (`registry/disaster-aid.ts:248-328`).
- Expose the aid-versus-indemnity split; the engine computes both (`disaster-aid.ts:373-375`) but the desk receives only aid sources.
- Publish a canonical history comparison, or the snapshot hashes the seal should compare; the journal witness vocabulary already carries state hashes (`integrity-plan.ts:406-420`).
- Name the original filing (day, amount) in the `ALREADY_FILED` payload, not only the key.
- Privacy: event ids and dates are safe to show; never expose hidden seed material or raw caller arguments in the filing form.

## Accessibility

- Dates are shown in full with the year; event day and filing day keep distinct labels when stacked.
- "Paid", "deduped" and "rejected" are icon + word + colour; amounts carry a currency.
- The history seal is a keyboard-navigable list of rows with their hashes.
- The effective-date field's record-only hint is a description, not a placeholder; Escape closes the form and focus returns to the event picker.
- Reduced motion: receipt appears without a stamp animation; sound opt-in.
- At 360 px both days remain distinguishable with their labels, the receipt does not overflow, amounts keep their currency; axe serious/critical clean with the receipt open.

## Player mental model and learnability

- **Prerequisites:** a disaster happens on a day and aid is paperwork filed later.
- **Likely misconception:** "I can date the form to when the storm hit and get the old rate." Correction: the event day is looked up from the event, not the form — and the core already enforces it (`disaster-aid.ts:389-394`).
- **First success:** filing late and seeing the receipt use the event day.
- **Teaching order:** event day → late filing → re-filing dedupe → forged id → stacking → history seal.
- **Safe practice:** a sandbox season with a recorded event; filings can be reset.

## Usability risks

- **The effective date is trusted** — prevention: label it record-only and show the event day on the receipt; recovery: the event card day line.
- **A duplicate filing pays twice** — prevention: show the dedupe key before submission; recovery: the receipt names the original filing.
- **Trust risk — history is rewritten by a late post** — prevention: the history seal compares hashes; recovery: the changed row is named.
- **Aid and insurance stack** — prevention: the stacking check is part of the receipt; recovery: both lines are shown.
- **The event day is confused with the filing day** — prevention: both labelled and visually distinct; recovery: the day line on the event card.
- **A missing claimed amount is read as zero** — prevention: an empty amount blocks submit with "enter the amount you lost"; recovery: the field error (`action-catalog.ts:2457-2460`).

## Emotional experience and pacing

- **Before:** worry about a late claim.
- **During:** a small frustration that the backdated date does not count, then understanding.
- **After:** fairness when the event day is used; concern if history moves.
- **Peak and ending:** the peak is the receipt paying once at the event-day rate; the ending is the history seal unchanged. Remove the fear that filing late loses the aid.

## Juice and feedback moments

- **Event day used** (level 1): the receipt line fills with the event date and rate; reduced motion: final line; sound: none.
- **Late claim paid once** (level 2): the amount settles and the dedupe key appears; reduced motion: static values; sound: one soft stamp, opt-in.
- **History rewrite or stacked aid — a finding** (level 3): the row is held amber with old and new values until acknowledged; reduced motion: static held row; sound: none — this must not feel like a reward.

## Open questions

- How long should the notice window be, and should the card show it in days or in seasons (`disaster-desk.tsx:99-107` shows days)?
- Should a student see the dedupe key at all, or only "already filed" with the original day and amount?
- When aid and insurance overlap, which line should pay first — and does the shared ceiling already answer that unambiguously (`disaster-aid.ts:373-375`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation — the action dialog previews on a copy (`action-dialog.tsx:427-428`, `:506-546`).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Eligibility and rates use the event's persisted day, never the filing day (`disaster-aid.ts:389-394`).
- [ ] A late filing inside the window pays exactly once at the correct amount.
- [ ] A second filing for the same event, field and year pays nothing (`registry/disaster-aid.ts:248-254`).
- [ ] Earlier snapshots, notices and ledger lines are byte-identical after the filing — engine behaviour, but no UI seal proves it.
- [ ] The same loss cannot collect both full aid and a full indemnity (`disaster-aid.ts:373-375`).
- [ ] The event picker shows the event day and field, and the effective date is labelled record-only and never used for eligibility.
- [ ] The receipt stays with event day, rate, amount, dedupe key and insurance verdict, plus a next action.
- [ ] A missing amount is an error, never zero; a duplicate pays nothing and names the original.
- [ ] The history seal compares hashes and names a changed row; "unchanged" is words, not just a colour.
- [ ] At 360 px there is no horizontal overflow, and a test asserts a backdated form still pays the event-day rate.

## Core dependencies (out of scope)

- Event scheduling, the event day and the notice window are engine authority; the UI reads and displays them (`disaster-aid.ts:384-410`).
- Aid eligibility, rates, dedupe and the shared recovery cap are engine authority; the UI shows the receipt (`registry/disaster-aid.ts:77`, `disaster-aid.ts:373-375`).
- Canonical history and hashing are core authority; the UI compares and reports, never recomputes.
- A caller-supplied `filedDay` cannot backdate a filing — enforced in the tool layer (`registry/compliance.ts:558-560`); the UI only labels the field.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
