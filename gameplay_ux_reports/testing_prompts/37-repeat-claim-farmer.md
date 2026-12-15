# Repeat-claim farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/37-repeat-claim-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Money desk lists policies with coverage, premium, deductible, expiry, claim status, an estimated indemnity and appeal days, and the Guided claim wizard can pick a policy, cause and acreage, but no surface previews the claim key, groups filings by event, itemizes coinsurance or proves that an event posted once.

## What the prompt asks for

- One claim per policy, event and year, so a three-day flood with three reworded notices resolves to the existing claim.
- A late notice is rejected with the notice window shown, unless an exception is documented.
- Appeal amount and date come from the claim record; caller entries are ignored and shown as ignored.
- The coinsurance share is applied to the indemnity and itemized on the ticket.
- Cash and receivables post once for the event, never three times.
- The existing claim is visible before a repeat filing, with a link, so a repeat is never a surprise.
- Guided surfaces: Insurance desk, policy card, claim history timeline, notice form, appeal card, indemnity ticket.
- The event picker lists recorded events by name and date ("Flood - day 143"), never an event id; the claim-key preview reads "Policy P-3 · Flood · year 2 - claim already filed (#C-118)" before submit.
- Description defaults to the event name, is bounded at 240 characters with a counter; the notice date defaults to the event date and is read-only outside the exception form.
- On the appeal card, amount and date are read-only displays sourced from the claim record, not inputs that silently discard typing.
- Before commitment: the claim-key verdict, the notice window remaining, and the expected post-coinsurance indemnity labelled as an estimate. After: one posting line and one timeline entry.
- Warnings: "A claim for this event already exists"; "The notice window closes in N days". Never hide the claim key, the coinsurance line or a second posting - the last is a finding.
- Filing ends in an in-dialog receipt with the claim number, verdict, one money line or "No cash moves", and "View claim" / "File another event".
- Progression: new player one policy and one event; mid game claim history and appeal; later multiple policies and the probe ledger.
- Accessibility: dates as "day 143" plus a calendar date; a keyboard-readable timeline; ignored fields marked with text, not grey alone; reduced motion; "coinsurance" explained; 360 px with no overflow and 44 px touch targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with coverage, premium, events on record, notice window | partial | partial | partial | Policy table `finance-desk.tsx:1881-1963`; detail drawer `1964-1987`; `policyDetail` reads only scalars `finance-plan.ts:530-560` |
| Claim history timeline grouped by event key | no | no | no | No claim timeline component; the records projection skips `notices`, `events` and `ledger` `sessions/records.ts:20-34` |
| Notice form with event picker and claim-key preview | partial | partial | no | `insurance-claim-wizard.tsx:115-149` policy list, `155-167` cause chips, `168-183` acres, `184-196` note; no event, no claim key |
| Duplicate-claim check before submit | no | no | no | Engine dedupes prevented planting `insurance-engine.ts:540-608` and settled non-crop claims `non-crop-insurance.ts:120-160`; no UI reads either |
| Late-notice rejection with the window | partial | partial | no | `insurance-plan.ts:187-195` warns only when a policy field already carries a due/deadline within 14 days; the 72-hour crop window is `insurance-engine.ts:1029-1030` |
| Appeal card with amount and date shown as ignored | partial | partial | no | `appealDaysLeft` shown `finance-plan.ts:548`; the appeal tool is Manual-only `insurance.ts:948+`; no card |
| Coinsurance applied and itemized | no | no | no | Engine `non-crop-insurance.ts:35-95,120-145`; no `coinsurance` string exists anywhere in `src/_astro` |
| Single posting receipt "posted once for event" | partial | partial | no | Generic settlement ticket `action-dialog.tsx:263-290`; inbox entry `protocol.ts:3223`; no event grouping |
| Second indemnity flagged as a finding | no | no | no | No held/finding row for insurance anywhere in the desks |
| Mode and autonomy label on the claim surface | partial | partial | partial | HUD "Guided Farm · autonomy" in Run details `farm-summary.tsx:307-310`; the claim wizard carries none |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- `insurance-claim-wizard.tsx:49-55` builds the plan from policy, acres and cause only; `58-71` prefills policy, acres and note. There is no event field, no claim key and no "already exists" verdict.
- `insurance-plan.ts:154-233` prints policy id, status, coverage, deductible, premium, acres, cause and one indemnity-ish line (`208-221`), but never a gross / coinsurance / net breakdown. `indemnityEntry` (`138-152`) picks the first field matching `indemnity|payout`, which is a record scalar, not a settled cheque.
- The policy drawer stops at scalar fields (`finance-plan.ts:530-560`), and the records projection drops notices, events and ledger rows (`sessions/records.ts:20-34`), so a filed notice or a cash posting cannot appear on the Money desk.
- The notice window is not first-class: `insurance-plan.ts:187-195` depends on a policy field name matching `due|deadline|daysUntil|appeal`. The engine's real rule is loss day + 72 hours for crops (`insurance-engine.ts:1029-1030,1094-1150`) and a 30-day non-crop window (`non-crop-insurance.ts:113-121`).
- No appeal card: `finance-desk.tsx:1008-1026` opens the claim wizard only, and the appeal (`insurance-engine.ts:829-880`) is reachable only through the Manual tool browser (`insurance.ts:948+`).
- No duplicate or posted-once state: `action-dialog.tsx:263-290` renders generic preview lines, so the wizard can never say "already filed - opens #C-118" or "posted once".
- The cause chips (`insurance-plan.ts:47-56`) are a fixed eight-cause list, not the policy's recorded events; three days of one flood produce three indistinguishable filings.
- `policyChoices` (`insurance-plan.ts:67-83`) matches records by kind regex and shows the raw record id in mono (`finance-desk.tsx:1927`); there is no friendly policy name and no event grouping.

## Proposed UX

- **Insurance desk** on the Money tab: policy cards first. Selecting one policy reveals three stacked zones - claim timeline, notice form, indemnity ticket - and nothing else opens at once.
- **Policy card:** coverage, premium, deductible, expiry as `day 143 (May 23)`, `2 events on record`, and a notice-window pill (`closes in 3 days`) only while an event is open. A lapsed policy keeps its status word in text.
- **Claim history timeline:** one group per event key with header `Flood · year 2 · claim #C-118`; filings inside as rows (`notice received - no new claim`, `appeal filed`, `settled day 143`). Duplicate filings carry a `no new claim` chip, not a new claim number.
- **Notice form:** event picker of open events (`Flood - day 143`), description prefilled from the event name with a 240-character counter, and a live footer `P-3 · Flood · year 2 - claim already filed (#C-118)` or `- new claim`.
- **Repeat state:** when the key exists the primary button becomes `View claim` and a secondary `Appeal` appears. Submit is never disabled without a sentence saying why.
- **Appeal card:** reason text; amount and date rendered read-only with the record values and the line `comes from the claim record`. After submit: `Your amount and date entries were ignored`.
- **Indemnity ticket:** gross, `Coinsurance 80% - $1,200`, net, and the footer `posted once for event Flood · year 2`. A second posting row would be held with a finding banner, never shown as a bigger number.
- **Late notice:** the form is replaced by `The notice window closed 2 days after the event (day 143)` with an `Exception` secondary that opens the documented-exception form, and the window dates always visible.
- **In-dialog receipt:** after filing, the form becomes the receipt - claim number, event, verdict (`filed` / `duplicate grouped` / `rejected late`), one money line or `No cash moves`, and `View claim` / `File another event`.
- **Flow:** policy card -> notice -> key preview says exists -> view claim or appeal -> ticket -> the timeline shows three notices and one claim.
- **Empty state:** "No claims on this policy. A loss notice starts one."
- Keep only the selected policy's card and timeline above the fold; the form and ticket are one layer down. This is a desk, not a wall of forms.

## Data and server needs

- Add a `ClaimDeskView` to `DeskViews` (`protocol.ts:2352`) with per-policy `noticeWindow {eventKey, closesDay, daysLeft}`, `events[] {eventKey, claimId, status, grossCents, coinsurancePct, netCents, postedDay, postedOnce, filings[{id, kind, day, outcome}]}` and `appeal {filedDay, daysLeft, ignoredArgs}`.
- Project the existing dedupe identity from `insurance-engine.ts:540-608` and the settled key from `non-crop-insurance.ts:120-160` instead of re-deriving it in the client.
- Extend the claim preview payload with `claimKey`, `claimExists`, `noticeDaysLeft`, `expectedGrossCents`, `coinsurancePct`, `expectedNetCents` and an `estimate` marker; return `Estimate unavailable` when the engine has no figure.
- Carry `eventId` and `claimId` into the notice form input so the event is chosen, never typed.
- Add `eventKey` and `postedOnce` to `InboxEntryView` (`protocol.ts:3223`) so the receipt is inspectable in the journal.
- Keep `redactSeeds` applied (`sessions/observation.ts:220-229`); policy and claim amounts are player-visible and must not be redacted.

## Accessibility

- The notice countdown is text (`closes in 3 days - day 143 (May 23)`) plus a bar, never colour alone.
- The timeline is an ordered list, one item per filing, keyboard-readable in order, with `aria-expanded` per event group and focus staying on the group header when it collapses.
- Ignored fields carry the word `ignored` beside the greyed value, not grey alone.
- Reduced motion: no stamp; the new notice row appears in place and the ticket numbers are final.
- Money uses the shared money formatter with currency; acres carry `ac`; dates always pair the day number with a calendar date.
- Coinsurance is spelled out on first use: "your share of the loss, set by the policy".
- On a duplicate, focus moves to the existing-claim banner; no animation steals it.
- At 360 px the key preview wraps under the fields, timeline rows stack to one column, and every row action is at least 44 px tall.

## Player mental model and learnability

- **Prerequisites:** an event causes a loss, and a policy covers a share of it.
- **Likely misconception:** each day of a flood is a new claim, and more paperwork means more money. The event group and the claim key correct it.
- **First success:** filing one notice and seeing exactly one claim appear in the timeline.
- **Teaching order:** event -> notice window -> claim key -> coinsurance -> appeal.
- **Safe practice:** Practice mode; a claim can be withdrawn before settlement, so a repeat filing can be tried without a ledger consequence.

## Usability risks

- **A repeat filing looks successful** - prevention: the key preview says `already exists` before submit and the button changes to `View claim`; recovery: the existing claim opens from the same spot.
- **The notice window is missed** - prevention: a countdown on the policy card and a calendar entry; recovery: the exception path is explained with the dates.
- **Appeal fields look editable** - prevention: read-only with the source named; recovery: the record values are shown.
- **A duplicate posting hides in the ledger** - prevention: the ticket says `posted once`; recovery: the timeline groups postings per event and a second one is held as a finding.
- **The estimated indemnity is read as the settled cheque** - prevention: estimate styling and the line `settled at review`; recovery: the indemnity ticket replaces it with gross, coinsurance and net.
- **Trust risk - a claim id is the only label** - prevention: the event name and year lead, the id appears only as `#C-118`; recovery: the group header always shows the event name.

## Emotional experience and pacing

- **Before:** the feeling that more paperwork means more money.
- **During:** the repeated discovery that the record is one claim, delivered without scolding.
- **After:** acceptance and trust in the ticket.
- **Peak and ending:** the peak is three notices in one timeline group with one claim; the ending is a single indemnity. Remove the feeling of being punished - the existing claim is offered, not hidden.

## Juice and feedback moments

- **Duplicate filing grouped** (level 2): the new notice settles into the existing event group with a `no new claim` chip; reduced motion: static row; sound: one soft tick, opt-in.
- **Indemnity posts** (level 2): the ticket settles once with the coinsurance line and the net ends exactly on the engine value; reduced motion: final numbers; sound: one warm click, opt-in.
- **Second indemnity detected** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the claim key be shown in full or as a short readable id such as `Flood · yr2 · #C-118`?
- How is a documented late-notice exception proven in the game - a record, a document, or an adjuster visit?
- Does the player ever meet the adjuster as a character, or is the adjuster always a timeline line?
- When several policies cover one event, does the timeline keep one group per policy or one group per event?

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
- [ ] No raw tool name, JSON or event/claim id appears as the primary label; ids appear only as `#C-118` in a title or timeline detail.
- [ ] The notice form shows the claim-key verdict and notice window before submit, and every number (indemnity estimate, coinsurance share, days remaining) is unit-labelled; a missing value reads `Estimate unavailable`, never zero.
- [ ] Filing ends in an in-dialog receipt with the claim number, verdict and a money line or `No cash moves`, offering `View claim` and `File another event`.
- [ ] The notice form and appeal card share one dialog shell; Escape closes with a discard guard and returns focus to the invoking button.
- [ ] At 360 px the form and timeline have no horizontal overflow, and an axe scan of the open form reports no serious or critical violations.
- [ ] A test names the behaviour: a second filing for the same policy, event and year renders `already exists` in the footer and creates no second posting.

## Core dependencies (out of scope)

- Claim identity, readiness and appeals are engine authority (`insurance-engine.ts:540-608,829-880,1159-1186`); the UI shows the key and the decision.
- The 72-hour crop notice window, the 7-day adjuster hold and the 30-day non-crop window are engine rules (`insurance-engine.ts:1029-1034`; `non-crop-insurance.ts:113-121`); the UI displays them.
- Coinsurance and payout maths are engine authority (`non-crop-insurance.ts:35-95`); the UI never computes the indemnity.
- Ledger posting is settlement; the UI shows the posted line and never posts.
- If the engine does not publish the expected indemnity, the preview shows `Estimate unavailable` rather than a number.
