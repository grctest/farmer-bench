# Grass-fed certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-04-grass-fed.md` against the current FarmBench dashboard.

## Verdict

Partially supported: certification tools and grazing-related livestock tools exist, but the dashboard has no grazing log, paddock summary or pasture evidence view, so the pastured-claim loop cannot be seen or judged.

## What the prompt asks for

- Present grass-fed as a pasture-based livestock claim: enrolment gated on grazing and pasture state, grazing records persisted for audit, premium on eligible outlets.
- Make pasture evidence concrete: paddocks, grazing days, stocking, rotation notes and the herd involved.
- Show the premium where it is real and disclose honestly when it is carryover-only in a fresh run.
- Keep records, audit, suspension and the sale premium visible and recoverable.
- Teach the stewardship link between pasture records and the player's rotation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grass-fed status and eligibility | no | partial | partial | `get_certifications` text in the inbox; no grass-fed card or eligibility state |
| Grazing log with paddock/days/evidence | no | partial | no | `manage_pasture` action and `log_certification_record` exist, but no grazing-log table or paddock projection |
| Pasture summary / map link | no | no | no | `FarmBoard` treats fields as generic tiles; no paddock grazing shading or legend |
| Apply with activation disclosure | partial | partial | partial | Generic `apply_certification` form; no "premium may not activate this season" copy |
| Sale preview with premium line | partial | partial | no | `sell-livestock` form has no grass-fed premium line or outlet rule |
| Audit and suspension | partial | partial | no | Inbox/deadline text only; no persistent state |

## Gaps

- Pasture state is not projected: `TurnContext.fields` has crop/stage/acres, but no paddock, grazing days, stocking or rotation notes.
- There is no grazing-log table or season summary to make the audit evidence visible.
- The map has no grazing-history layer or text alternative.
- No sale preview separates base price from a grass-fed premium line.
- The application form cannot disclose activation timing.

## Proposed UX

Add a **Grass-fed claim** card to herd and pasture views: badge, eligibility, 10% premium, fee, "Grazing records 3 of 6", audit risk, activation note and next action. It opens a **Grazing log** table (paddock, herd, start/end date, days, evidence, complete/missing chip) with a season summary of grazing days. A **Pasture map link** selects a paddock and filters the log; the map uses grazing-history shading with a legend and a text-list equivalent. "Add grazing record" opens a form with paddock picker, herd picker, date range and evidence, defaulting to today. The application dialog shows pasture acres, herd, fee, records required, audit chance and the honest activation date. At sale, the preview shows base price, a separate grass-fed premium line when eligible, and an outlet-rule note when not.

## Data and server needs

- `TurnContext` additions: `pastures[]` (`paddockId`, `acres`, `herdId`, `grazingDays`, `lastGrazedDay`, `rotationNote`), `grazingRecords[]`, and `certifications[]` rows with grass-fed status, premium, records and activation.
- The engine already holds pasture and grazing state; project it in `observation.ts` rather than inventing a client model.
- Buyer eligibility per outlet for the sale preview.
- Optional `GET /api/sessions/:id/pastures` in `manager.ts`.
- Redaction: seeds only; grazing records are public.

## Accessibility

- Paddock selection is a searchable list as well as a map; the map has a text alternative.
- Record rows are real tables with headers and tabular dates.
- Premium, fee and acres carry units.
- Audit and deadlines are announced in the event rail.
- Reduced motion disables map transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that grass-fed is about pasture and grazing evidence, not just a label.
- [ ] Grazing records can be logged with evidence and are visible in a season summary.
- [ ] The premium appears only on eligible outlets with complete records.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The sale preview separates base price from the premium line.
- [ ] Duplicate applications never charge twice.

## Core dependencies (out of scope)

- Transition-year accounting, grazing eligibility and premium settlement are core-owned; the UI displays them honestly.
- Pasture and grazing state come from the engine's land and livestock systems; the UI reads the existing pasture view rather than inventing one.
