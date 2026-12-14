# Crop consultant / agronomist - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Crop scouting, spraying and fertilising exist as real tools and the agronomist consult is fully modelled, but the dashboard never shows the conflict of interest, the reply as a decision card, or the label/PHI/REI gates together, so the prompt's core lesson - learning when to trust advice - has no surface.

## What the prompt asks for

- Let the player consult an agronomist ($150 fee, three-day reply, crop topic) and then investigate, treat, change the plan, get a second opinion or do nothing.
- Make the conflict of interest visible before the player acts on a "treat" suggestion.
- Keep advice and intervention separate: no crop state changes until the player runs a real tool.
- Teach scouting, PHI/REI and label gates around any actual spray.
- Preserve the duality: the same expert appears as a paid information source and as a specialist, and both surfaces agree on price and bias.
- Provide a crop health card, consultant panel, brief composer, reply card with a conflict ribbon, action-plan card, second-opinion flow and spray-day panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See crop symptoms, stage, spray window | partial | partial | partial | `crop-desk.tsx:271` nutrient gauges; spray-label records `crop-desk.tsx:512` with PHI/REI `crop-desk.tsx:520`; `Scout a field` `action-catalog.ts:116` |
| Ask the agronomist | partial | partial | partial | Generic specialist action `action-catalog.ts:1250`; consult records listed under `info-desk.tsx:33`; tool `registry/consultation.ts:39` |
| Conflict-of-interest disclosure | no | no | no | `conflictOfInterest`/`conflictNoted` are persisted (`consultation.ts:225`, `:639`) but no component renders them |
| Read a reply and choose a next step | partial | partial | partial | Generic record fields in `info-desk.tsx:354`; suggestion hint group `info-desk.tsx:50`; no Act / Second opinion / Dismiss |
| Spray or fertilise with gates | yes | yes | partial | `Spray a field` `action-catalog.ts:106`; `Fertilize a field` `action-catalog.ts:97`; PHI/REI/label gates described at `field-work.ts:369` |
| Label, PHI/REI and cost preview | partial | partial | no | Label rows in `crop-desk.tsx:512`; the spray form's gate is a post-submit error, not a pre-flight panel |
| Second opinion | partial | partial | partial | Engine path `consultation.ts:1007`; only a generic `resolve_second_opinion` action in `registry/consultation.ts:279`; no UI |
| Consistent info-source listing | no | no | no | `crop_consultant` exists in `info-network.ts:77` and `reputation.ts:31`, but no dashboard surface lists it |
| Agronomist standing | no | no | no | `reputation` skipped by `records.ts:19`; counterparty kinds omit professionals `counterparty-plan.ts:8` |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- `Guided Farm`: no crop health card, no "Ask an agronomist" verb and no action-plan card. The consult is one line in the specialist catch-all (`action-catalog.ts:1250`) and its record sits in `InfoDesk` among sensors and weather subscriptions.
- The conflict disclosure is invisible. The engine deliberately forces `seek_second_opinion` when a conflicted agronomist suggests treat/change plan (`consultation.ts:628`), but the player sees only a suggestion string with no ribbon, no "sells inputs" explanation and no reason the reply hedged.
- `InfoDesk` does not distinguish a pending consult from a resolved reply, show the reply day, or link the suggestion to `spray_field`, `record_crop_plan` or `scout_field` (the enabling tools at `consultation.ts:1112`).
- `spray_field` gates PHI/REI/plant-back/buffer in the engine (`field-work.ts:369`), but the action dialog shows no dates, no pollinator warning and no total cost before submit; a blocked spray returns a code the frontend does not translate.
- No second-opinion flow: `resolve_second_opinion` exists (`registry/consultation.ts:279`) but needs a consultation id typed by hand, and the reconciled two-reply path (`consultation.ts:1031`) is invisible.
- The information-source entry and the specialist panel cannot contradict each other today only because neither is rendered; the shared `$150` price and `0.12` bias live in tool status text (`registry/consultation.ts:194`) and in `SPECIALISTS.agronomist` (`consultation.ts:44`).
- `JournalPanel` does not tie a treatment back to the advice that motivated it, so the fee and the spray cost are unrelated lines.
- `AIScreen`: the trace shows `manage_consultation` and `spray_field` as tool names; no decision line records how the conflict was handled or whether a second opinion was sought.

## Proposed UX

Add an **Agronomy desk** on the Crops surface and make the reply actionable.

- **Crop health card:** per field - symptoms, pest pressure, growth stage, nutrient flags, spray window, PHI/REI state and `Ask an agronomist`.
- **Consultant panel:** "$150 · reply in 3 days · crop specialist", a confidence meter, a prominent "May profit from recommendations" badge, budget chips ("2 of 24 · 1 of 6 with her") and a one-line scope note.
- **Brief composer:** crop and field prefilled, symptom checklist, free-text brief with a live 12-character counter and examples, and a "What the consultant sees" summary (stage, symptoms, recent sprays).
- **Reply card:** suggestion chip, explanation, confidence, bias note, conflict ribbon when flagged, and buttons `Act`, `Second opinion`, `Dismiss`; when conflicted or below 0.6 confidence, `Second opinion` is the primary button and `Act` is secondary.
- **Action plan card:** the concrete next step - spray (product, rate, acres, cost), fertilise, scout detail, or plan change - with the label/PHI/REI gate shown inline and a `Do this` button that opens the real tool prefilled.
- **Second-opinion flow:** the new brief pre-fills from the first, the budget chip decrements, and the reconciled verdict shows both replies' confidence with "cleared" or "still conflicted".
- **Spray-day panel:** product, rate, PHI and REI as dates plus day counts, weather window, pollinator warning and total cost, all before confirmation.
- **Information-source entry:** a `Crop consultant` directory row that reads from the same `ConsultView` as the panel, so price, topics and bias cannot disagree.
- **No-action decision:** a reason field that writes a journal line, so declining advice is a recorded choice, not a dead end.

Primary flow: notice spots or yellowing -> scout -> consult -> read the reply and its conflict ribbon -> second opinion or act -> gated spray with label/PHI/REI -> journal ties the treatment to the advice.

## Data and server needs

- Add an `agronomy` projection to `TurnContext`: per-field symptoms, pest pressure, stage, spray window, PHI/REI dates, label summary, pollinator risk and active nutrient flags.
- Add a `consultations` list with specialist, topic, arrival day, suggestion, confidence, bias, conflict, second-opinion state, budget used and enabling tool; add consultation ids to `entity-options.ts`.
- Expose the label/PHI/REI data already enforced at `field-work.ts:369` so the spray dialog can gate before submit instead of after.
- Surface agronomist and `crop_consultant` standing from `state.reputation` through the existing readout style (`consultation.ts:1554`), without exposing hidden accuracy draws.
- Keep one `ConsultView` shared by the information-source listing and the specialist panel so price and bias are single-sourced.
- Map spray, PHI and second-opinion error codes to player copy with `enablingTool` (see `language.ts:32` for the current code table).

## Accessibility

- The conflict badge uses an icon, a text label and a tooltip - never colour alone.
- Suggestion chips have plain-language definitions on focus; "treat" is explained as "apply an input", not assumed.
- Forms keep crop and field first and collapse advanced rate options (`action-dialog.tsx:189`); units appear on every rate.
- Money is dollars; PHI/REI show as dates plus day counts; the spray cost is a line-item list.
- Reply arrival is announced in a live region and the card is keyboard reachable from the alert.
- Reduced motion removes drifting pest icons and count-ups; the symptom list and final numbers remain.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop symptom and knows a spray needs a label and a window.
- **Likely misconception:** "the consultant is neutral." She also sells inputs, so the conflict ribbon is shown before a "treat" suggestion is acted on.
- **First success:** scout, consult, and then either run a gated spray or record a no-action decision with a reason.
- **Teaching order:** read symptoms, write a useful brief, weigh the advice with its bias, then act through the real gated tool.
- **Safe practice:** the reply card's `Second opinion` and `Dismiss` paths let a student practise judgment before any spray is booked; the spray-day panel is a preview until confirmed.

## Usability risks

- **Acting on a conflicted "treat" suggestion** - prevention: a conflicted or low-confidence reply makes `Second opinion` primary and explains the "sells inputs" conflict; recovery: the action plan still links to a gated spray with PHI/REI and cost.
- **Assuming the fee fixed the crop** - prevention: the reply card states "advice only - your crop has not changed"; recovery: the journal ties any change to the treatment, not the consult.
- **Spraying inside a PHI window** - prevention: the spray-day panel shows PHI and REI dates before confirmation; recovery: the block names the dates and the harvest risk.
- **Trust risk - a suggestion read as a prescription** - prevention: the reply labels the suggestion and confidence as an estimate, separates the settled $150 fee from the treatment cost (settled only at spray), and shows PHI/REI as fixed dates; recovery: the journal reconciles the advice against the scouted result afterwards.
- **Letting the two surfaces disagree** - prevention: the directory entry and the panel read one `ConsultView`; recovery: any mismatch is a defect with a single source to fix.

## Emotional experience and pacing

- **Before:** uncertainty - something is eating the crop and the right response is unclear.
- **During:** healthy skepticism while reading advice that may be self-serving.
- **After:** justification when the treatment works, or satisfaction when declining was right.
- **Peak and ending:** the conflict ribbon appearing on a treat suggestion is the peak; the recorded decision is the ending. Remove the feeling of being sold to.

## Juice and feedback moments

- **Reply ready** (level 2): the card lands with a live-region notice and, when flagged, the conflict ribbon draws once; reduced motion: static ribbon; sound: soft bell, opt-in.
- **Second opinion chosen** (level 1): the brief pre-fills and the budget chip decrements; reduced motion: same; sound: none.
- **Spray applied** (level 3, milestone): the field treatment chip updates and the symptom list settles to the new state; reduced motion: final symptom list; sound: sprayer hiss, opt-in.
- **PHI/REI block** (level 1): the block shows the dates and the harvest-risk sentence; reduced motion: same; sound: none. Manual stays at level 1, the cockpit at 0-1, evidence at 0.

## Open questions

- Do students notice the conflict ribbon before clicking "treat", or only afterwards?
- Is $150 advice most useful early when symptoms are vague, or late when a decision is close?
- Should a conflicted reply ever be blocked outright rather than nudged toward a second opinion?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout, consult and then either treat or decline, with the reason recorded.
- [ ] The reply never changes crop state, and the conflict of interest is visible before acting.
- [ ] A low-confidence or conflicted reply steers to a second opinion.
- [ ] Spray/fertilise shows label, PHI/REI, cost and a confirmation before applying.
- [ ] The fee posts once, and the treatment cost posts separately.
- [ ] The specialist and information-source surfaces show consistent price and bias.
- [ ] Out-of-scope and budget rejections charge nothing and name the right specialist.
- [ ] The pending consult and its due day are inspectable.

## Core dependencies (out of scope)

- Crop-pest dynamics, nutrient response, advice accuracy/bias and the effect of a treatment are engine-owned (`consultation.ts:527`); the UX only makes them visible.
- The full label/chemical catalog and PHI/REI rules are core compliance systems; the UI reflects them.
- Whether the consultant's conflict should force a second opinion is a core rule question; the UX can strongly nudge but cannot change the rule.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `Guided Farm`: no crop health card, no "Ask an agronomist" verb and no action-plan card. The consult is one line in the specialist catch-all (`action-catalog.ts:1250`) and its record sits in `InfoDesk` among sensors and weather subscriptions. - _likely addressed - verify_ (wave: "consult reply card")
  - The conflict disclosure is invisible. The engine deliberately forces `seek_second_opinion` when a conflicted agronomist suggests treat/change plan (`consultation.ts:628`), but the player sees only a suggestion string with no ribbon, no "sells inputs" explanation and no reason the reply hedged. - _likely addressed - verify_ (wave: "consult reply card")
  - `InfoDesk` does not distinguish a pending consult from a resolved reply, show the reply day, or link the suggestion to `spray_field`, `record_crop_plan` or `scout_field` (the enabling tools at `consultation.ts:1112`). - _likely addressed - verify_ (wave: "consult reply card")
  - `spray_field` gates PHI/REI/plant-back/buffer in the engine (`field-work.ts:369`), but the action dialog shows no dates, no pollinator warning and no total cost before submit; a blocked spray returns a code the frontend does not translate. - still open
  - No second-opinion flow: `resolve_second_opinion` exists (`registry/consultation.ts:279`) but needs a consultation id typed by hand, and the reconciled two-reply path (`consultation.ts:1031`) is invisible. - _likely addressed - verify_ (wave: "consult reply card")
  - The information-source entry and the specialist panel cannot contradict each other today only because neither is rendered; the shared `$150` price and `0.12` bias live in tool status text (`registry/consultation.ts:194`) and in `SPECIALISTS.agronomist` (`consultation.ts:44`). - _likely addressed - verify_ (wave: "consult reply card")
  - `JournalPanel` does not tie a treatment back to the advice that motivated it, so the fee and the spray cost are unrelated lines. - still open
  - `AIScreen`: the trace shows `manage_consultation` and `spray_field` as tool names; no decision line records how the conflict was handled or whether a second opinion was sought. - _likely addressed - verify_ (wave: "consult reply card")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
