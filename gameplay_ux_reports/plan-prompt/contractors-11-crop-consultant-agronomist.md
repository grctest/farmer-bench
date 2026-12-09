# Crop consultant / agronomist - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Crop consults, spraying and fertilising all exist as tools, but the dashboard never shows the conflict of interest, the reply as a decision card, or the label/PHI/REI gates, so the prompt's core lesson - learning when to trust advice - has no surface.

## What the prompt asks for

- Consult an agronomist (fee, three-day reply, crop topic), then investigate, treat, change the plan, get a second opinion or do nothing.
- Make the conflict of interest visible before acting on a "treat" suggestion.
- Keep advice and intervention separate: no crop state changes until a real tool runs.
- Teach scouting, PHI/REI and label gates around an actual spray.
- Preserve the duality: the same expert appears as a paid information source and as a specialist, with consistent price and bias.
- Provide a crop health card, consultant panel, brief composer, reply card with a conflict ribbon, action-plan card and spray-day panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See crop symptoms and growth stage | partial | partial | no | Field tiles show crop/stage; `Scout a field` chore exists in `action-catalog.ts`; no symptom card |
| Ask the agronomist | partial | partial | partial | Specialist `manage_consultation` action via "More tools" -> `ActionDialog`; `schema-form.tsx` in Manual |
| Conflict-of-interest disclosure | no | no | no | `conflictOfInterest` is returned in consultation status data; never rendered as a badge |
| Read a reply and choose next step | partial | partial | no | Reply text in `inbox-card.tsx`; no Act / Second opinion / Dismiss |
| Spray or fertilise with gates | yes | yes | partial | `Spray a field`, `Fertilize a field` chores in Guided; `spray_field`/`fertilise_field` forms |
| Label, PHI/REI and cost preview | no | no | no | No PHI/REI projection in `TurnContext`; preview shows changed sections only |
| Second opinion | partial | partial | no | Same consultation tool; no dedicated flow or id picker |
| Consistent info-source listing | no | no | no | No directory surface for `crop_consultant` |
| Standing | no | no | no | `reputation` is skipped by `records.ts` |

## Gaps

- `Guided Farm`: no crop health card, no "Ask an agronomist" verb and no action-plan card. Consults sit behind "More tools".
- `ActionDialog`: no conflict badge, no budget chips, no brief-quality hint, and no steered "Second opinion" when confidence is low.
- `InboxCard`: the reply is plain text with no suggestion chip, confidence, bias note or deep link to spray/fertilise.
- `spray_field` form: no PHI/REI dates, pollinator warning, label summary or total cost preview.
- `JournalPanel`: does not tie the treatment back to the advice that motivated it.
- `AIScreen`: no decision line recording how the conflict was handled; transcript lists tool names.

## Proposed UX

Add an **Agronomy desk** and make replies actionable.

- **Crop health card:** symptoms, pest pressure, stage, spray window and `Ask an agronomist`.
- **Consultant panel:** $150, 3-day reply, confidence meter, a prominent "May profit from recommendations" badge and budget chips (24 total / 6 with her).
- **Brief composer:** crop and field prefilled, symptom checklist, free-text brief with a 12-character minimum, and a "What the consultant sees" summary.
- **Reply card:** suggestion chip, explanation, confidence, bias note, conflict ribbon, and buttons `Act`, `Second opinion`, `Dismiss`; when conflicted or low-confidence, `Second opinion` is the primary button.
- **Action plan card:** the concrete next step (spray, fertilise, scout, plan change) with expected cost and any label/PHI/REI gate.
- **Spray-day panel:** product, rate, PHI, REI, weather window, pollinator warning and total cost, all before confirmation.
- **Information-source entry:** the `crop_consultant` listing shows the same $150 price and bias disclosure.

Primary flow: notice -> scout -> consult -> weigh conflict -> second opinion or act -> gated spray -> journal ties action to advice.

## Data and server needs

- Add an `agronomy` projection to `TurnContext`: per-field symptoms, pest pressure, stage, spray window, PHI/REI dates, label info and pollinator risk.
- Add a `consultations` list with specialist, topic, arrival day, suggestion, confidence, bias, conflict and budget used; add consultation IDs to `entity-options.ts`.
- Include `counterparties` standing (from `state.reputation`).
- Expose label/PHI/REI data from the compliance system in `protocol.ts` so the spray dialog can gate on it rather than on a post-submit error.
- Keep one `ConsultView` shared by the information-source listing and the specialist panel so price and bias cannot contradict.

## Accessibility

- The conflict badge uses an icon, text and a tooltip - never colour alone.
- Suggestion chips have plain-language definitions on focus.
- Forms keep crop/field first and collapse advanced rate options.
- Money is dollars; rates carry units; PHI/REI show as dates plus day counts.
- Reply arrival is announced in a live region.
- Reduced motion removes drifting pest icons; the symptom list remains.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout, consult and then either treat or decline, with the reason recorded.
- [ ] The reply never changes crop state, and the conflict of interest is visible before acting.
- [ ] A low-confidence or conflicted reply steers to a second opinion.
- [ ] Spray/fertilise shows label, PHI/REI, cost and a confirmation before applying.
- [ ] The fee posts once and the treatment cost posts separately.
- [ ] The specialist and information-source surfaces show consistent price and bias.
- [ ] Out-of-scope and budget rejections charge nothing and name the right specialist.

## Core dependencies (out of scope)

- Crop-pest dynamics, nutrient response, advice accuracy/bias and the effect of a treatment are engine-owned; the UX only makes them visible.
- The full label/chemical catalog and PHI/REI rules are core compliance systems; the UI reflects them.
- Whether the consultant's conflict should force a second opinion is a core rule question; the UX can strongly nudge but cannot change the rule.
