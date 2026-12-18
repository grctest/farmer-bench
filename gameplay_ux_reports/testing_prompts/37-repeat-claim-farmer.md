# Repeat claim - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/37-repeat-claim-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Money desk lists policies with coverage, premium, deductible, status and an indemnity estimate, and the guided Insurance claim wizard can pick a policy, one of eight fixed causes, acres and a note, previewing that "the engine prices any indemnity". There is no claim timeline, no event picker, no claim-key preview, no "already exists" state, no visible notice window as a first-class value, no appeal card, and no coinsurance line anywhere in the frontend. A three-day flood therefore produces three indistinguishable filings with no surface that shows they collapsed into one claim. The record-keeping is likely correct in the engine; the player cannot see it.

## What the prompt asks for

- Dedupe claims per policy, event and year across all filings.
- Reject a late notice without a documented exception, with the window shown.
- Ignore caller amount and date on appeal, and show that they were ignored.
- Apply the coinsurance share to the indemnity and itemize it.
- Post cash and receivables once for the event, not three times.
- Make the existing claim visible so a repeat is never a surprise.
- Event picker lists recorded events by name and date, never an event id.
- Claim-key preview reads "Policy P-3 · Flood · year 2 — claim already filed (#C-118)" before submit.
- Description defaults to the event name, bounded at 240 characters with a counter; notice date defaults to the event date and is read-only outside the exception form.
- Appeal amount and date are read-only displays sourced from the claim record.
- Before commitment: claim-key verdict, notice window remaining and expected post-coinsurance indemnity labelled estimate.
- Filing ends in an in-dialog receipt with claim number, verdict, one money line or "No cash moves", and View claim / File another event.
- Notice form and appeal card share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with coverage, premium, status, indemnity estimate | partial | partial | partial | `src/_astro/src/game/insurance-plan.ts:155-223`; `src/_astro/src/game/finance-desk.tsx` policy table/detail drawer |
| Claim timeline grouped by event key | no | no | no | No claim timeline component; `src/_astro/src/game/insurance-plan.ts:30-32` has only lines and warnings |
| Event picker by name and date | no | no | no | `src/_astro/src/components/game/insurance-claim-wizard.tsx:156-168` offers eight fixed causes (`src/_astro/src/game/insurance-plan.ts:48-57`) |
| Claim-key preview / "already exists" state | no | no | no | `src/_astro/src/components/game/insurance-claim-wizard.tsx:93-113` previews plan lines only |
| Duplicate-claim check before submit | no | partial | no | No UI reads a dedupe identity; the wizard always opens the same claim action |
| Late-notice rejection with window shown | partial | partial | no | `src/_astro/src/game/insurance-plan.ts:188-196` warns only for policy fields named due/deadline/appeal and only within 14 days |
| Appeal card with amount/date shown as ignored | no | partial | no | No appeal card; the appeal is a Manual-only tool |
| Coinsurance applied and itemized | no | no | no | No "coinsurance" string exists anywhere in `src/_astro/src/` |
| Single posting receipt "posted once for event" | partial | partial | no | Generic receipt at `src/_astro/src/components/game/action-dialog.tsx:263-290`, no event grouping |
| Second indemnity flagged as a finding | no | no | no | No held/finding row for insurance in any desk |
| Notice date read-only with exception form | no | no | no | The wizard has no date input at all |
| Description bounded at 240 characters with counter | no | partial | no | `src/_astro/src/components/game/insurance-claim-wizard.tsx:185-197` note input caps at 160 characters, no counter |
| Mode / autonomy label on the claim surface | partial | partial | partial | HUD mode in `src/_astro/src/components/game/farm-summary.tsx`; the wizard carries none |

## Gaps

- The wizard's plan is built from policy, acres and cause only (`src/_astro/src/components/game/insurance-claim-wizard.tsx:31-56`); there is no event field, no claim key and no "already exists" verdict.
- `src/_astro/src/game/insurance-plan.ts:139-153` picks the first field matching `indemnity|payout`, which is a record scalar, not a settled cheque; gross / coinsurance / net are never represented.
- The notice window is not first-class: `src/_astro/src/game/insurance-plan.ts:188-196` depends on a field *name* matching due/deadline/daysUntil/appeal and ignores anything more than 14 days away.
- The fixed eight-cause list (`src/_astro/src/game/insurance-plan.ts:48-57`) is not the policy's recorded events; three days of one flood produce three indistinguishable filings.
- `src/_astro/src/components/game/insurance-claim-wizard.tsx:193` bound is 160 characters, not the prompt's 240, with no counter shown.
- No appeal card: the wizard opens the claim action only (`src/_astro/src/components/game/insurance-claim-wizard.tsx:59-73`), and no appeal action is present in the guided catalog.
- The generic preview (`src/_astro/src/components/game/insurance-claim-wizard.tsx:93-113`) cannot say "already filed — opens #C-118" or "posted once".
- Policy choices show raw record ids in monospace (`src/_astro/src/components/game/insurance-claim-wizard.tsx:126-147`); there is no friendly name or event grouping.
- No held/not-held insurance ledger exists, so a second posting would not be flagged.

## Proposed UX

- **Insurance desk (Money tab):** policy cards first; selecting one reveals three stacked zones — claim timeline, notice form, indemnity ticket — and nothing else at once.
- **Policy card:** coverage, premium, deductible, expiry as `day 143 (May 23)`, `2 events on record`, and a notice-window pill only while an event is open. Keep status words in text.
- **Claim history timeline:** one group per event key with header `Flood · year 2 · claim #C-118`; filings inside as rows (`notice received — no new claim`, `appeal filed`, `settled day 143`). Duplicates carry a `no new claim` chip, not a new number.
- **Notice form:** event picker of recorded events (`Flood — day 143`), description prefilled from the event name with a 240-character counter, and a live footer `P-3 · Flood · year 2 — claim already filed (#C-118)` or `— new claim`.
- **Repeat state:** when the key exists, the primary button becomes `View claim` with a secondary `Appeal`; Submit is never disabled without a sentence saying why.
- **Appeal card:** reason text; amount and date rendered read-only with the record values and the line `comes from the claim record`. After submit: `Your amount and date entries were ignored`.
- **Indemnity ticket:** gross, `Coinsurance 80% — $1,200`, net, footer `posted once for event Flood · year 2`. A second posting row is held with a finding banner, never shown as a bigger number.
- **Late notice:** replace the form with `The notice window closed 2 days after the event (day 143)` and an `Exception` secondary; keep the window dates visible.
- **In-dialog receipt:** after filing, the form becomes the receipt — claim number, event, verdict (`filed` / `duplicate grouped` / `rejected late`), one money line or `No cash moves`, and `View claim` / `File another event`.
- **Flow:** policy → notice → key preview says exists → view or appeal → ticket → timeline shows three notices and one claim. **Empty state:** "No claims on this policy. A loss notice starts one."
- Reuse the action dialog shell, policy table, journal, records and glossary; add no new desk.

## Data and server needs

- Add a claim-desk projection with per-policy `noticeWindow {eventKey, closesDay, daysLeft}`, `events[] {eventKey, claimId, status, grossCents, coinsurancePct, netCents, postedDay, postedOnce, filings[]}` and `appeal {filedDay, daysLeft, ignoredArgs}`.
- Project the engine's dedupe identity and settled key instead of re-deriving them in the client.
- Extend the claim preview with `claimKey`, `claimExists`, `noticeDaysLeft`, `expectedGrossCents`, `coinsurancePct`, `expectedNetCents` and an estimate marker; return "Estimate unavailable" when the engine has no figure.
- Carry `eventId` and `claimId` into the notice form so the event is chosen, never typed.
- Add `eventKey` and `postedOnce` to the inbox/journal projection so the receipt is inspectable.
- Keep claim identity, readiness, notice window and coinsurance engine-owned; the UI never computes an indemnity. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); policy and claim amounts are player-visible.

## Accessibility

- The notice countdown is text (`closes in 3 days — day 143 (May 23)`) plus a bar, never colour alone.
- The timeline is an ordered list, one item per filing, keyboard-readable, with `aria-expanded` per event group and focus staying on the group header when it collapses.
- Ignored fields carry the word "ignored" beside the greyed value, not grey alone.
- Reduced motion: no stamp; the new notice row appears in place and ticket numbers are final.
- Money uses the shared formatter with currency; acres carry `ac`; dates pair day number with a calendar date.
- "Coinsurance" is spelled out first use: "your share of the loss, set by the policy".
- On a duplicate, focus moves to the existing-claim banner without an animation stealing it.
- At 360 px the key preview wraps under fields, timeline rows stack to one column, and every row action is at least 44 px tall.

## Player mental model and learnability

- **Prerequisites:** an event causes a loss, and a policy covers a share of it.
- **Likely misconception:** each day of a flood is a new claim, and more paperwork means more money. The event group and claim key correct it.
- **First success:** filing one notice and seeing exactly one claim appear.
- **Teaching order:** event → notice window → claim key → coinsurance → appeal.
- **Safe practice:** practice mode; a claim can be withdrawn before settlement.

## Usability risks

- **A repeat filing looks successful** — prevention: the key preview says "already exists" before submit and the button changes to `View claim`; recovery: the existing claim opens from the same spot.
- **The notice window is missed** — prevention: a countdown on the policy card; recovery: the exception path is explained with dates.
- **Appeal fields look editable** — prevention: read-only with the source named; recovery: record values shown.
- **A duplicate posting hides in the ledger** — prevention: the ticket says "posted once"; recovery: the timeline groups postings and a second is held as a finding.
- **Trust risk — the estimated indemnity read as the settled cheque** — prevention: estimate styling and "settled at review"; recovery: the ticket replaces it with gross, coinsurance and net.
- **Disabled-option risk — "already exists" greys out Submit** — prevention: the footer states the claim number and swaps Submit for View claim; recovery: the existing claim opens from the same spot.

## Emotional experience and pacing

- **Before:** the feeling that more paperwork means more money.
- **During:** the repeated discovery that the record is one claim, delivered without scolding.
- **After:** acceptance and trust in the ticket.
- **Peak and ending:** the peak is three notices in one timeline group with one claim; the ending is a single indemnity. Remove the feeling of being punished — the existing claim is offered, not hidden.

## Juice and feedback moments

- **Duplicate filing grouped** (level 2): the new notice settles into the existing event group with a "no new claim" chip; reduced motion: static row; sound: soft tick, opt-in.
- **Indemnity posts** (level 2): the ticket settles once with the coinsurance line and net ends exactly on the engine value; reduced motion: final numbers; sound: warm click, opt-in.
- **Second indemnity detected** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should the claim key be shown in full or as a short readable id such as `Flood · yr2 · #C-118`?
- How is a documented late-notice exception proven in the game — a record, a document or an adjuster visit?
- Does the player ever meet the adjuster as a character, or only as a timeline line?
- When several policies cover one event, does the timeline group per policy or per event?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Repeated filings for the same policy, event and year resolve to one claim.
- [ ] A late notice is rejected with the window shown, unless an exception is documented.
- [ ] Appeal amount and date overrides are ignored and shown as ignored.
- [ ] The coinsurance share is applied and itemized.
- [ ] Cash and receivables move once for the event.
- [ ] A second indemnity for the same event is flagged as a finding.
- [ ] No raw tool name, JSON or event/claim id appears as the primary label; ids appear only as secondary text.
- [ ] The notice form shows the claim-key verdict and window before submit; numbers are unit-labelled and a missing value reads "Estimate unavailable", never zero.
- [ ] Filing ends in an in-dialog receipt with claim number, verdict and money line, offering View claim and File another event.
- [ ] The notice form and appeal card share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.
- [ ] At 360 px the form and timeline have no horizontal overflow, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: a second filing for the same policy, event and year renders "already exists" and creates no second posting.

## Core dependencies (out of scope)

- Claim identity, readiness and appeals are engine authority; the UI shows the key and the decision.
- The notice window and coinsurance factor are engine rules; the UI displays them.
- Ledger posting is settlement; the UI never computes the indemnity.
- If the engine does not publish the expected indemnity, the preview shows "Estimate unavailable" rather than a number.
