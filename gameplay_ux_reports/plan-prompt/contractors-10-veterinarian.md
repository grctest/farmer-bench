# Veterinarian - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-10-veterinarian.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the paid vet consult, a generic pending/ready reply card and real vet procedures (visit, pregnancy check, euthanasia, routine care) exist in the engine, but the herd health card has no vet verb, the reply card cannot say whether a reply is advice or a procedure, and the script, healthy-herd and euthanasia gates are reachable only through raw tool forms.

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
| Ask a vet from the herd health card | no | partial | partial | The Health tab shows withdrawal clocks, minerals and alerts, with no vet verb (`animals-desk.tsx:1968-1985`; hint at `herd-plan.ts:966-970`). Booking is only the derived specialist form (`action-catalog.ts:2657-2688`) for `manage_consultation` (`registry/consultation.ts:142-143`). |
| Fee, lag and scope before spending | partial | partial | partial | The tool description lists $250 and two days (`registry/consultation.ts:143`), but the form is generic and the reply card shows the fee only after booking as "charged at request" (`info-desk.tsx:304-309`). |
| Brief composer: counter, examples, 12-4000 bounds | no | partial | partial | `brief` is a plain string property (`registry/consultation.ts:55`) rendered by the generic dialog (`action-catalog.ts:2676-2683`). The 12-character minimum is server-side only (`consultation.ts:102-103,414-416`), with no live counter or examples. |
| Advice versus procedure made unmistakable | partial | partial | no | The reply card prints "advice or procedure: not published" (`info-desk.tsx:320-321`). A health reply always deep-links to `call_vet`, even for `investigate`, `no_action` or `seek_second_opinion` (`consultation.ts:1198-1200`). |
| Pending consult with reply day and countdown | yes | partial | partial | Reply timing is derived from `arrivalDay` (`info-desk.tsx:268-277,302`), but only inside the generic Info desk inbox (`:1797-1815`). |
| Reply suggestion, confidence and bias | partial | partial | partial | Confidence is shown (`info-desk.tsx:310-315`); bias and accuracy are absent from the alert shape (`consultation.ts:1394-1434`) and the card interface (`info-desk.tsx:153-172`). |
| Second opinion | no | partial | no | `resolve_second_opinion` now accepts every specialist (`consultation.ts:1076-1085`) but without a second paid id it reconciles against the free extension bulletin (`:1115-1177`), and the vet reply's button still opens `call_vet` (`:1198-1200`). |
| Real procedures with visible effects | partial | partial | partial | `call_vet` adds +10 health and clears disease (`call-vet.ts:76-84`); pregnancy check costs $15 (`registry-livestock-husbandry.ts:671-740`); euthanasia and routine care are actions inside `manage_livestock` (`registry-livestock.ts:244-246`). No procedure sheet previews the effect. |
| Script gate with an enabling path | no | partial | no | `call_vet` refuses without a script and names `issue_vet_script` (`call-vet.ts:32-40`); that tool is a raw specialist form (`animal-care.ts:1511-1568`) with no frontend entry of its own. |
| Healthy-herd refusal with next step | partial | no | no | The refusal is a bare "herd is already at full health" (`call-vet.ts:41-48`); it never offers a consult instead. |
| Euthanasia safety | partial | partial | no | It is flagged irreversible with an acknowledgement checkbox (`action-catalog.ts:2475-2494`; `action-dialog.tsx:732-790`) and needs a vet script, a reason and cash (`animal-care.ts:1588-1700`), but there is no typed confirmation naming animals and total. |
| Fees post once and appear in the ledger | partial | yes | partial | Consults post to `professional_fees` (`consultation.ts:524-540`); visits, scripts and euthanasia post to `veterinary` (`call-vet.ts:64-74`; `animal-care.ts:1543-1548`). Only the generic journal/ledger shows them (`journal-panel.tsx`, `integrity-desk.tsx:456`). |
| Vet standing visible and durable | partial | partial | no | Booking and settlement adjust `COUNTERPARTY.vet` (`consultation.ts:549-557,771-783`), and the score appears in the generic reputation slice (`observe-views.ts:5426-5443`) and counterparty plan (`counterparty-plan.ts:498-539`), but there is no clinic header or price-multiplier readout (`vetConsultStanding`, `consultation.ts:1663-1670`). |
| Health log of consults, replies and deltas | no | no | no | The herd History tab is a generic linked-record list (`herd-plan.ts:949-960`); nothing filters to veterinary events or health deltas. |
| AI decision line advice vs procedure | no | no | no | The trace only humanizes tool names (`decision-trace-panel.tsx:44-60`), and `manage_consultation` has no domain mapping (`decision-trace.ts:1-20`). |

## Gaps

- There is no vet entry on the animal that is sick: the Health tab offers clocks and minerals but no "Ask a vet" or "Book a procedure" (`animals-desk.tsx:1968-1985`).
- The booking form is a raw argument list: `action`, `specialistId`, `topic`, `brief`, with `id` and `consultationId` hidden under "More arguments" (`action-catalog.ts:2676-2683`; `action-dialog.tsx:190-201,623-627`).
- Both `manage_consultation` and its `request_consultation` alias can surface as separate specialist actions, so the player sees two near-identical forms (`registry/consultation.ts:32-34,407-423`).
- The brief is silently truncated to 500 characters when stored (`consultation.ts:512`), and no 4000-character maximum is enforced, so a long brief loses detail the reply never mentions.
- The card drops the budget counters the alert already carries: `used`, `max`, `perSpecialist`, `maxPerSpecialist` (`consultation.ts:1447-1460` versus `info-desk.tsx:153-172`).
- `Reply kind` is literally "advice or procedure: not published" (`info-desk.tsx:320-321`), which is the one distinction the prompt calls the whole game.
- A vet reply with a low-confidence suggestion offers "Act on this" pointing at `call_vet`, not at a second opinion or a procedure choice (`consultation.ts:1198-1200`; `info-desk.tsx:347-365`).
- A scripted visit charges the $80 vet-visit fee twice: once for `issue_vet_script` (`animal-care.ts:1537`; `livestock-husbandry.ts:1135`) and once for `call_vet` (`call-vet.ts:22`).
- Mastitis treatment charges the same $80 vet fee again (`animal-care.ts:2086`), while the script is described as a visit fee valid for seven days (`livestock-husbandry.ts:1130-1133`).
- The published prices disagree: the information-source table says the veterinarian lags one day (`info-network.ts:86-95`) while `SPECIALISTS.vet` says two (`consultation.ts:36-43`).
- Euthanasia is one generic dialog with an acknowledgement checkbox; the animal names, the vet fee and the $25/head disposal are not previewed together (`animal-care.ts:1670-1700`).

## Proposed UX

- **Herd health card.** A band row "Health 62% · Watch" with disease and quarantine chips and two verbs: "Ask a vet" (advice) and "Book a procedure" (effect). One line underneath: "A consult gives advice; it does not treat the herd."
- **Vet clinic dialog.** Two tabs whose labels are the product names: "Ask for advice" and "Book a procedure". The header reads "$250 · replies in 2 days · health specialist · standing 64/100".
- **Advice tab.** The brief box with a live "12 characters minimum" counter, two example briefs, a quality hint ("More detail helps the vet"), budget chips ("2 of 24 consults this year · 1 of 6 with this vet"), and a fee summary beside "Request advice - $250".
- **Brief quality.** Show "Brief quality 0.7 - detail earns a better reply" as a labelled estimate, because `briefQuality` is a real engine input (`consultation.ts:496-498`).
- **Pending consult card.** Reply day, countdown, brief quality, cancel with a refund/forfeit statement (`cancelConsultation`, `consultation.ts:1544-1661`), and the persistent line "The vet will not change herd health; only a procedure does."
- **Reply card.** An "Advice only" chip, the suggestion, one paragraph, confidence as a percentage plus a word, the published bias as "leans optimistic +0.04", and the herd's unchanged health number beside it.
- **Reply actions.** "Review procedures" opens the procedure tab with the matching item highlighted; "Second opinion" books another paid reply when the budget allows; "Dismiss" records the decision.
- **Procedure sheet.** What it does, price, requirements (script, staff, machine, cash), an effect preview ("Health +10 · clears the recorded disease") and a confirm step. A locked row carries "Requires a vet script" plus "Issue script - $80 (valid 7 days)".
- **Euthanasia.** A separate heavy dialog listing the animals, the vet fee, disposal per head, the welfare consequence and the resulting cash; a typed herd id or a press-and-hold confirm; never in quick actions.
- **Health log.** One filtered list per herd: consult requested, reply, procedure, health delta, cost and day, each linking to its record.
- **Manual.** Keep the raw forms but rename the fields through `fieldHintFor`-style hints, group `action/specialist/topic` into three selects, and show the $250 fee and two-day reply before Submit.

## Data and server needs

- Extend `ConsultationAlert` (`consultation.ts:1394-1434`) with `adviceOnly`, `replyKind`, `accuracy`, `bias`, `briefQuality` band and a `procedureHint`.
- Add a vet desk projection, or extend the Animals desk view, with `vetConsultStanding` (`consultation.ts:1663-1670`), the consult budget, pending/ready replies and the procedure catalog.
- Route `consultEnablingTool` by specialist and suggestion (`consultation.ts:1198-1214`); for the vet map `treat` to concrete procedure ids instead of always `call_vet`.
- Expose `vetScriptFor` state (`livestock-husbandry.ts:1130-1185`) and procedure fees so the sheet can preview without invoking.
- Make one script cover one visit, or itemize the script and the visit as separate products (`animal-care.ts:1537`; `call-vet.ts:22`).
- Reconcile the vet lag in `info-network.ts:86-95` with `SPECIALISTS.vet` (`consultation.ts:36-43`) from one source.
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

- **Prerequisites:** the student has a herd and can read a health band; the Health tab already shows withdrawal clocks and alerts (`animals-desk.tsx:1968-1985`).
- **Likely misconception:** "paying the vet heals the herd." The pending and reply cards repeat that a consult only advises, and the reply shows the health number unchanged.
- **First success:** consult on a sick animal, read the reply, then run one recommended procedure that visibly moves the health score.
- **Teaching order:** triage the health card, choose advice versus procedure, act on the suggestion, then prevention through diagnostics and routine care.
- **Safe practice:** the two clinic tabs and the procedure sheet's preview make the products distinct before any money is committed.

## Usability risks

- **Expecting a consult to cure** - prevention: "Advice only" on the pending and reply cards; recovery: "Review procedures" opens the sheet with the suggested item highlighted.
- **Booking a procedure on a healthy herd** - prevention: a healthy-herd hint before spending; recovery: the refusal names the consult alternative (`call-vet.ts:41-48`).
- **Triggering euthanasia by accident** - prevention: excluded from quick actions and a named, typed confirmation; recovery: the dialog can be abandoned with no cost.
- **Trust risk: paying twice for one visit** - prevention: the sheet itemizes script and visit and states the seven-day script validity (`livestock-husbandry.ts:1130-1133`); recovery: the ledger shows both lines.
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
- Individual animal personalities and home-life stories are out of scope for this professional-service surface.
