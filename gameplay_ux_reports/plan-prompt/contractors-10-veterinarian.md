# Veterinarian - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-10-veterinarian.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The vet consult, vet script, disease-clearing visit, husbandry and euthanasia all exist as engine tools, but the dashboard has no clinic, no advice-versus-procedure split and no reply card, so the central lesson - "advice is not a cure" - is never taught on screen.

## What the prompt asks for

- Let the player ask a vet for advice (brief, $250 fee, two-day reply) and separately book real procedures that change herd health.
- Make "advice is not a cure" unmistakable: the reply never heals anything by itself.
- Teach triage: consult early when health declines, but do not consult a healthy herd the vet would refuse to treat.
- Keep money and welfare honest: fees post once, procedures have real effects, a healthy herd is refused, controlled actions need a script.
- Build the relationship: vet standing is visible and durable.
- Provide a two-tab clinic, a consult composer with budget chips, pending/reply cards, a procedure sheet, a health log and a deliberate euthanasia confirmation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See herd health and triage | partial | partial | partial | `animals-desk.tsx:355` `ConditionGauge`; health tab `animals-desk.tsx:529`; "consider a vet check" hint `animals-desk.tsx:125`; alerts arrive via `consultationAlerts` `observe-views.ts:4410` |
| Ask a vet for advice | partial | partial | partial | `manage_consultation` is only a generic specialist action (`action-catalog.ts:1250`); records listed in `info-desk.tsx:21` under a Consultations chip `info-desk.tsx:33`; `manage_consultation` tool `tools/registry/consultation.ts:39` |
| Separate advice from procedures | no | no | no | One generic form for both; no clinic tabs or product framing anywhere in `components/game/` |
| Read a reply and act on it | partial | partial | partial | Generic record detail `info-desk.tsx:354`; hints at `info-desk.tsx:50`; no suggestion chip, confidence or deep link to a procedure |
| Book a procedure | partial | partial | partial | Vaccinate `action-catalog.ts:354`; diagnostic `action-catalog.ts:293`; quarantine `action-catalog.ts:264`; `call_vet` handler `registry-livestock-husbandry.ts:1588`; script `animal-care.ts:1511` |
| Healthy-herd refusal | partial | partial | partial | `call-vet.ts:34` rejects a full-health herd; no frontend copy maps that code |
| Script gate | no | partial | no | `issue_vet_script` is a separate tool `animal-care.ts:1511`; no locked button or "get a script" path on the procedure |
| Euthanasia confirmation | no | no | no | `euthanize_livestock` `animal-care.ts:1583` opens the generic `ActionDialog`; no named-animal dialog |
| Vet standing | no | no | no | `reputation` is skipped by `records.ts:19`; the counterparty panel's kind filter omits professionals `counterparty-plan.ts:8` |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- `Guided Farm`: no vet clinic and no "Ask a vet" / "Book a procedure" verbs on a herd. The only door is the generic specialist catalog entry in `action-catalog.ts:1250`, and consultation records land in the mixed `InfoDesk` list beside sensors and forecasts.
- `InfoDesk` renders a consultation as generic scalar fields (`info-desk.tsx:354`): a pending consult, a resolved reply and an expired one look the same, and there is no reply day countdown, no advice-only banner and no "Act on this" link.
- The consultation alert text uses raw ids and tool names (`consultation.ts:1359` "Consult requested from vet... use manage_livestock action=call_vet"), which is exactly the jargon the lens forbids.
- No brief composer: the `ActionDialog` textarea (`action-dialog.tsx:419`) has no visible 12-character minimum, no quality hint, no budget chips (24 total / 6 per vet, `consultation.ts:95`) and no fee summary before submit.
- No procedure sheet: price, script requirement, staff/tool binding and effect preview are spread across separate tools, and `issue_vet_script` (`animal-care.ts:1511`) is not offered from the procedure that needs it.
- `euthanize_livestock` requires a vet script, a reason and a head count (`animal-care.ts:1583`), but the form does not name the animals or total, and it can appear among quick actions like any other tool.
- `JournalPanel` has no health log: consult, reply, procedure and health delta are not tied together, so the player cannot see that the fee changed nothing while the procedure did.
- Vet standing prices both the consult (`consultation.ts:402`) and the visit (`call-vet.ts:46`), yet it is invisible everywhere, so the price change looks like an unexplained fee.
- `AIScreen`: the trace lists `manage_consultation` and `call_vet` as tool names; no decision line separates "consult (advice)" from "procedure (effect)".

## Proposed UX

Add a **Vet clinic** as a first-class panel reachable from the herd health card and from the Animals desk, with two large tabs so the two products never blur.

- **Health card header:** health number plus word band (Healthy / Watch / Sick / Critical, from `animals-desk.tsx:355`), disease and quarantine chips, withdrawal clock, and two verbs: `Ask a vet` and `Book a procedure`.
- **Ask for advice tab:** "$250 · reply in 2 days · Dr. specialist" with a confidence meter, a scope line ("health questions only"), and the composer: topic fixed to health, herd prefilled, brief box with a live 12-character counter, a "more detail helps the vet" quality hint, three example briefs, budget chips ("2 of 24 consults · 1 of 6 with this vet") and a fee summary.
- **Book a procedure tab:** grouped list - Visit (emergency visit), Reproduction (pregnancy check, assisted birth, sync), Routine care (vaccinate, dehorn, castrate, tag, hoof trim, dental), Diagnostics (lameness score, FEC, SCC), End of life (euthanasia). Each row shows price, effect, requirements and a script badge.
- **Procedure sheet:** what it does, price, requirements (vet script, staff, tool), effect preview ("+10 health, clears disease, clears quarantine"), and a confirm step. The script gate is a locked primary button: "Requires a vet script" with `Get a script ($80)` inline.
- **Pending consult card:** reply day, countdown, brief quality, attached herd and the fixed note "Advice will not change herd health - book a procedure to treat."
- **Reply card:** suggestion chip (investigate / treat / change plan / second opinion / no action), one-paragraph explanation, confidence and bias note, and buttons `Act on this` (deep-links to the matching procedure), `Second opinion`, `Dismiss`.
- **Health log:** every consult, reply, procedure and health delta, filterable by herd, with cost and the settled health before/after.
- **Healthy-herd state:** "This herd is healthy - the vet won't prescribe treatment. Try a consult if you're worried." shown before spending.
- **Euthanasia:** a separate full-width dialog naming the animals, the head count, the total fee and the welfare consequence, with a held (or typed herd id) confirmation; never in quick actions.

Primary flow: notice a health drop -> open the health card -> triage the band -> choose advice or procedure -> confirm and wait -> read the reply -> act or second opinion -> watch the health log record the real delta.

## Data and server needs

- Add a `veterinary` projection to `TurnContext`: per-herd health score and word band, disease/quarantine state, withdrawal clocks, active vet scripts, and the pending/ready consultation list (id, specialist, topic, arrival day, suggestion, confidence, conflict, brief quality, budget used, enabling tool).
- Project a procedure catalog with price, effect, requirements (script, staff, tool) and availability reason, sourced from the husbandry and livestock registries rather than hard-coded in the browser.
- Surface vet standing from `state.reputation` as a band and the price/terms multipliers already computed in `consultation.ts:1531`; keep the raw score optional.
- Add typed `ClinicView`, `ConsultView` and `ProcedureView` to `protocol.ts`, and add consultation ids to `entity-options.ts` so `apply_advice` and second-opinion forms pick records instead of free text.
- Route `CONSULT_REPLY_READY` through a player-facing notice (`observe-alerts.ts:3895`) with a link to the reply card, not a raw code.
- Expose the healthy-herd refusal and script-required reasons as typed, translatable codes with `enablingTool` so the UI can render the copy and the next action.

## Accessibility

- Health is a number plus a word band, never colour alone; the gauge and the chips keep text labels.
- Euthanasia requires a held or typed confirmation, is excluded from quick actions, and keeps focus inside the dialog with an explicit cancel.
- Money is in dollars with a fee breakdown list (fee, script, procedure) rather than a paragraph.
- Reply arrival is announced in a polite live region and is keyboard-reachable from the alert; the reply card's primary action receives focus only after the announcement.
- Reduced motion removes animal and gauge animations; the health delta text remains.
- The brief box has a visible character count and examples for students who freeze; the 12-character rule is stated, not discovered on submit.

## Player mental model and learnability

- **Prerequisites:** the student has a herd and can read a health band (Healthy / Watch / Sick / Critical) from the animals desk.
- **Likely misconception:** "paying the vet heals the herd." A consult is advice; only a procedure changes health, and both the pending card and the reply card repeat that the herd has not changed.
- **First success:** consult on a sick animal, read the reply, and run one recommended procedure that visibly moves the health score and clears a disease chip.
- **Teaching order:** triage the health card, choose advice versus procedure, act on the suggestion, then prevention (routine care, diagnostics, health programme).
- **Safe practice:** the two clinic tabs separate the products, and the procedure sheet previews price, requirements and effect before confirmation; dismissing a reply costs only the fee already paid.

## Usability risks

- **Expecting a consult to cure** - prevention: the pending card and the reply card both say advice will not change herd health; recovery: `Act on this` deep-links to the matching procedure.
- **Booking a procedure on a healthy herd** - prevention: a healthy-herd hint appears before spending and the script button explains the refusal; recovery: the refusal offers a consult instead.
- **Triggering euthanasia by accident** - prevention: it is excluded from quick actions and needs a held/typed confirmation naming animals and total; recovery: the dialog can be abandoned with no cost.
- **Trust risk - a confident reply read as a diagnosis** - prevention: the reply labels the suggestion as advice with a confidence estimate and bias note, while the health score, fee and procedure effect are settled numbers in dollars and points; recovery: the health log records the measured delta so a wrong suggestion is visible, not buried.
- **Losing a pending reply** - prevention: the consult card stays visible past its due day with a "still waiting" state; recovery: it links to the reply stream and the notice.

## Emotional experience and pacing

- **Before:** worry - an animal is off its feed and the cause is unclear.
- **During:** careful weighing of cheap advice against an immediate procedure, with the budget and the script as honest constraints.
- **After:** relief when health recovers; gravity and respect at euthanasia.
- **Peak and ending:** the reply arriving with a clear suggestion is the peak; the health-log line after treatment is the ending. Remove the feeling that fees buy health directly.

## Juice and feedback moments

- **Consult reply ready** (level 2): the reply card arrives with a live-region notice and the suggestion chip settles; reduced motion: static card; sound: soft bell, opt-in.
- **Procedure result** (level 3, milestone only): the health score counts to the settled value and the disease/quarantine chip clears; reduced motion: final delta text; sound: gentle tone, opt-in.
- **Healthy-herd refusal** (level 1): the refusal explains the consult alternative in place; reduced motion: same; sound: none.
- **Euthanasia confirmation** (level 2, deliberately quiet): a heavy dialog naming the animals and total; reduced motion: same; sound: none. Manual stays at level 1, the AI cockpit at 0-1, evidence at 0.

## Open questions

- Do students treat the $250 consult as expensive advice or as a cheap vet visit?
- Should the reply card always suggest a specific procedure, or is open-ended advice more honest?
- Is the two-tab clinic enough to separate advice from procedures, or does each tab need its own vocabulary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can get a vet reply and then run a real procedure without confusing the two.
- [ ] The reply visibly changes no health by itself, and a procedure visibly does.
- [ ] A healthy herd is refused with a helpful next step.
- [ ] Every procedure shows price, requirements and effect before confirmation.
- [ ] Fees post once and appear in the journal and the professional-fee ledger line.
- [ ] The pending consult, its reply day and the CONSULT REPLY READY notice are inspectable.
- [ ] Budget and script rejections charge nothing and explain the fix.
- [ ] Euthanasia cannot be triggered by a single casual tap.
- [ ] Vet standing is visible and survives the season.

## Core dependencies (out of scope)

- Disease progression, treatment efficacy, reproduction and the accuracy/bias reply draw are engine-owned (`consultation.ts:527`); the UX asks only that results and the advice-versus-procedure split are visible.
- The full drug formulary, dosage and script rules are core compliance systems; the UI reflects the gates that exist.
- Individual animal personalities or home-life stories are out of scope for this professional-service surface.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `Guided Farm`: no vet clinic and no "Ask a vet" / "Book a procedure" verbs on a herd. The only door is the generic specialist catalog entry in `action-catalog.ts:1250`, and consultation records land in the mixed `InfoDesk` list beside sensors and forecasts. - _likely addressed - verify_ (wave: "consult reply card")
  - `InfoDesk` renders a consultation as generic scalar fields (`info-desk.tsx:354`): a pending consult, a resolved reply and an expired one look the same, and there is no reply day countdown, no advice-only banner and no "Act on this" link. - _likely addressed - verify_ (wave: "consult reply card")
  - The consultation alert text uses raw ids and tool names (`consultation.ts:1359` "Consult requested from vet... use manage_livestock action=call_vet"), which is exactly the jargon the lens forbids. - _likely addressed - verify_ (wave: "consult reply card")
  - No brief composer: the `ActionDialog` textarea (`action-dialog.tsx:419`) has no visible 12-character minimum, no quality hint, no budget chips (24 total / 6 per vet, `consultation.ts:95`) and no fee summary before submit. - _likely addressed - verify_ (wave: "consult reply card")
  - No procedure sheet: price, script requirement, staff/tool binding and effect preview are spread across separate tools, and `issue_vet_script` (`animal-care.ts:1511`) is not offered from the procedure that needs it. - still open
  - `euthanize_livestock` requires a vet script, a reason and a head count (`animal-care.ts:1583`), but the form does not name the animals or total, and it can appear among quick actions like any other tool. - still open
  - `JournalPanel` has no health log: consult, reply, procedure and health delta are not tied together, so the player cannot see that the fee changed nothing while the procedure did. - _likely addressed - verify_ (wave: "consult reply card")
  - Vet standing prices both the consult (`consultation.ts:402`) and the visit (`call-vet.ts:46`), yet it is invisible everywhere, so the price change looks like an unexplained fee. - _likely addressed - verify_ (wave: "consult reply card")
  - `AIScreen`: the trace lists `manage_consultation` and `call_vet` as tool names; no decision line separates "consult (advice)" from "procedure (effect)". - _likely addressed - verify_ (wave: "consult reply card")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
