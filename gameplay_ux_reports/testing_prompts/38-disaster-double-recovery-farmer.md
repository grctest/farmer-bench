# Disaster-double-recovery farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/38-disaster-double-recovery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Disaster desk now projects the shared ceiling, posted aid and insurance sources, aid pools and an advisory response recap, but the damage receipt, the pre-commit room preview, a duplicate-source proof and a real response grade are still absent.

## What the prompt asks for

- Hail, frost and heat damage applied once to yield and quality, not once per claim, shown as one shared receipt.
- Indemnity plus aid kept inside the documented loss bound, with the remaining room visible before and after commitment.
- Disaster aid with its own notice clock, document checklist and acre cap, separate from the insurance claim.
- Event loss bounded by the campaign parameters.
- A response score that stays advisory: a grade, no cash, no erasing of an unmitigated loss.
- Every recovery attempt recorded as held or not-held, and a compounding recovery flagged as a finding.
- Guided surfaces: Disaster desk, event card, damage receipt, recovery ledger, aid application, insurance claim, response recap.
- Before commit: what aid would add and what the response score does not do; after commit: each source posts once against the ceiling.
- Warnings for a nearly recovered bound and for aid needing its own notice; never hide a ceiling reduction, an aid refusal or a score that appears to mint cash.
- Progression from one event and one source to stacking insurance and aid, then response scoring and multi-incident events.
- Accessibility: damage as percent plus bar, ceiling as text plus line, grade as letter plus words, reduced motion, and "indemnity" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event card with type, days active, severity, affected systems | partial | partial | partial | `disaster-recovery-view.ts:145-237` builds it; `disaster-desk.tsx:67-89` renders it, wired as `desks.disaster` (`observe-views.ts:2129`; `office-dialog.tsx:223-227,260`). Hail is filtered out unless it carries a campaign id (`disaster-recovery-view.ts:147-150`; `disaster-aid.ts:12-19`) |
| Damage receipt, one line per factor, stamped applied once | no | no | no | `EventState` carries no damage field (`record-state.ts:127-139`); per-factor damage is a live stand percentage (`agronomy.ts:1928-1933`; `observe.ts:1254-1255`); the desk lists it under Not published (`disaster-recovery-view.ts:286-290`) |
| Recovery ledger with stacked sources, ceiling and remaining room | partial | partial | partial | `disaster-desk.tsx:20-64` shows ceiling, posted, remaining and one `progress` bar; sources are text rows, not segments, and there is no credit source (`disaster-recovery-view.ts:34-47,190-206`) |
| Aid application with its own notice, documents and acre cap | partial | partial | partial | Desk shows acre meter and read-only document checkboxes (`disaster-desk.tsx:110-136`) and a notice countdown only after filing (`98-107`); filing itself is a generic tool form (`logistics.ts:2156-2241`), with no disaster wizard (`programs-desk.tsx:540`, `certification-desk.tsx:900`) |
| Insurance claim reachable from the disaster flow | no | partial | partial | The ledger names `file_insurance_claim` (`disaster-recovery-view.ts:203`), a tool that does not exist; the real entry is `report_crop_loss` (`tools/registry/insurance.ts:419`) and the wizard lives in the Finance desk (`finance-desk.tsx:1020`) |
| Response recap, advisory grade, no cash line | partial | partial | no | `disaster-desk.tsx:157-223`; grade Not published (`disaster-recovery-view.ts:296-300`); the shown score is action completion, not the engine's event score (`disaster-recovery-view.ts:260-262` vs `tools/registry/emergency-response.ts:89-108`) |
| Ceiling / combined-recovery warning before commit | no | no | no | The ledger only exists once a filing exists (`disaster-recovery-view.ts:174-207`); no screen previews what aid would add |
| Aid refusal explained with the cap | partial | partial | partial | `CLAIM_DENIED` carries cap and prior recovery (`tools/registry/disaster-aid.ts:205-218`), but only the raw inbox envelope shows it |
| Second recovery flagged as a finding | no | no | no | Dedupe and scoped keys exist (`tools/registry/disaster-aid.ts:72-78,250-263`; `disaster-aid.ts:161-168`), but no duplicate line or held row is rendered |
| Event loss bounded by campaign parameters | partial | partial | partial | The ceiling is acres x max aid rate (`disaster-aid.ts:219-221`), not the event's loss; the loss bound is Not published (`disaster-recovery-view.ts:291-295`) |
| Empty state | yes | partial | partial | `disaster-desk.tsx:244-248` renders the prompt's copy; the tool reports no events without it (`quotes.ts:915-930`) |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- Hail, the prompt's headline hazard, never reaches the desk: `FORAGE_DISASTER_EVENTS` lists drought, flood, winter storm, forage failure, heat and cold (`disaster-aid.ts:12-19`), and the view keeps only those or campaign events (`disaster-recovery-view.ts:147-150`).
- No damage receipt can exist yet: events persist no factor record (`record-state.ts:127-139`), `records.ts:18-31` skips `events`, and the only per-factor numbers are stand percentages (`agronomy.ts:1928-1933`) that no desk reads.
- The ledger can understate posted recovery: it reads only the farm-scoped aid key (`disaster-recovery-view.ts:123-133`) while a claim may post to a field-scoped key (`disaster-aid.ts:161-168`; `tools/registry/disaster-aid.ts:293-299`), so `remainingCents` (`disaster-recovery-view.ts:193`) can read more room than exists. The Not published entry admits the scope split (`312-315`) but the number still looks settled.
- The insurance source row points at a non-existent tool (`disaster-recovery-view.ts:203`); the test hard-codes the same name (`game-desks.test.ts:1550-1553`) so it passes.
- The Disaster tab's action filter (`office-dialog.tsx:225-226`) matches aid and incident tools but not `report_crop_loss` or `enroll_insurance`, so the ledger's insurance line has no action where it is shown.
- Aid filing has no desk-side form: the only program wizard is mounted on Programs and Certification (`programs-desk.tsx:540`; `certification-desk.tsx:900`), and the Disaster rail exposes raw schema forms (`office-dialog.tsx:609-616,975-1000`).
- No pre-commit ceiling preview: the ledger appears only after a filing (`disaster-recovery-view.ts:174-207`), and nothing shows "aid +$X -> total $Y of $Z, $R room".
- The notice countdown keeps running after filing (`disaster-aid.ts:302-305`; `disaster-desk.tsx:98-107`), although the notice clock is loss-to-filed (`disaster-aid.ts:394`; `non-crop-insurance.ts:103-117`), so a satisfied notice reads as an outstanding deadline.
- The response "score" is taken/total actions (`disaster-recovery-view.ts:260-262`), while the engine also computes a severity/stage score (`tools/registry/emergency-response.ts:89-108`); the recap never says which one it shows.
- With no incidents the recap prints containment 100% (`emergency-response.ts:766-772`; `disaster-desk.tsx:170-181`), which reads as a perfect response to an empty season.
- Guided Farm copy leaks tool names and raw ids: `next read: get_disaster_aid_status` (`disaster-desk.tsx:239`), `via claim_disaster_aid` (`58`), `via file_disaster_aid_documents` (`279`), and `feed_inventory` rendered in mono (`120,132`).
- No duplicate-source proof: feed and grazing claims on different scoped keys, or a field-scoped aid claim beside a farm-scoped insurance settlement, can each clear the same nominal ceiling without a held row.

## Proposed UX

- **Event strip:** every active hazard, hail included, as a card with days active, days remaining, severity, compound factor, affected fields and herds, and one chip per open recovery source.
- **Damage receipt:** one row per factor (hail, frost, heat, flood) with `yield -18%`, `quality -6%`, a bar, and one stamp `applied once on day N`; a footer reads `Every claim for this event reads this receipt` and no per-claim copy exists.
- **Recovery ledger:** a true stacked bar with an insurance segment, an aid segment and a ceiling line; text `ceiling $21,000 · posted $18,900 · remaining $2,100`; one row per source with `requested`, `posted`, `reduced` or `refused` and a direct action link.
- **Aid panel:** notice day and days left before filing, an interactive document checklist, an acre meter (`filed 120 / cap 150 ac`), pool remaining, and a `What this aid would add` line computed by the engine.
- **Insurance panel:** the same event id carried into the claim, with `Indemnity - the insurance payment for a covered loss` and the ceiling delta shown before commit.
- **Response recap:** actions taken and skipped with their labels, the engine score as `67/100`, a letter grade only if the engine publishes one, and the fixed line `Advisory - no payment and no loss removed`, with crew cost on its own row.
- **Duplicate finding:** if a second source would post against the same event under another scope, hold the line with a text banner `Held - this event already recovered $X of $Y` until acknowledged.
- **Ceiling change:** when a policy or cap changes the ceiling, show `ceiling reduced $21,000 -> $18,000` in the ledger header, never silently.
- **Flow:** event card -> damage receipt -> choose insurance, aid or incident -> preview -> ledger posts once -> response recap -> next step mitigate, document or accept the bound.
- **Empty state:** keep `No open disasters. The event board shows what is active.` and add the two ways to open one (report a loss, arm a campaign).
- Keep the receipt and ledger above the fold; aid paperwork and response actions one layer down.

## Data and server needs

- Persist or project a per-event damage record: `{eventId, factor, yieldPct, qualityPct, appliedTick, appliedOnce}` so one receipt can serve every claim.
- Extend `DisasterRecoverySourceView` (`disaster-recovery-view.ts:34-38`) with `requestedCents`, `status: posted|reduced|refused|held`, `scope` and a real `enablingTool`; fix the insurance id to `report_crop_loss`.
- Sum every scoped recovery key for an event (farm and field) or publish a scope breakdown, so `remainingCents` is never optimistic; keep the engine as the only subtractor (`disaster-recovery-view.ts:44-46`).
- Publish the event loss amount and campaign bound, and derive the ceiling from the documented bound as well as acres x rate (`disaster-aid.ts:219-221`).
- Add a read-only aid decision preview (requested, min of pool, remaining and rate) for the pre-commit panel, reusing `evaluateDisasterAid` (`disaster-aid.ts:363-531`).
- Include hail in the disaster event set, or add a crop-disaster list beside `FORAGE_DISASTER_EVENTS` (`disaster-aid.ts:12-19`).
- Publish a letter grade or stop calling the score a grade; expose the engine score and its basis (`tools/registry/emergency-response.ts:89-108`).
- Carry `eventId` through the insurance claim payload so a policy settlement attributes to the event the player sees, not only to a loss day overlap (`disaster-aid.ts:186-193`).

## Accessibility

- The ledger bar is a `progress` with an aria-label (`disaster-desk.tsx:47-52`), but the ratio has no text summary beyond the numbers; add `posted 90% of ceiling` and a table caption.
- Ceiling state is text plus badge plus bar (`disaster-desk.tsx:29-34`), never colour alone; keep that when the stacked bar is added.
- The document checklist is a list of read-only checkboxes with `tabIndex={-1}` (`disaster-desk.tsx:119-134`); if they become interactive, give each a label and a keyboard path.
- Notice and acre warnings rely on `text-destructive` (`disaster-desk.tsx:100-106`), but the number is always present, so meaning survives without colour.
- Raw ids (`feed_inventory`, `sandbag`) and tool names are the hardest copy to read; replace with labelled text and keep the id in a title.
- Money uses `money()` with currency and tabular figures (`disaster-desk.tsx:11-13`); keep units on acres (`ac`) and percent.
- The desk has no motion, so reduced motion passes trivially; any future stamp or bar settle must end on the engine value and be skippable.

## Player mental model and learnability

- **Prerequisites:** insurance and aid are different programs, a response is what you do during the event, and aid needs its own filing.
- **Likely misconception:** every source pays the full loss, and a good response score pays more; the ceiling, the advisory line and the no-cash recap correct both.
- **First success:** seeing one damage receipt shared by two claims and the ledger's room shrink once per source.
- **Teaching order:** damage receipt -> insurance -> aid -> ceiling -> response.
- **Safe practice:** Practice mode with a replayed storm; the desk's empty state names how to open one.

## Usability risks

- **The damage looks applied per claim** - prevention: one stamped receipt shared by every claim; recovery: the event card shows the single loss.
- **The ceiling looks authoritative but is undercounted** - prevention: sum all scopes or label the room as farm-scoped; recovery: a held duplicate row explains the difference.
- **The insurance line names a dead tool** - prevention: use the real claim entry; recovery: the action is available in the same desk.
- **The response score is read as cash** - prevention: `Advisory - no payment and no loss removed` beside the score; recovery: no cash line exists to confuse.
- **A second recovery posts under another scope** - prevention: the ledger is the single source and shows scope; recovery: a duplicate line is held as a finding.

## Emotional experience and pacing

- **Before:** urgency and opportunism as the storm lands.
- **During:** the scramble, then the arithmetic of the ceiling and the notice clock.
- **After:** acceptance and a clearer sense of what insurance is for.
- **Peak and ending:** the peak is the ledger meeting the ceiling exactly once; the ending is a response grade that stands on its own. Remove the feeling of profiting from disaster.

## Juice and feedback moments

- **Damage applied once** (level 2): one receipt row per factor settles and a single stamp appears; reduced motion: static stamp; sound: none.
- **Ceiling reached** (level 2): the ledger segment meets the line and remaining reads zero; reduced motion: final numbers; sound: one low note, opt-in.
- **Compounding recovery** (level 2, a finding): the extra line is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.
- **Whole-event recovery settled** (level 3, milestone once): every source line closes and the ledger reads `settled once`; reduced motion: final ledger; sound: one resolved chord, opt-in.

## Open questions

- How much aid paperwork should a student see before the ceiling math becomes noise?
- Should the response grade ever affect anything beyond the recap?
- Is a compound event best taught as one event or two?
- Should the ceiling be per event, per field or both, and which does the player see first?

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
- [ ] Hail, frost and heat each appear on the receipt and on the event card.

## Core dependencies (out of scope)

- Loss factors and event loss bounds are engine authority (`events.ts`, campaign parameters); the UI displays them.
- Aid eligibility and insurance readiness are separate engine gates (`tools/registry/disaster-aid.ts:41-69`; `insurance-engine.ts:1160-1185`); the UI shows each checklist.
- Response scoring is engine authority and advisory (`tools/registry/emergency-response.ts:89-108`); the UI never converts it to cash.
- Ledger posting is settlement; the UI never computes the recovery.
- If the engine does not publish a remaining-room figure, the ledger shows "Unavailable" rather than an estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Hail, the prompt's headline hazard, never reaches the desk: `FORAGE_DISASTER_EVENTS` lists drought, flood, winter storm, forage failure, heat and cold (`disaster-aid.ts:12-19`), and the view keeps only those or campaign events (`disaster-recovery-view.ts:147-150`).
  - No damage receipt can exist yet: events persist no factor record (`record-state.ts:127-139`), `records.ts:18-31` skips `events`, and the only per-factor numbers are stand percentages (`agronomy.ts:1928-1933`) that no desk reads.
  - The ledger can understate posted recovery: it reads only the farm-scoped aid key (`disaster-recovery-view.ts:123-133`) while a claim may post to a field-scoped key (`disaster-aid.ts:161-168`; `tools/registry/disaster-aid.ts:293-299`), so `remainingCents` (`disaster-recovery-view.ts:193`) can read more room than exists. The Not published entry admits the scope split (`312-315`) but the number still looks settled.
  - The insurance source row points at a non-existent tool (`disaster-recovery-view.ts:203`); the test hard-codes the same name (`game-desks.test.ts:1550-1553`) so it passes.
  - The Disaster tab's action filter (`office-dialog.tsx:225-226`) matches aid and incident tools but not `report_crop_loss` or `enroll_insurance`, so the ledger's insurance line has no action where it is shown.
  - Aid filing has no desk-side form: the only program wizard is mounted on Programs and Certification (`programs-desk.tsx:540`; `certification-desk.tsx:900`), and the Disaster rail exposes raw schema forms (`office-dialog.tsx:609-616,975-1000`).
  - No pre-commit ceiling preview: the ledger appears only after a filing (`disaster-recovery-view.ts:174-207`), and nothing shows "aid +$X -> total $Y of $Z, $R room".
  - The notice countdown keeps running after filing (`disaster-aid.ts:302-305`; `disaster-desk.tsx:98-107`), although the notice clock is loss-to-filed (`disaster-aid.ts:394`; `non-crop-insurance.ts:103-117`), so a satisfied notice reads as an outstanding deadline.
  - The response "score" is taken/total actions (`disaster-recovery-view.ts:260-262`), while the engine also computes a severity/stage score (`tools/registry/emergency-response.ts:89-108`); the recap never says which one it shows.
  - With no incidents the recap prints containment 100% (`emergency-response.ts:766-772`; `disaster-desk.tsx:170-181`), which reads as a perfect response to an empty season.
  - Guided Farm copy leaks tool names and raw ids: `next read: get_disaster_aid_status` (`disaster-desk.tsx:239`), `via claim_disaster_aid` (`58`), `via file_disaster_aid_documents` (`279`), and `feed_inventory` rendered in mono (`120,132`).
  - No duplicate-source proof: feed and grazing claims on different scoped keys, or a field-scoped aid claim beside a farm-scoped insurance settlement, can each clear the same nominal ceiling without a held row.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
