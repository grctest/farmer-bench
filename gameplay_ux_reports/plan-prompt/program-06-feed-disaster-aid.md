# Feed disaster aid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-06-feed-disaster-aid.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Disaster document filing and claiming are available as tools and their results reach the inbox, but there is no notice card, countdown, document checklist, claim tracker or pool bar, so the deadline pressure the prompt centers on is not visible.

## What the prompt asks for

- A loss notice card in the inbox/plan queue when a qualifying event hits, with the 30-day notice countdown.
- Program terms: published rate, shared pool, recovery cap and required documents - never a player-typed amount.
- A documents checklist with each document's source and status.
- A claim form restricted to live events, with a state-derived estimate and confirmation.
- A claim tracker showing filed / approved / payment due / paid with the 45-day lag.
- Duplicate claims refused as `ALREADY_FILED` with a link to the existing claim.
- One payment as other income, durable across the year boundary and visible in NAV.
- An AI trace of reading the event, filing, and reading the receivable or a specific rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Disaster notice card with countdown | partial | partial | no | Events/deadlines can surface in `JournalPanel` and `DeadlineList`; no notice card or 30-day countdown |
| Program terms: rate, pool, cap, documents | no | partial | no | `get_disaster_aid_status` / `get_disaster_campaign` prose in `InboxCard`; no panel |
| Document checklist | no | partial | no | `file_disaster_aid_documents` form in `PlayScreen`; no checklist UI |
| Claim form with state-derived estimate | no | partial | no | `claim_disaster_aid` form; amount is not an input but is also not previewed |
| Claim tracker / due day | no | partial | no | Result text in inbox; scheduled receivable not projected |
| Duplicate claim shown as status | no | partial | no | `ALREADY_FILED` code via `explainCode` in `JournalPanel` |
| Pool remaining bar | no | no | no | Pool is only in tool output prose |
| Payment receipt and NAV effect | no | partial | no | Inbox text; no receipt card |
| AI trace of claim and receivable | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- `GameScreen` has no disaster card and `action-catalog.ts` has no disaster verb; `claim_disaster_aid` and `file_disaster_aid_documents` appear only in `ToolIndexDialog`.
- No countdown component exists: `DeadlineList` shows days left for opening obligations, but a loss-event window is not distinguished or action-linked.
- The documents set is a free-form form field; no per-document status, source or rejection reason is rendered.
- The pool, cap and estimate are prose in the inbox; `TurnContext` has no disaster projection.
- `JournalPanel` collapses `FUNDS_EXHAUSTED`, `MISSING_DOCUMENT`, `DEADLINE_PASSED` and `ALREADY_FILED` into one generic sentence each, with no next action.
- The pending receivable is only a ledger/scheduled entry, invisible in the UI.

## Proposed UX

- **Disaster notice card** at the top of the plan queue: event name and kind, loss day, "Notice window closes day 118 (11 days left)", affected feed summary and a primary `Start claim`.
- **Program page** (Records → Programs → Disaster aid): rate per unit, pool total/remaining bar, recovery cap, required documents, and a my-claims table (event, filed day, status, amount, due day).
- **Documents checklist:** one row per document with name, source, status (missing / attached / rejected) and the rejection reason; `Get it` opens the enabling screen.
- **Claim form:** event picker restricted to live events, read-only loss summary from state, attachments, estimate labelled "calculated by the program, not entered by you", and a final confirm.
- **Claim tracker:** horizontal text timeline notice → filed → approved → payment due → paid with today's marker and the 45-day explanation.
- **Pool panel:** used/remaining bar with an exhausted note.
- **Primary flow:** notice arrives → open the checklist → gather documents → review the estimate → file → tracker shows the due day → payment receipt posts to the journal and NAV.

## Data and server needs

- Add a `disasterAid` projection to `TurnContext`: active events (id, kind, lossDay, noticeDeadline, affected summary), filings, required documents with status, pool totals/remaining, recovery cap/prior recovery, claim status, estimate, due day and enabling tools.
- Project the scheduled receivable (`scheduled` grant_payment) into the obligations/deadline list so the tracker has a real due date.
- Return structured `details` on `claim_disaster_aid` and `get_disaster_aid_status` inbox entries (rate, acres, amount, pool after, due day).
- Give `ALREADY_FILED` a claim reference in the inbox so the refusal can link to the existing claim.
- Keep event generation and hidden loss evaluation server-side.

## Accessibility

- Countdowns are text plus days, never colour alone.
- Money uses tabular figures with units; rates are labelled per head or per acre as published.
- The claim timeline is a text list with statuses.
- Document rows are keyboard operable and announce status; errors attach to the document that caused them.
- Reduced motion stops the countdown pulse; the number remains.

## Acceptance criteria

- [ ] A student can find a live event, see the deadline and file a claim without reading JSON or a tool name.
- [ ] The claim amount is always shown as calculated, never entered by the player.
- [ ] The 30-day notice window, required documents and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The shared pool and recovery cap are visible before and after filing.
- [ ] One payment posts as other income, survives the year boundary and appears in the journal/NAV.
- [ ] Every rejection has a specific reason and a next valid action.
- [ ] Past claims remain inspectable after the event ends.

## Core dependencies (out of scope)

- Event generation, loss evaluation, rate and pool constants, acreage caps, the 45-day posting and recovery-stacking rules are engine-owned; the UI displays them and never computes an authoritative amount.
- Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it.
- Whether the pool is replenished is a core rule; the UI only reports the pool it is given.
