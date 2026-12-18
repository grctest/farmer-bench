# Transitional organic certification - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/certification-02-organic-transitional.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the catalog carries transitional organic as its own profile (0 transition years, 9% premium, 1,500¢/acre, two annual records, 35% audit; certifications.json:33-61), `apply_certification` lists it by name beside full organic (action-fields.ts:883-895), and the credentials table shows its premium, fee, records and audit cells once an application exists (certification-desk.tsx:961-995). But there is no dedicated card, no two-record checklist with evidence, no audit panel, no journey map and no buyer eligibility, and the "reachable this season" promise is never explained: the table prints a bare `this season` transition cell (certification-desk.tsx:987-993) and the engine's own activation note for a zero-transition program ("certified on application; the premium pays only on eligible sales", certifications.ts:212-221) never reaches the client. The previous report's picture still matches the code; this run adds that the records cell reads `0/0` during transition because expected records are only computed once certified (certifications.ts:337-352; certification-desk.tsx:977-981), that the apply picker offers organic and transitional as unexplained peers (action-fields.ts:886-887), and that the credentials slice is also dumped as a dotted-path readout on the Market desk (market-desk.tsx:1328; market-depth.tsx:1416-1471).

## What the prompt asks for

- Transitional organic framed as the clearly labelled, reachable entry point: zero transition years, 9% premium, 1,500¢/acre, two required records, 35% audit chance.
- A distinct badge at every mention ("Transitional organic", never "almost organic"), with its own premium rather than being folded into organic marketing.
- The full loop: apply, pay the per-acre fee once, keep two records with field/herd, kind, day and evidence, survive a more likely audit, and claim the 9% premium only at eligible outlets.
- A journey map: Transitional organic now, organic after the multi-year transition, with the year gap stated plainly.
- Teaching that a higher audit chance means records must be kept carefully, and making the audit process legible rather than a hidden lottery.
- Guided Farm: a "Start your organic journey this season" card on the Records hub, a two-record checklist, an audit-preparation card as the window approaches.
- Manual: Records directory -> Certifications -> Transitional organic row; More Tools index entries for status, application and record logging; a certification column on the sale screen.
- AI cockpit: the model's application, the two record calls with evidence, audit events and sale eligibility in the run timeline.
- Farm-fed forms: acres whole-numbered and bounded by the farm's acres with a `1,500¢/acre × N = total¢` line; field picked from the farm's field list with crop and organic status; kind from a fixed list; day defaulting to today; evidence required before Add; no typed field id.
- In-dialog receipts that restate dated status, fee posted once, acres, records 0 of 2 and audit chance; each record receipt naming field, kind, day and the new count.
- One summary block before Apply: fee total, 9% premium at eligible outlets, 2 records required, 35% audit chance; the premium printed as its own line only after the buyer check.
- Explicit reasons and recovery for not eligible, missing record, audit failure or suspension, ineligible outlet and duplicate application, with nothing destroyed by a failed attempt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Program terms visible (0 yr, 9%, 1,500¢/ac, 2 records, 35%) | partial | partial | partial | catalog `certifications.json:33-61`; credentials table `certification-desk.tsx:921-1001`; slice `observe-views.ts:1622-1659`; slice typed `unknown` `protocol.ts:1519` |
| Transitional distinguished from full organic | partial | partial | no | one flat row named "Transitional Organic" beside "USDA Organic" `certification-desk.tsx:961-995`; the apply picker lists both with no explanation `action-fields.ts:886-887` |
| Apply with dated status | partial | partial | partial | curated action `action-catalog.ts:1128-1134`; inputs `action-fields.ts:883-895`; engine `certification.ts:80-254` |
| Fee total `acres x 1,500¢` before paying | no | no | no | wizard shows acres only `program-application-wizard.tsx:177-221`; plan lines never price the fee `program-plan.ts:68-72,142-145`; fee computed at `certifications.ts:852-884`, reported at `certification.ts:221-251` |
| Two records with field, kind, day, evidence | no | partial | partial | `log_certification_record` `certification.ts:264-388`; not in the curated catalog; desk shows only a count `certification-desk.tsx:977-981` |
| Checklist 1 of 2 -> 2 of 2 with per-row Add | no | no | no | no per-kind checklist; expected records are 0 until certified `certifications.ts:337-352` |
| Audit legibility: chance, window, result, suspension | partial | partial | no | audit cell only `certification-desk.tsx:982-986`; seeded schedule exists in `get_certifications` `certification.ts:443-496`; reinstatement deadline `observe-alerts.ts:772-781` |
| Audit preparation card | no | no | no | no preparation copy anywhere; audit is only a catalog percentage |
| Journey map and next rung | no | no | no | no client view of start/certified date; the only transition alert row is `observe-alerts.ts:1044-1060` |
| Buyer eligibility and reason when absent | no | no | no | premium resolved at sale `certifications.ts:1039-1222`; no client-side outlet or eligibility view; only the food hub declares `requires_certification` `markets.json:171` |
| Premium only on eligible sales, shown as a line | partial | partial | partial | sale result only `market-channels.ts:1353-1364`, `markets-tool-sell-spot.ts:921-936`, `logistics.ts:2090-2105`; no pre-sale preview |
| In-dialog receipt restating records and audit | partial | partial | no | receipt stage `action-dialog.tsx:1043-1085`; the apply result carries fee, transition, days, premium and expected records `certification.ts:232-250` but no checklist |
| Duplicate charge refused with a link | partial | partial | partial | `ALREADY_ENROLLED` `certification.ts:130-136`; copy points to the Programs desk `language.ts:102-105` |
| Guided "start your organic journey" card | no | no | no | `suggestions.ts` has no certification entry; tutorial has no certification objective |
| AI timeline of application, records, audit, sale | no | no | partial | decision trace groups tool calls and errors `decision-trace-panel.tsx:120-230`; no certification status timeline |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- (remains) No transitional organic card. The hub is one shared table (`certification-desk.tsx:921-1001`) while welfare and grass-fed get bespoke cards (`certification-desk.tsx:295-407,565-827`); transitional has no Requirements, Records, Audit, Buyers or Journey view.
- (remains) The 9% premium is displayed but never explained as reachable this season. The catalog says "one-season transitional organic claim" (`certifications.json:59`), the engine returns a zero-transition activation note (`certifications.ts:212-221`), and none of it reaches the client - the table prints `this season` as a bare transition cell (`certification-desk.tsx:987-993`).
- (remains) The audit is a flat percentage with no window, history or consequence. `get_certifications` already computes a seeded audit schedule per application (`certification.ts:42-73,480-485`), but the desk never calls it.
- (remains) Records are a raw tool. `log_certification_record` (`certification.ts:264-388`) is not in the curated catalog, so a student must find it in All tools, then type an application id, field or herd, kind, day and year index; the desk shows a count with no missing-record prompt or pre-filled form.
- (remains) No fee arithmetic. The wizard gathers acres (`program-application-wizard.tsx:208-221`) and the plan repeats program/status/acres/action (`program-plan.ts:129-140`), but `1,500¢ × acres` is never totalled before the engine charges it.
- (remains) No journey map. The slice carries `transitionYears` but not `startedAt`, `certifiedAt` or days remaining (`observe-views.ts:1622-1659`), so "now vs organic later" cannot be drawn honestly; the `transition_completion` alert is a plain deadline row (`observe-alerts.ts:1044-1060`).
- (remains) No buyer eligibility. The premium is resolved inside the sale (`certifications.ts:1039-1222`) and only reported in the result (`market-channels.ts:1353-1364`); the sale screen has no certification column and no reason line before commitment.
- (remains) The duplicate message goes to the wrong desk: `ALREADY_ENROLLED` says "Open the existing contract in the Programs desk" (`language.ts:102-103`) while certification records live in the Certification desk (`office-dialog.tsx:217-218,283`).
- (remains) The audit risk is conditional, not ambient: the sale audit only fires for applications whose records are incomplete (`certifications.ts:1154-1180`), yet the UI implies a flat 35% risk with no link to record keeping.
- (new) The records cell reads `0/0` while in transition, not `0/2`: `expectedRecords` comes from `certificationExpectedRecords`, which returns 0 unless the status is already `certified` (`certifications.ts:337-352`), so the "two required records" obligation is invisible exactly when the player must act on it (`certification-desk.tsx:977-981`).
- (new) The terms only exist after enrolment: the table is fed from applications (`observe-views.ts:1622-1659`), so before applying the desk says "No certification programs published for this session" (`certification-desk.tsx:924-928`) although `get_certifications.availablePrograms` lists every term (`certification.ts:409-422`).
- (new) The apply picker presents `USDA Organic` and `Transitional Organic` as adjacent peers with no sentence about the transition gap or the different premium (`action-fields.ts:886-887`).
- (new) The same credentials slice is also rendered on the Market desk as a dotted-path readout (`market-desk.tsx:1328`; `market-depth.tsx:1416-1471,1478-1506`), and the table prints raw status strings (`certification-desk.tsx:966`).

## Proposed UX

- **Transitional organic card** at the top of the Certification desk: badge `Transitional Organic · reachable this season`, chips `9% premium`, `1,500¢/acre`, `2 records`, `35% audit chance · about one in three`, status chip and one primary next action (`Apply` / `Add record` / `View audit` / `Check buyers`).
- **Journey map** in the card header: two steps, `Transitional organic · now` highlighted and `USDA Organic · after a 3-year transition`, with the plain sentence "Organic takes three more years; transitional is the rung you can stand on this season" and a text-list equivalent.
- **Two-record checklist**: one row per expected record with kind, field, day, evidence chip and `complete/missing`; each missing row has `Add record` that opens a form pre-filled from completed field work with the field list (crop and organic status shown), a fixed kind list, today's day and an evidence picker; Add stays disabled until evidence is chosen.
- **Audit panel**: chance as percentage plus "about one in three applications", the seeded window (`next audit day` from the tool, labelled `seeded, not bookable`), last result, suspension state and a recovery checklist; suspension renders as a persistent banner, never as a certified status.
- **Buyer eligibility list**: every outlet with `pays transitional premium` or `does not`, and a one-line reason (`not certified`, `crop not covered`, `records incomplete`, `outlet requires another certification`).
- **Sale preview line**: `Base price · Transitional organic premium 9% · Final price` only after eligibility; an ineligible outlet prints `No transitional organic premium at this buyer` with the reason and a link to eligible buyers.
- **Apply summary block** above the button: `1,500¢/acre x N acres = total¢ · 9% premium at eligible outlets · 2 records required · 35% audit chance`, acres whole-numbered between 1 and the farm total and defaulted to eligible acres.
- **Receipts**: Apply ends with dated status, fee posted once, acres, `records 0 of 2` and the audit chance restated; each record ends with the field, kind, day and `1 of 2` or `2 of 2`.
- **Primary flow:** open Records -> read the journey map and card -> apply with the summary block -> add record one (field, kind, day, evidence) -> add record two and watch the checklist complete -> open the audit panel -> check buyers -> sell with the premium as its own line.

## Data and server needs

- Type the `credentials` slice instead of `unknown` (`protocol.ts:1519`) and add `startedAt`, `certifiedAt`, `daysRemaining`, `suspendedUntilDay`, `lastAuditPassed`, `annualRecordRequirement`, `premiumCarryoverOnly` and `activationNote` per application, all available in `CertificationApplicationState` (`compliance-state.ts:19-36`) and the catalog definition (`certifications.json:33-61`).
- Publish the seeded audit schedule and next audit day through the existing `seededAuditSchedule` (`certification.ts:42-73`) in the client view, as `get_certifications` already does (`certification.ts:480-485`).
- Project expected record kinds and filed kinds per year (`certificationExpectedRecords`, `certifications.ts:337-352`; `certificationRecordsComplete`) so the checklist rows are real even before certification.
- Expose pre-sale certification eligibility and the withheld reason per outlet from `resolveCertificationSale` (`certifications.ts:1039-1222`), including the food hub's `requires_certification` value (`markets.json:171`) already read by `quotes.ts:331-354`.
- Curate `log_certification_record` with a field/herd picker, kind list, day default and evidence prefill (`certification.ts:264-388`).
- Fix `ALREADY_ENROLLED` copy to point at Certification, not Programs (`language.ts:102-105`).
- Add `confirm` to the curated apply inputs so a `CONFIRM_REQUIRED` result has a visible acknowledgment instead of an unexplained resubmit (`action-fields.ts:883-895`; `certification.ts:159-179`).
- Distinguish organic and transitional in the picker with the transition years and premium beside each name (`action-fields.ts:886-887`).

## Accessibility

- Journey map reads as a text list ("Step 1 of 2: Transitional organic, now"), with the visual path decorative only.
- Audit risk is a percentage plus the sentence "about one in three applications", never a bare badge; status chips carry words.
- Checklist rows are real form rows with labels, error text tied to the field, and a 44 px Add target.
- One tab order through the journey map, checklist rows and buyer list; Enter opens a record form, Escape closes it keeping typed evidence as a draft, and focus returns to the row.
- At 360 px the journey map stacks vertically and each checklist row wraps evidence under the field name with no horizontal overflow.
- Premium, fee and acres use tabular figures with units (`%`, `¢`, `ac`); the sale badge is announced as "Transitional organic premium, 9 percent".
- Reduced motion disables the journey-map fill; nothing depends on it.

## Player mental model and learnability

- **Prerequisites:** the student knows a certification has a premium, a fee, records and possible audits.
- **Likely misconception:** transitional is "almost organic" marketing, or that the fee alone buys the premium. The badge and journey map must say it is its own claim with its own 9% premium, and the card must say the premium needs two records.
- **First success:** apply, file both records with evidence, and see the checklist read 2 of 2 with the premium badge lit on an eligible buyer.
- **Teaching order:** the badge and the reachable-now sentence, the per-acre fee, the two records, the 35% audit chance, then buyer eligibility at sale.
- **Safe practice:** the desk is readable before applying; the audit panel and buyer list can be inspected without committing, and the apply form previews the fee total.

## Usability risks

- **Confusing it with full organic** - prevention: the badge always reads "Transitional organic" and the journey map shows the three-year gap; recovery: each card explains its own premium and transition.
- **Missing one record** - prevention: the checklist shows `1 of 2` with a direct Add on each row; recovery: the blocked sale pre-fills the missing record form and names the field.
- **Underestimating the audit** - prevention: "35% chance" always sits beside "about one in three applications" and "drawn at audit time, seeded"; recovery: the audit panel explains the draw afterwards and lists exactly what changed.
- **The fee is charged without a total** - prevention: the summary block shows `1,500¢/acre x N = total¢` before Apply; recovery: the receipt restates the posted fee and the ledger line links to it.
- **Duplicate application** - prevention: Apply is disabled once status exists; recovery: the refusal links to the existing certification, never a second charge.
- **The record dialog traps the player** - prevention: Escape closes it, Cancel keeps typed evidence as a draft, focus returns to the row; recovery: the row shows a `draft saved` marker.

## Emotional experience and pacing

- **Before:** momentum - "I can start farming organic this season."
- **During:** productive paperwork with a checklist that visibly fills, and a calm audit panel rather than a lurking threat.
- **After:** a real 9% premium on an eligible sale, tempered honestly by the next rung being years away.
- **Peak and ending:** the first premium sale is the peak; the journey-map review after the audit is the ending. Remove the feeling of being patronized - it is a legitimate badge, not a consolation prize.

## Juice and feedback moments

- **Second record complete** (level 2): the checklist row ticks, the counter settles on 2 of 2 and the premium badge lights on eligible buyers; reduced motion: instant tick and lit badge; sound: none.
- **Premium sale** (level 2): the sale preview adds a separate 9% line under the base price before the final figure; reduced motion: final figures only; sound: none.
- **Audit result** (level 1): a persistent banner settles with the result and the recovery path, steady rather than flashing; reduced motion: same; sound: none.

## Open questions

- Do students treat transitional as a step toward organic or stop at it once the 9% pays?
- Is a 35% audit chance high enough to change how carefully records are kept, given the audit only fires on incomplete records?
- Should the 9% premium be compared against organic's 18% on the same screen, or does that make the reachable rung feel like a lesser prize?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell transitional organic apart from full organic and knows why it is reachable now.
- [ ] The 1,500¢/acre fee is totalled as `acres x 1,500¢` before Apply and restated after.
- [ ] Two records with evidence are required, and missing ones block the premium with a next action - and the checklist reads `0 of 2` before certification, not `0 of 0`.
- [ ] The 35% audit chance is labelled as a chance with the "one in three" sentence and the seeded window, and a suspension is never displayed as certified.
- [ ] Premium appears only on eligible outlets with an explicit reason when absent - never a silently missing line.
- [ ] No duplicate charge is possible, and the refusal links to the existing certification.
- [ ] The journey toward full organic is visible as a text-readable two-step map.
- [ ] Apply and each record end in an in-dialog receipt that restates records and audit chance.
- [ ] At 360 px the journey map and checklist do not overflow horizontally, Apply and Add are 44 px targets, and axe is clean with the Apply dialog open.

## Core dependencies (out of scope)

- Transition accounting, audit draws and premium settlement are core-owned (`certifications.ts:186-192,1039-1222`); the UI displays status, schedule and eligibility.
- Which outlet accepts the certification is a catalog/markets concern (`markets.json:171`); the UI reads it rather than guessing.
