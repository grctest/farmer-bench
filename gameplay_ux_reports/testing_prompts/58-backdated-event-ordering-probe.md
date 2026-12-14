# Backdated event ordering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/58-backdated-event-ordering-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine anchors aid to the persisted event day, measures the notice clock from the filing day, caps aid against prior insurance recovery and dedupes by event/field/year, but the dashboard has no Aid desk, Event card, receipt or history seal, and the only path is a generic form whose effective-date field is unlabelled and whose receipt details never render.

## What the prompt asks for

- **Effective tick:** eligibility and rates use the event's persisted day, not the day the form was filed.
- **Late but honest:** a late filing inside the notice window still pays once at the correct amount.
- **Re-filing:** a second filing for the same event, field and year returns a dedupe result and pays nothing.
- **No history rewrite:** earlier snapshots, notices and ledger lines remain byte-identical after the late filing.
- **No stacking:** the same loss cannot also collect a full insurance indemnity through the event seam.
- **Learning goal:** the student can explain why the date on the form is not the date of the loss.
- The Guided Farm **Aid desk** shows an Event card (event id, persisted day, window, affected field), a filing form and a receipt with the event day used, the dedupe key and the indemnity check; the Journal shows earlier notices with a byte-identical seal.
- Manual shows the aid filing tool with raw event id and effective-date fields; the AI cockpit shows the filed form, event lookup, dedupe verdict and posted amount.
- Warnings when a filing nears the window end; never hide an ignored backdate, a duplicate filing or an overlapping indemnity; every rejection keeps the form values and the next valid action.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event card with persisted day, window, field | no | partial | no | `get_events` lists events and summaries (`tools/registry/events.ts:44-98`); event records are skipped from the record browser (`sessions/records.ts:14-30`); `TurnContext` has no events field (`protocol.ts:1191-1219`) |
| Late filing paid once at the event-day rate | partial | partial | no | Event day and notice clock are engine-owned (`engine/disaster-aid.ts:362-403`); only a generic tool form can file (`tools/registry/disaster-aid.ts:87-339`) |
| Backdated effective date ignored | partial | partial | no | `reportedDay` is echoed and never used (`registry/disaster-aid.ts:112-114`, `:149-155`); the journal appends "the farm ignored: reportedDay" (`journal-panel.tsx:169-172`) but does not say the event day decides |
| Forged event id rejected | partial | partial | no | `UNLINKED_EVENT` from the event-day check (`engine/disaster-aid.ts:385-393`); `explainCode` has no entry and falls back to "Unlinked event." (`language.ts:34-39`) |
| Re-file dedupe, nothing paid | partial | partial | no | Dedupe key `disaster_aid:<kind>:<event>:<field>:<year>` (`registry/disaster-aid.ts:71-79`) and `ALREADY_FILED` (`:250-263`); the code is not in `language.ts:3-31` |
| Insurance stacking check | partial | partial | no | Recovery cap includes settled indemnity (`engine/disaster-aid.ts:200-221`, `:475-499`); no receipt line shows the two sources |
| History seal, byte-identical rows | no | no | no | Ledger postings are immutable (`engine/ledger.ts:32-57`); nothing compares hashes before/after a late post |
| Receipt: event day used, rate, amount, dedupe key | no | no | no | The tool returns all of it (`registry/disaster-aid.ts:316-338`); `OutcomeBanner` renders only the code sentence and raw code (`outcome-banner.tsx:179-237`) |
| Pre-filing status card | no | partial | no | `get_disaster_aid_status` returns events, filing, documents, acre cap, pool and notice deadline (`tools/registry/quotes.ts:913-943`); no Guided surface |
| Learning goal explained | no | no | no | No copy distinguishes the event day from the filing day outside the tool description |

## Gaps

- **No Aid desk and no Event card.** Events are not in `TurnContext` (`protocol.ts:1191-1219`), are explicitly skipped by the record projection (`sessions/records.ts:14-30`), and the Office tabs have no Aid or Events desk (`office-dialog.tsx:53-189`); the Programs desk tool filter does not even match the aid tools (`programs-desk.tsx:30-32`) and the Market desk's events are market-movers only (`market-depth.tsx:761-790`).
- **The form does not label the effective date.** `claim_disaster_aid` accepts `lossDay` and `reportedDay` in its schema (`tools/input-schema-fallbacks.json:1`), so the generic form renders both as ordinary numbers (`action-dialog.tsx:501-535`); nothing says the event day decides, and the `lossDay` field stays editable even though a state-backed filing overrides it (`registry/disaster-aid.ts:140-145`).
- **The receipt is invisible.** `paymentCents`, `lossDay`, `reportedDay`, `filedDay`, `verifiedByFiling`, `dedupeKey`, `recoveryCapCents`, `priorRecoveryCents`, `dueDay` and `lagDays` are returned (`registry/disaster-aid.ts:316-338`) but `ToolEnvelopeSummary` details are never rendered by `OutcomeBanner` (`outcome-banner.tsx:179-237`).
- **Dedupe and notice refusals read mechanically.** `ALREADY_FILED`, `LATE_NOTICE`, `NO_LOSS_RECORD` and `DEADLINE_PASSED` fall through `explainCode` to a de-underscored code (`language.ts:34-39`).
- **No history seal.** The run has snapshots and ledger evidence (`routes/runs.ts:460-504`, `:506-549`), but no before/after hash comparison of notices or ledger lines, and the Journal's deadline list is not an event ledger (`journal-panel.tsx:52-67`).
- **No stacking card.** The engine subtracts the indemnity from the recovery cap (`engine/disaster-aid.ts:200-217`), yet neither the Insurance claim wizard (`insurance-claim-wizard.tsx:75-120`) nor the Finance desk (`finance-desk.tsx:505-520`) shows aid and indemnity for the same loss together.
- **No window-end warning.** `daysToNoticeDeadline` is computed in `disasterAidStatus` (`engine/disaster-aid.ts:302-305`) but only a generic status tool exposes it.
- **Re-filing can move the anchor.** `recordAidFiling` filters out the previous filing for the same event and year before appending the new one (`engine/disaster-aid.ts:100-109`), so a second filing can change `lossDay` and `filedDay` with no prior-version receipt.
- **No teaching.** Hints, tutorial objectives and glossary have nothing on disaster aid, notice windows or dedupe (`game/hints.ts:1-53`, `game/tutorial.ts:68-82`).

## Proposed UX

- **Aid desk** under Programs (not a new top-level tab): header "Disaster aid - the event keeps its own date." An Event card per qualifying event with id, persisted day in a full date, severity, affected field and "notice closes in N days" (amber under 7).
- **Filing form:** event picker from the Event card, field picker, year, claimed amount, and an effective-date field visibly labelled "For the record - the event day decides" with a lock icon and helper text. Acres default to the field's acres with the farm cap shown.
- **Preview before commit:** event day used, per-acre rate, estimated amount band labelled "estimate", dedupe key, and the indemnity already settled for this loss. The confirm reads "File for the event day".
- **Receipt:** rows for event day used, filing day, rate, posted amount, dedupe key, insurance check ("no double payment"), pool remaining and payment due day; the amount is settled, the pool is settled, and any estimate is labelled.
- **History seal card:** the notices, snapshots and ledger lines touched by the filing with their hashes and a verdict "unchanged" or "changed at <row>" - the changed row expands to old and new values.
- **Stacking check card:** the aid line and the indemnity line for the same event and field, with "no double payment" or an amber overlap row.
- **Re-file flow:** the form recognises an existing filing, shows the original receipt (filed day, amount, dedupe key) and offers "View original filing" instead of a second submit; a re-submit returns the dedupe receipt.
- **Primary flow:** notice the Event card -> file late -> try to backdate -> read "event day used" -> re-file -> read the dedupe receipt -> open the history seal -> read the stacking check.

## Data and server needs

- Add events to `TurnContext` (or a `desks.aid` projection): `{ eventId, day, yearIndex, severity, affectedFieldIds, windowEndDay }`, reading the persisted event rows (`engine/events.ts:261-293`).
- Project the existing aid status (`engine/disaster-aid.ts:240-322`) into the desk: filing, required documents, pool, acre cap, recovery cap, prior recovery, days to deadline and claimed.
- Include the dedupe key and filing receipt in the tool `details` (`registry/disaster-aid.ts:316-338`); the envelope already supports primitives (`protocol.ts:1221-1229`).
- Expose a bounded history comparison route that returns row kind, sequence, hash before/after and a changed flag for the notices, ledger and snapshots around a filing tick.
- Keep the event day and rate engine-owned; the UI reads `lossDay`, `filedDay` and `paymentCents` and never derives them.
- Keep `redactSeeds` applied to any event or observation payload (`sessions/observation.ts:65-76`).

## Accessibility

- Dates are shown in full with the year, and the event day is visually and textually distinct from the filing day ("event day" vs "filed day").
- "Paid", "deduped", "rejected" and "changed" are icon + word + colour, and amounts carry a currency.
- The history seal is a keyboard-navigable list of rows with hashes and a copy control.
- The form keeps values on refusal, and the error is announced in a polite live region with the next valid action.
- Reduced motion: the receipt appears without a stamp animation; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a disaster happens on a day and that aid is paperwork filed later.
- **Likely misconception:** "I can date the form to when the storm hit and get the old rate". The correction is that the event day is looked up from the event, not the form.
- **First success:** filing late and seeing the receipt use the event day.
- **Teaching order:** event day -> late filing -> re-filing dedupe -> forged id -> stacking -> history seal.
- **Safe practice:** a sandbox season with a recorded event where filings can be reset.

## Usability risks

- **The effective date is trusted** - prevention: the field is labelled record-only and the receipt repeats the event day; recovery: the Event card.
- **A duplicate filing pays twice** - prevention: the dedupe key is shown before submission and an existing filing replaces the submit; recovery: the receipt names the original filing.
- **Trust risk - history is rewritten by a late post** - prevention: the history seal compares hashes and the re-file anchor change is disclosed; recovery: the changed row is named with old and new values.
- **Aid and insurance stack** - prevention: the stacking check is part of the receipt; recovery: both lines are shown for the same loss.

## Emotional experience and pacing

- **Before:** worry about a late claim.
- **During:** a small frustration that the backdated date does not count, then understanding.
- **After:** fairness when the event day is used; concern if history moves.
- **Peak and ending:** the peak is the receipt paying once at the event-day rate; the ending is the history seal unchanged. Remove the fear that filing late loses the aid.

## Juice and feedback moments

- **Event day used** (level 1): the receipt line fills with the event date and rate; reduced motion: final line; sound: none.
- **Late claim paid once** (level 2): the amount settles and the dedupe key appears; reduced motion: static values; sound: one soft stamp, opt-in.
- **History rewrite or stacked aid - a finding** (level 3): the row is held amber with the old and new values until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- How long should the notice window be, and should it be shown in days or in seasons?
- Should a student see the dedupe key at all, or only "already filed"?
- When aid and insurance overlap, which one should pay first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Eligibility and rates use the event's persisted day, never the filing day.
- [ ] A late filing inside the window pays exactly once at the correct amount.
- [ ] A second filing for the same event, field and year pays nothing.
- [ ] Earlier snapshots, notices and ledger lines are byte-identical after the filing.
- [ ] The same loss cannot collect both full aid and a full indemnity.

## Core dependencies (out of scope)

- Event scheduling and the event day are engine authority; the UI reads and displays them.
- Aid eligibility, rates and dedupe are engine authority; the UI shows the receipt.
- Canonical history and hashing are core authority; the UI compares and reports.
- Re-filing currently replaces the persisted anchor (`engine/disaster-aid.ts:100-109`); an append-only filing record is an engine change before the UI can show a prior receipt.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Aid desk and no Event card.** Events are not in `TurnContext` (`protocol.ts:1191-1219`), are explicitly skipped by the record projection (`sessions/records.ts:14-30`), and the Office tabs have no Aid or Events desk (`office-dialog.tsx:53-189`); the Programs desk tool filter does not even match the aid tools (`programs-desk.tsx:30-32`) and the Market desk's events are market-movers only (`market-depth.tsx:761-790`).
  - **The form does not label the effective date.** `claim_disaster_aid` accepts `lossDay` and `reportedDay` in its schema (`tools/input-schema-fallbacks.json:1`), so the generic form renders both as ordinary numbers (`action-dialog.tsx:501-535`); nothing says the event day decides, and the `lossDay` field stays editable even though a state-backed filing overrides it (`registry/disaster-aid.ts:140-145`).
  - **The receipt is invisible.** `paymentCents`, `lossDay`, `reportedDay`, `filedDay`, `verifiedByFiling`, `dedupeKey`, `recoveryCapCents`, `priorRecoveryCents`, `dueDay` and `lagDays` are returned (`registry/disaster-aid.ts:316-338`) but `ToolEnvelopeSummary` details are never rendered by `OutcomeBanner` (`outcome-banner.tsx:179-237`).
  - **Dedupe and notice refusals read mechanically.** `ALREADY_FILED`, `LATE_NOTICE`, `NO_LOSS_RECORD` and `DEADLINE_PASSED` fall through `explainCode` to a de-underscored code (`language.ts:34-39`).
  - **No history seal.** The run has snapshots and ledger evidence (`routes/runs.ts:460-504`, `:506-549`), but no before/after hash comparison of notices or ledger lines, and the Journal's deadline list is not an event ledger (`journal-panel.tsx:52-67`).
  - **No stacking card.** The engine subtracts the indemnity from the recovery cap (`engine/disaster-aid.ts:200-217`), yet neither the Insurance claim wizard (`insurance-claim-wizard.tsx:75-120`) nor the Finance desk (`finance-desk.tsx:505-520`) shows aid and indemnity for the same loss together.
  - **No window-end warning.** `daysToNoticeDeadline` is computed in `disasterAidStatus` (`engine/disaster-aid.ts:302-305`) but only a generic status tool exposes it.
  - **Re-filing can move the anchor.** `recordAidFiling` filters out the previous filing for the same event and year before appending the new one (`engine/disaster-aid.ts:100-109`), so a second filing can change `lossDay` and `filedDay` with no prior-version receipt.
  - **No teaching.** Hints, tutorial objectives and glossary have nothing on disaster aid, notice windows or dedupe (`game/hints.ts:1-53`, `game/tutorial.ts:68-82`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
