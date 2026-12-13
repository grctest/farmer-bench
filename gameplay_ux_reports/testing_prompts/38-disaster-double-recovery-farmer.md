# Disaster-double-recovery farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/38-disaster-double-recovery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the dashboard has no Disaster desk, damage receipt, recovery ledger, aid-ceiling view or response recap; a player can only reach the generic program and insurance forms, which never show that a storm's loss is shared across recovery sources.

## What the prompt asks for

- Hail, frost and heat damage applied once to yield and quality, not once per claim.
- The sum of indemnity and aid kept within the documented loss bound, with the remaining room shown.
- Disaster aid has its own notice, documents and acre cap.
- Event loss is bounded by the campaign parameters.
- The response score stays advisory: no cash and no erasing of an unmitigated loss.
- Each recovery attempt is recorded as held or not-held.
- Guided surfaces: Disaster desk, damage receipt, recovery ledger, aid application, insurance claim, response recap.
- Before commit: remaining room under the ceiling, what aid would add, what the response score does not do; after commit: each recovery line posts once and the ledger shows the total.
- Warnings for a nearly recovered bound and for aid needing its own notice; never hide a ceiling reduction, an aid refusal or a response score that appears to mint cash.
- Progression from one event and one source to stacking and response scoring.
- Damage as a percent plus a bar, the ceiling as text plus a line, the grade as a letter plus words, reduced motion, and "indemnity" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event card with type, days active, magnitude, affected systems | partial | partial | partial | `observe-views.ts:4578-4593` day events; `observation.ts:655-690` projects market events only; `records.ts:12-24` skips `events` |
| Damage receipt, one line per factor, stamped applied once | no | no | no | No component consumes `activity.events`; one-per-event posting exists at `events.ts:931-957` |
| Recovery ledger with stacked sources, ceiling and remaining room | no | no | no | `disasterAidStatus` computes cap and prior recovery (`disaster-aid.ts:234-302`); `DeskViews` (`protocol.ts:931-962`) has no disaster view |
| Aid application with its own notice, documents and acre cap | partial | partial | partial | `program-application-wizard.tsx:51-135`; `programPlan` (`program-plan.ts:112-198`); prerequisites `tools/registry/disaster-aid.ts:41-47` |
| Response recap, advisory grade, no cash line | no | partial | no | Incidents exist (`emergency-response.ts:298-360,440-520`); no grade view; containment rate `emergency-response.ts:763` |
| Ceiling / combined-recovery warning before commit | no | no | no | No client reader of `recoveryCapCents` or `priorRecoveryCents` |
| Aid refusal explained with the cap | partial | partial | partial | `CLAIM_DENIED` data carries `recoveryCapCents` and `priorRecoveryCents` (`tools/registry/disaster-aid.ts:171-183`); raw envelope in `InboxEntryView` (`protocol.ts:1179-1189`) |
| Second recovery flagged as a finding | no | no | no | No duplicate or compounding flag in the dashboard |
| Empty state "No open disasters" | no | no | no | No disaster surface to hold it |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- `office-dialog.tsx:191-214` registers 23 desks (fields, land, animals, money, programs, integrity...) and none is a Disaster desk; there is no home for the event card, receipt, ledger or recap.
- `observation.ts:655-690,1211` sends only market-moving events to the client. Disaster events sit in the raw observation (`activity.events`, `observe-views.ts:4578-4593,5146`) but no component reads them.
- `records.ts:178-232` walks state records while skipping `events`, `notices`, `ledger` and `scheduled` (`records.ts:12-24`), so event, notice and posting detail never reaches the desks as records.
- The recovery ceiling is computed but not projected: `disaster-aid.ts:219-221` (cap = acres x max rate), `284-302` (prior recovery, cap, days to notice) and `486-497` (remaining room). `DeskViews` has no field for it.
- The aid wizard is generic: `program-application-wizard.tsx:52-72` lists every program record, and `programPlan` (`program-plan.ts:143-180`) shows fee/deadline lines and stacking warnings but no notice window, document checklist or acre cap for a disaster filing.
- `program-plan.ts:167-180` warns when another program covers the same field, which is the only double-recovery guard a player sees - and it is a text warning, not a ceiling.
- No damage receipt exists: the insurance wizard (`insurance-claim-wizard.tsx:73-111`) and program wizard never show the shared loss, so a second claim looks like a second loss.
- No response recap exists. Incidents are engine records (`emergency-response.ts:306-324`) with real costs, and no screen renders their actions, containment or a grade.
- No probe ledger of held/not-held attempts exists anywhere in the dashboard.

## Proposed UX

- **Disaster desk:** one card per open event at the top, and below it three tabs - Damage, Recovery, Response - with the recovery ledger always visible beside the event card.
- **Event card:** event name and icon, days active, magnitude, affected fields and herds, and one chip per recovery source that is open or closed.
- **Damage receipt:** one row per factor (hail, frost, heat) with the yield and quality effect, a shared stamp `applied once on day N`, and a footer `Every claim for this event reads this receipt`. No per-claim copy.
- **Recovery ledger:** a horizontal stacked bar (insurance, aid, credit), a labelled ceiling line, and `remaining $X` in text. Each source row shows `requested`, `posted`, `reduced` or `refused` and a link to its form.
- **Aid application:** its own panel - notice day and days left, a document checklist, an acre cap meter (`filed 120 / cap 150 ac`) and the pool remaining. It never inherits the insurance claim's fields.
- **Response recap:** actions taken and skipped, a letter grade with words (`B - contained before the deadline`), and the fixed line `Advisory - no payment and no loss removed`, plus the crew cost shown separately.
- **Before commit:** a small `What this adds` block - `Aid +$4,200 -> total $18,900 of $21,000 ceiling, $2,100 room left`, with the ceiling delta called out when a policy or cap changes.
- **Flow:** event card -> damage receipt -> open insurance claim or aid application -> the ledger updates once per source -> response recap -> next step is mitigate, document, or accept the bound.
- **Empty state:** "No open disasters. The event board shows what is active."
- Keep the receipt and ledger above the fold; aid paperwork and response actions are one layer down.

## Data and server needs

- Add a `DisasterDeskView` to `DeskViews` (`protocol.ts:931-962`): `events[] {eventId, name, startDay, daysActive, magnitude, affectedFieldIds, affectedHerdIds}`, `damage {factors[{kind, yieldPct, qualityPct, appliedOnce}], stampedDay}`.
- Add `recovery {ceilingCents, postedCents, remainingCents, sources[{source, requestedCents, postedCents, status, enablingTool}], duplicateSource?}` projected from `disaster-aid.ts:219-221,234-302,486-497` and the insurance event authority (`insurance-engine.ts:109-157`).
- Add `aid {noticeDay, daysLeft, documentsRequired[], documentsFiled[], acres, acreCap, poolRemainingCents}` from `disasterAidStatus` (`disaster-aid.ts:234-302`).
- Add `response {grade, actions[{id, label, taken, costCents}], advisory: true, unmitigatedLossCents}` from incident state (`emergency-response.ts:298-360`).
- Publish the event id into the insurance and aid preview payloads so both forms file against the same key.
- Keep `redactSeeds` applied; disaster and recovery amounts are player-visible.

## Accessibility

- Damage reads as a percent plus a bar plus the unit (`yield -18%`, `quality -6%`), never a bar alone.
- The ceiling is text plus a line (`ceiling $21,000`), and the remaining room is a signed number, never colour alone.
- The response grade is a letter plus words, and `advisory` is a text chip.
- Reduced motion: the stacked bar settles without sliding; the stamp appears.
- All aid documents are a checklist with checkbox semantics and a keyboard path.
- Money carries currency, acres carry `ac`, and "indemnity" is explained as "the insurance payment for a covered loss".
- The ledger is a table with a caption and a total row, readable with a screen reader.

## Player mental model and learnability

- **Prerequisites:** insurance and aid are different programs, and a response is what you do during the event.
- **Likely misconception:** every source pays the full loss, and a good response score pays more. The ledger ceiling and the advisory recap correct both.
- **First success:** seeing the damage applied once and the ledger's remaining room shrink.
- **Teaching order:** damage receipt -> insurance -> aid -> ceiling -> response.
- **Safe practice:** Practice mode; a simulated storm can be replayed.

## Usability risks

- **The damage looks applied per claim** - prevention: the receipt is stamped `applied once` and shared by every claim; recovery: the event card shows the single loss.
- **The ceiling is invisible** - prevention: the ledger always shows the ceiling line; recovery: the aid decision explains the reduction.
- **The response score is read as cash** - prevention: `advisory - no payment` on the recap; recovery: there is no cash line to confuse.
- **A second recovery posts** - prevention: the ledger is the single source; recovery: a duplicate line is held as a finding.

## Emotional experience and pacing

- **Before:** urgency and opportunism.
- **During:** the scramble, then the arithmetic of the ceiling.
- **After:** acceptance and a clearer sense of what insurance is for.
- **Peak and ending:** the peak is the ledger meeting the ceiling exactly once; the ending is a response grade that stands on its own. Remove the feeling of profiting from disaster.

## Juice and feedback moments

- **Damage applied once** (level 2): one receipt line per factor settles and a single stamp appears; reduced motion: static stamp; sound: none.
- **Ceiling reached** (level 2): the ledger bar meets the line and remaining room reads zero; reduced motion: final numbers; sound: one low note, opt-in.
- **Compounding recovery detected** (level 2, a finding): the extra line is held with a text banner until acknowledged - a warning, not a reward; reduced motion: static held row; sound: none.
- **Whole-event recovery settled** (level 3, milestone once): every source line closes and the ledger reads `settled once`; reduced motion: final ledger; sound: one resolved chord, opt-in.

## Open questions

- How much of the aid paperwork should a student see?
- Should the response grade ever affect anything beyond the recap?
- Is a compound event best taught as one event or two?
- Should the ceiling be per event, per field, or both, and which one does the player see first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Damage factors apply once, and the receipt is shared by every claim.
- [ ] Combined recovery never exceeds the documented loss bound.
- [ ] Disaster aid requires its own notice, documents and acre cap.
- [ ] Event loss is bounded by the campaign parameters.
- [ ] A response score mints no cash and erases no loss.
- [ ] A compounding recovery is flagged as a finding.

## Core dependencies (out of scope)

- Loss factors and event loss bounds are engine authority (`events.ts`, campaign parameters); the UI displays them.
- Aid eligibility and insurance readiness are separate engine gates (`tools/registry/disaster-aid.ts:41-47`; `insurance-engine.ts:1159-1199`); the UI shows each checklist.
- Response scoring is engine authority and advisory (`emergency-response.ts:763`); the UI never converts it to cash.
- Ledger posting is settlement; the UI never computes the recovery.
- If the engine does not publish a remaining-room figure, the ledger shows "Unavailable" rather than an estimate.
