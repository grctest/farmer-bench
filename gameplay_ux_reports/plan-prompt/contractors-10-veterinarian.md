# Veterinarian - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-10-veterinarian.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the paid vet consult, a generic pending/ready reply card that now shows reply state, confidence, brief quality, second-opinion state and the enabling-tool button, curated routine-care verbs, and real vet procedures (visit, pregnancy check, euthanasia, routine care) exist. But the herd health card still has no vet verb, the reply card still cannot say whether a reply is advice or a procedure, the "Act on this" button for a health topic always opens the vet-visit form, and the script, healthy-herd and euthanasia gates are still reachable only through raw tool forms.

## What the prompt asks for

- Ask a vet for advice from the herd health card: $250, a two-day reply, a health topic and a brief of 12-4000 characters with a live counter and examples.
- Read the reply as a suggestion with confidence and a bias note, then act, get a second opinion or dismiss it.
- Book real procedures separately: emergency visit, pregnancy check, assisted birth, routine care, preventive diagnostics, reproductive programme, euthanasia.
- Make "advice is not a cure" unmistakable: a consult never changes herd health; only a procedure does.
- Teach triage: consult early when health declines, but do not book a procedure on a healthy herd the vet would refuse.
- Keep money and welfare honest: fees post once, procedures have real effects, a healthy herd is refused, controlled actions need a script.
- Build the relationship: vet standing is visible and durable.
- Guided Farm: a two-tab clinic, consult composer, pending card, reply card, procedure sheet and filterable health log.
- Manual: consult and procedure forms, care-task list, professional-fee ledger line and counterparty standing.
- AI cockpit: the brief, reply stream, suggestion and chosen procedure, with a decision line separating advice from procedure.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ask a vet from the herd health card | no | partial | partial | The Health tab is withdrawal clocks, minerals and alerts (`animals-desk.tsx:2076-2087`); the Animals "Guided care" wizard offers generic animal operations with a herd picker and cost preview (`animals-desk.tsx:3234-3247`; `animal-care-wizard.tsx:12-163`; `season-plan.ts:240-330`), but no vet verb. Booking is the derived specialist form (`action-catalog.ts:2694-2716`). |
| Fee, lag and scope before spending | partial | partial | partial | `SPECIALISTS.vet` is $250/2 days (`consultation.ts:37-44`) and the tool description lists it (`registry/consultation.ts:165`), but the form is generic and the reply card shows the fee only after booking as "charged at request" (`info-desk.tsx:305-310`). |
| Brief composer: counter, examples, 12-4000 bounds | no | partial | partial | `brief` is a plain string property (`registry/consultation.ts:77`) rendered by the generic dialog; the 12-character minimum is server-side only (`consultation.ts:105,413-416`), with no live counter or examples. |
| Advice versus procedure made unmistakable | partial | partial | no | The reply card prints "advice or procedure: not published" (`info-desk.tsx:321-322`), and a health reply always enables `manage_livestock action=call_vet` whatever the suggestion (`consultation.ts:1186-1199`). |
| Pending consult with reply day and countdown | yes | partial | partial | The countdown and due-day text are on the reply card (`info-desk.tsx:268-278`), with reply state at `:288-298`, inside the generic Info desk inbox (`:1793-1819`). |
| Reply suggestion, confidence and bias | partial | partial | partial | The suggestion badge and confidence are shown (`info-desk.tsx:299-316`); bias and accuracy are absent from the reply card interface (`:153-173`) and from the consultation alert (`consultation.ts:1380-1419`), though the source catalog publishes them (`info-desk.tsx:1690-1787`). |
| Second opinion | no | partial | no | `resolveSecondOpinion` accepts every specialist (`consultation.ts:1084-1166`) but without a second paid id reconciles against the free extension bulletin (`:1103,1144-1165`); the reply card offers only "Act on this" (`info-desk.tsx:348-366`). |
| Real procedures with visible effects | partial | partial | partial | `call_vet` adds +10 health and clears disease (`call-vet.ts:70-74`); the pregnancy check is a $15 procedure (`registry-livestock-husbandry.ts:679-740`); euthanasia is its own tool (`animal-care.ts:1596-1724`); routine procedures are guided care verbs (`action-catalog.ts:112-155,481-491`). No procedure sheet previews the effect. |
| Script gate with an enabling path | no | partial | no | `call_vet` refuses without a script and names `issue_vet_script` (`call-vet.ts:31-37`); that tool is a raw specialist form (`animal-care.ts:1527-1595`) with no frontend entry of its own, and the language line says "Call the vet" (`language.ts:1006`). |
| Healthy-herd refusal with next step | partial | no | no | The refusal is a bare "herd is already at full health" (`call-vet.ts:38-44`); it never offers a consult instead. |
| Euthanasia safety | partial | partial | no | It is a named irreversible tool (`action-catalog.ts:2498-2513`) with an acknowledgement checkbox (`action-dialog.tsx:787-835`) and needs a script, a reason and cash (`animal-care.ts:1617-1648`), with the vet fee and per-head disposal computed at `:1660-1667`; there is no typed confirmation naming animals and total. |
| Fees post once and appear in the ledger | partial | yes | partial | Consults post to `professional_fees` (`consultation.ts:523-540`); visits, scripts and euthanasia post to `veterinary` (`call-vet.ts:61-69`; `animal-care.ts:1556-1585,1678-1683`). Only the generic journal/ledger shows them (`journal-panel.tsx`). |
| Vet standing visible and durable | partial | partial | no | Booking and settlement adjust `COUNTERPARTY.vet` (`consultation.ts:549-557,762-783`); `vetConsultStanding` exists (`:1648-1654`) but its score only appears in the generic reputation slice (`observe-views.ts:5412-5426`) and counterparty plan (`counterparty-plan.ts:501-620`). No clinic header or price multiplier readout. |
| Health log of consults, replies and deltas | no | no | no | The herd History tab is a generic linked-record list (`animals-desk.tsx:1859-1870,2131-2135`); nothing filters to veterinary events or health deltas. |
| AI decision line advice vs procedure | no | no | no | `domainOfTool` has no `manage_consultation` mapping (`decision-trace.ts:94-103`), so consults fall into "other"; the panel groups tool calls by domain only (`decision-trace-panel.tsx:351-381`). |

## Gaps

- There is no vet entry on the animal that is sick: the Health tab offers clocks and minerals but no "Ask a vet" or "Book a procedure" (`animals-desk.tsx:2076-2087`).
- (partly fixed) Routine husbandry procedures are now curated guided-care verbs over `manage_livestock` (`action-catalog.ts:112-155,481-491`) and appear in the Animals care wizard, but the vet clinic grouping, the $250 advice product and the procedure sheet still do not exist.
- The booking form is a raw argument list: `action`, `specialistId`, `topic`, `brief`, with `id` and `consultationId` hidden under "More arguments" (`action-catalog.ts:2694-2716`; `action-dialog.tsx:672-680`).
- Both `manage_consultation` and its `request_consultation` alias can surface as separate specialist actions (`registry/consultation.ts:32-34`; `registry.ts:922-925,936-940`), so the player sees two near-identical forms.
- The brief is silently truncated to 500 characters when stored (`consultation.ts:511`), and no 4000-character maximum is enforced, so a long brief loses detail the reply never mentions.
- The reply card drops the budget counters the alert already carries: `used`, `max`, `perSpecialist`, `maxPerSpecialist` (`consultation.ts:1398-1405,1441-1445` versus `info-desk.tsx:153-173`).
- `Reply kind` is literally "advice or procedure: not published" (`info-desk.tsx:321-322`), which is the one distinction the prompt calls the whole game.
- A vet reply with a low-confidence suggestion offers "Act on this" pointing at `manage_livestock action=call_vet`, not a second opinion or a procedure choice (`consultation.ts:1186-1199`; `info-desk.tsx:348-366`).
- A scripted visit charges the $80 vet-visit fee twice: once for `issue_vet_script` (`animal-care.ts:1556`) and once for `call_vet` (`call-vet.ts:21`).
- Mastitis treatment charges the same $80 vet fee again (`animal-care.ts:2105`), while the script is described as a visit fee valid for seven days (`livestock-husbandry.ts:1123-1125`).
- The published prices disagree: the information-source table says the veterinarian lags one day (`info-network.ts:82-91`) while `SPECIALISTS.vet` says two (`consultation.ts:37-44`).
- Euthanasia is one generic dialog with an acknowledgement checkbox; the animal names, the vet fee and the $25/head disposal are not previewed together (`animal-care.ts:1660-1667`; `action-dialog.tsx:787-835`).
- (new) The script-gate copy is misleading: `VET_SCRIPT_REQUIRED` says "This needs a vet prescription first. Call the vet." (`language.ts:1006`), but the vet visit is what needs the prescription, and the real enabling tool is `issue_vet_script` (`call-vet.ts:31-37`).
- (new) The reply card now surfaces second-opinion state and the stale day (`info-desk.tsx:323-338`), but it still has no "advice only - health unchanged" line, so the core misconception is left to the suggestion badge.

## Proposed UX

- **Herd health card.** A band row "Health 62% · Watch" with disease and quarantine chips and two verbs: "Ask a vet" (advice) and "Book a procedure" (effect). One line underneath: "A consult gives advice; it does not treat the herd."
- **Vet clinic dialog.** Two tabs whose labels are the product names: "Ask for advice" and "Book a procedure". The header reads "$250 · replies in 2 days · health specialist · standing 64/100".
- **Advice tab.** The brief box with a live "12 characters minimum" counter, two example briefs, a quality hint ("More detail helps the vet"), budget chips ("2 of 24 consults this year · 1 of 6 with this vet"), and a fee summary beside "Request advice - $250".
- **Brief quality.** Show "Brief quality 0.7 - detail earns a better reply" as a labelled estimate, because `briefQuality` is a real engine input (`consultation.ts:496-518`).
- **Pending consult card.** Reply day, countdown, brief quality, cancel with a refund/forfeit statement (`cancelConsultation`, `consultation.ts:1529-1645`), and the persistent line "The vet will not change herd health; only a procedure does."
- **Reply card.** An "Advice only" chip, the suggestion, one paragraph, confidence as a percentage plus a word, the published bias as "leans optimistic +0.04", and the herd's unchanged health number beside it.
- **Reply actions.** "Review procedures" opens the procedure tab with the matching item highlighted; "Second opinion" books another paid reply when the budget allows; "Dismiss" records the decision.
- **Procedure sheet.** What it does, price, requirements (script, staff, machine, cash), an effect preview ("Health +10 · clears the recorded disease") and a confirm step. A locked row carries "Requires a vet script" plus "Issue script - $80 (valid 7 days)".
- **Euthanasia.** A separate heavy dialog listing the animals, the vet fee, disposal per head, the welfare consequence and the resulting cash; a typed herd id or a press-and-hold confirm; never in quick actions.
- **Health log.** One filtered list per herd: consult requested, reply, procedure, health delta, cost and day, each linking to its record.
- **Manual.** Keep the raw forms but rename the fields through hints, group `action/specialist/topic` into three selects, and show the $250 fee and two-day reply before Submit.

## Data and server needs

- Extend `ConsultationAlert` (`consultation.ts:1380-1419`) with `adviceOnly`, `replyKind`, `accuracy`, `bias` and a `procedureHint`.
- Add a vet desk projection, or extend the Animals desk view, with `vetConsultStanding` (`consultation.ts:1648-1654`), the consult budget, pending/ready replies and the procedure catalog.
- Route `consultEnablingTool` by specialist and suggestion (`consultation.ts:1186-1199`); for the vet map `treat` to concrete procedure ids instead of always `call_vet`.
- Expose `vetScriptFor` state (`livestock-husbandry.ts:1109-1174`) and procedure fees so the sheet can preview without invoking.
- Make one script cover one visit, or itemize the script and the visit as separate products (`animal-care.ts:1556`; `call-vet.ts:21`).
- Reconcile the vet lag in `info-network.ts:82-91` with `SPECIALISTS.vet` (`consultation.ts:37-44`) from one source.
- Build the health log from consultation records, care tasks and herd movements, settled server-side.

## Accessibility

- Health is always a number plus a word (Healthy / Watch / Sick / Critical), never colour alone.
- Euthanasia needs a typed or held confirmation, is keyboard-complete and is excluded from quick actions.
- The fee breakdown is a list (script, visit, disposal) with dollars and head counts, not a paragraph.
- Reply arrival is announced in a live region and focus can move from the alert to the card.
- Reduced motion removes animal animations; the health delta text and chips remain.
- The brief box has a visible character count and two example briefs for students who freeze.
- At 360 px the clinic tabs, procedure list and composer stack without horizontal overflow, and procedure rows keep 44 px tap targets.
- Axe is clean for serious/critical; the euthanasia dialog's accessible name includes the animals and total, and tab names match their visible text.

## Player mental model and learnability

- **Prerequisites:** the student has a herd and can read a health band; the Health tab already shows withdrawal clocks and alerts (`animals-desk.tsx:2076-2087`).
- **Likely misconception:** "paying the vet heals the herd." The pending and reply cards repeat that a consult only advises, and the reply shows the health number unchanged.
- **First success:** consult on a sick animal, read the reply, then run one recommended procedure that visibly moves the health score.
- **Teaching order:** triage the health card, choose advice versus procedure, act on the suggestion, then prevention through diagnostics and routine care.
- **Safe practice:** the two clinic tabs and the procedure sheet's preview make the products distinct before any money is committed.

## Usability risks

- **Expecting a consult to cure** - prevention: "Advice only" on the pending and reply cards; recovery: "Review procedures" opens the sheet with the suggested item highlighted.
- **Booking a procedure on a healthy herd** - prevention: a healthy-herd hint before spending; recovery: the refusal names the consult alternative (`call-vet.ts:38-44`).
- **Triggering euthanasia by accident** - prevention: excluded from quick actions and a named, typed confirmation; recovery: the dialog can be abandoned with no cost.
- **Trust risk: paying twice for one visit** - prevention: the sheet itemizes script and visit and states the seven-day script validity (`livestock-husbandry.ts:1123-1125`); recovery: the ledger shows both lines.
- **Following "Act on this" into the wrong action** - prevention: the button label names the destination ("Open procedures", "Book second opinion"); recovery: the card keeps the suggestion visible.
- **An unread health value shown as Healthy** - prevention: unknown health renders "not assessed", never Healthy or 0; recovery: the consult stays available.

## Emotional experience and pacing

- **Before:** worry - an animal is off its feed and the cause is unclear.
- **During:** careful weighing of cheap advice against an immediate procedure, with the herd's number visible.
- **After:** relief when health recovers; gravity and respect at euthanasia.
- **Peak and ending:** the reply arriving with a clear suggestion is the peak; the health-log line after treatment is the ending. Remove the feeling that fees buy health directly.

## Juice and feedback moments

- **Consult reply ready** (Guided Farm 2 / Manual 1 / AI 0): the reply card rises in the inbox with a "CONSULT REPLY READY" notice; reduced motion: static card; sound: soft bell, opt-in.
- **Procedure result** (Guided Farm 3 at the first successful procedure / Manual 1 / AI 0): the health number rolls to its settled value and the disease or quarantine chip clears; reduced motion: final delta text; sound: gentle tone, opt-in.
- **Healthy-herd refusal** (Guided Farm 1 / Manual 1 / AI 0): the refusal names the consult alternative and the herd stays selected; reduced motion: same; sound: none.
- **Euthanasia confirmation** (Guided Farm 2 / Manual 1 / AI 0): a heavy, quiet dialog with the animal list and total; reduced motion: same; sound: none.

## Open questions

- Do students read the $250 consult as expensive advice or as a cheap vet visit?
- Should a reply always name a specific procedure, or is open-ended advice more honest?
- Is a two-tab clinic enough to separate advice from procedures, or does each tab need its own verb vocabulary ("ask" versus "book") everywhere?

## Acceptance criteria

- [ ] A student can get a vet reply and then run a real procedure without confusing the two.
- [ ] The reply changes no health by itself, and a procedure visibly does.
- [ ] A healthy herd is refused with a helpful next step.
- [ ] Every procedure shows price, requirements and effect before confirmation.
- [ ] Fees post once, itemized, and appear in the journal and the professional-fee ledger line.
- [ ] The pending consult, its reply day and the CONSULT REPLY READY notice are inspectable.
- [ ] Budget and script rejections charge nothing and explain the fix.
- [ ] Euthanasia cannot be triggered by a single casual tap and its dialog names the animals and total.
- [ ] Vet standing is visible in the clinic and survives the season.
- [ ] The brief is bounded (12-4000 characters) with a live counter, and Submit's disabled state names the counter as the reason.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the clinic tabs are keyboard-operable with Escape and focus return.
- [ ] A test names the advice-does-not-heal rule and the euthanasia double confirmation.

## Core dependencies (out of scope)

- Disease progression, treatment efficacy, reproduction and the accuracy/bias reply model are engine-owned; the UX only makes the results and the advice-versus-procedure split visible.
- The drug formulary, dosage and script rules are core compliance systems; the UI reflects the gates that exist.
- Individual animal personalities or home-life stories are out of scope for this professional-service surface.
