# Stockperson (stock handling and health specialty) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-08-stockperson.md` against the current FarmBench dashboard.

## Verdict

Partially supported - treat, quarantine and herd diagnostic exist as Guided actions, but there is no herd health card, diagnostics panel, quarantine pen, biosecurity checklist or movement records.

## What the prompt asks for

- Make routine herd health a checklist the player can run, not a hidden stat.
- Reward timely handling: condition scoring, drenching, footbath, shearing, quarantine, movement checks, deadstock disposal.
- Make biosecurity a gate with consequences, not a notice.
- Show that the stockperson is a specialty on a worker, with no separate wage band.
- Keep diagnostics readable so a looming issue is visible before it is a loss.
- Provide a herd health card (task list with due dates, assigned hand, skill badge, status, "why it matters").
- Provide a diagnostics panel (body condition, parasite load, foot score, mortality, lab results as sparkline plus latest value plus band).
- Provide a quarantine pen (animals, reason, days remaining, release criteria).
- Provide a biosecurity checklist (visitors, equipment cleaning, isolation rules, pass or gap) and movement records with the regulator gate.
- Preview hours, supplies, cost and expected diagnostic before commitment.
- Warn about skill floors, unfinished quarantine and biosecurity gaps.
- Land screening results in the inbox with a recommended action.
- Show a missed check as overdue with its consequence, not a silent skip.
- Support assign specialty, health rotation, condition score, drench, footbath/shear, quarantine, movement check and deadstock disposal.
- In AI mode, show tasks done, readings, quarantine and biosecurity status.
- Keyboard task list, readings as numbers plus band words, tables reflowing to cards, reduced motion, full dates with relative hints, plain-language warnings.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the stockperson specialty | no | partial | no | `manage_workforce` shortcut/tool; `workforce-panel.tsx` shows certifications but no specialty chip |
| Run a condition score or health check | partial | partial | no | `herd-status` (`get_herd_status`) and `herd-diagnostic` (`run_herd_diagnostic`) in `action-catalog.ts`; `SchemaForm` inputs only |
| Drench, footbath, shear | no | partial | no | Care tasks exist in the engine and appear as specialist tools in Manual's tool browser; no dedicated UI |
| Quarantine an animal | partial | partial | no | `quarantine` action on `quarantine_herd`; no pen view or release criteria |
| Health task list with due dates and skill badge | no | no | no | No component; alerts are one-line strings in `journal-panel.tsx` |
| Diagnostics panel with history and bands | no | no | no | `selected-entity.tsx` shows species/head only; no reading history |
| Biosecurity checklist and movement records | no | partial | no | Tools are in the registry but no checklist or gate is rendered |
| Preview hours, supplies, cost, expected reading | partial | partial | no | `action-dialog.tsx` preview is code + sections + primitive details |
| Missed check shown as overdue with consequence | no | no | no | Alerts have no action buttons or severity treatment |
| AI health job view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/workforce-panel.tsx` shows certifications as a comma string; there is no specialty badge, health-task assignment or wage-band clarity.
- `src/_astro/src/game/action-catalog.ts` has no drench, footbath, shear, condition-score, movement or disposal definitions; herd health is split between generic herd actions and uncatalogued specialist tools.
- `src/_astro/src/components/game/selected-entity.tsx` is the only herd surface and shows no readings, history or health status.
- `src/_astro/src/components/game/journal-panel.tsx` renders alerts as text with no severity, due date or Run now action.
- `src/_elysia/app/src/sessions/observation.ts` projects herds as raw records and workers without specialty; diagnostics history is not exposed.
- `src/_astro/src/game/tutorial.ts` has no health or biosecurity objective.

## Proposed UX

- **Herd health card (Guided, under the selected herd):** task rows - Body condition, FEC/drench, Footbath, Shearing, Quarantine review, Movement paperwork, Mortality check - each with due date, assigned hand, skill badge and status (Due / Overdue / Done). A row expands to "why it matters" in one sentence.
- **Diagnostics panel:** small multiples - BCS "2.8, thin", parasite load "low", foot score "2, mild", mortality "0 this month" - each sparkline with latest value and band word, plus a table toggle.
- **Quarantine pen:** animal cards with entry reason, days remaining and release criteria; Return to pen and Vet visit actions.
- **Biosecurity checklist:** visitor log, shared-equipment cleaning, isolation rules; each row Pass or Gap with a Fix action.
- **Movement records:** Pending / Submitted / Cleared tabs with the regulator gate shown as a status row and a Submit action.
- **Health task dialog:** preview hours, supply cost and "what this reading tells you", plus the skill gate ("This task needs skill 0.5+").
- **Missed check recovery:** an overdue card "Body condition check is 5 days overdue. Parasite load may be rising unchecked." with Run now, Assign hand.
- **No-specialist state:** "This health task needs a stockperson (skill 0.5+)." with Assign, Hire, Train.
- **Primary flow:** herd card shows "FEC due" -> open task -> assign stockperson -> preview -> run -> reading updates and journal records it -> inbox recommendation opens the follow-up (treat, extend quarantine, clear paperwork).

## Data and server needs

- Extend `TurnContext.workers` with specialty, specialty skill and wage band.
- Add `herdHealth` per herd: BCS, parasite load, foot score, mortality, vaccinations due, treatments active, quarantine entries with release criteria, recent diagnostics with day and band.
- Add `biosecurity` (checklist rows with pass/gap and fix tool) and `movementRecords` (pending/submitted/cleared with regulator gate).
- Surface overdue health tasks as actionable alerts with due day, severity and enabling tool; `protocol.ts` alerts are currently `unknown[]`.
- Extend `PreviewResult` with hours, supply cost and expected reading for health tools.
- Make screening results durable in `SessionDetail.inbox` (they are informational so they can land there today) and add a link from the inbox entry to the herd.
- Add `GET /api/sessions/:sessionId/herds/:herdId/health` or embed the block in `SessionDetail`; reuse `/preview`.

## Accessibility

- Keyboard path through the task list: Tab to a row, Enter to run, Esc to close; focus returns to the row.
- Readings always show a number plus a band word ("BCS 2.8, thin"), never color alone.
- Animal and movement tables collapse to per-animal cards on narrow screens.
- Reduced motion disables sparkline animation; the table alternative stays.
- Dates are full ("Tue, Mar 12") with relative hints ("in 3 days").
- Warning copy explains unfamiliar terms inline (FEC, BCS, withdrawal).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can assign a stockperson and run a body condition check without reading JSON.
- [ ] Each health task shows who did it, when, and what reading resulted.
- [ ] A quarantine or biosecurity breach has a visible herd consequence and a recovery action.
- [ ] Missing the required specialty blocks the task with a specific reason and next step.
- [ ] Diagnostics are visible before a health issue becomes a loss.
- [ ] The stockperson never appears with a separate wage band.

## Core dependencies (out of scope)

- Diagnostic models, parasite dynamics, disease transmission, skill floors and treatment effects live in the engine. The UX presents readings and consequences.
- Regulatory movement rules and their exact penalties are engine/catalog behavior; the UX shows the gate and remedy.
- Off-duty life is absent by design.
