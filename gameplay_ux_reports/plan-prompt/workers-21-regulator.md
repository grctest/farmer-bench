# Regulator counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-21-regulator.md` against the current FarmBench dashboard.

## Verdict

Partially supported - filings, inspections and standing exist as Manual compliance tools and observation data, but there is no Regulator card, Compliance center, inspection checklist, violation card or standing panel.

## What the prompt asks for

- Make compliance a clear calendar and checklist, not a scare.
- Show standing and what it changes: prices, terms, insurance riders.
- Make violations specific: what happened, the severity, the fine and the fix.
- Teach that a breach has a lasting effect and a repair path.
- Keep the regulator a counterparty with no personal or home-life dimension.
- Provide the Regulator card, Compliance center, inspection notices, violation alerts and standing panel.
- Support view standing (score, band, trusted threshold, history), file a report, prepare for inspection, respond to a violation, review the insurance rider and check deadlines.
- Provide a Compliance center with Filings, Inspections and Violations tabs, each row with status, due date and action.
- Provide a Violation card (kind, severity, date, fine, exact fix) and an Inspection checklist (categories with pass/gap/N-A and a readiness percentage).
- Provide a Standing panel (score history with causes and the effect on prices and the pollution rider premium).
- Preview filing cost, standing effect, fine avoided and any price/term effect.
- Warn when a filing is late and when a severe violation will hit standing harder.
- After commitment: standing delta with reason, calendar clears, rider premium updates.
- A violation is never just a toast; it stays on the card until resolved.
- Recover from late filing (penalty, File now), violation (Pay, Fix, Dispute), inspection failure (gaps, re-inspection date), standing collapse and double counting (listed once, resolved once).
- In AI mode, show each compliance decision, the filing and the standing delta.
- Standing number + band + threshold, severity words, calendar list view, consistent money, reduced motion, summarized long text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regulator card with standing and threshold | no | no | no | `regulatorStandingView` is computed server-side in `observe-views.ts` but not projected to `protocol.ts` |
| File a report | no | partial | no | `file_labour_compliance` is a Manual tool; no Guided action |
| Prepare for inspection | no | partial | no | `schedule_safety_inspection`, `complete_safety_inspection`, `inspect_infrastructure_asset` are Manual tools |
| Respond to a violation | no | partial | no | Violation records exist; no response UI |
| Compliance center with tabs | no | no | no | No component |
| Violation card with severity and fix | no | no | no | Records list ids with a detail string; alerts are one-line text |
| Inspection checklist and readiness | no | no | no | No checklist component |
| Standing panel and price/rider effects | no | no | no | Standing is in the observation; insurance rider is a record |
| Deadlines calendar | no | partial | no | `journal-panel.tsx` shows deadlines as text; `DeadlineList` in Manual |
| Preview of cost/standing effect | partial | partial | no | `PreviewResults` shows code/sections/primitive details |
| AI compliance view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no compliance verbs; filings and inspections are specialist tools.
- `src/_astro/src/components/game/journal-panel.tsx` shows alerts as plain strings; a violation has no severity styling, fix or persistent card.
- `src/_elysia/app/src/sessions/observation.ts` keeps `regulatorStanding` inside the observation; `protocol.ts` has no regulator projection.
- `src/_astro/src/components/game/records-dialog.tsx` lists compliance records as ids.
- `src/_astro/src/game/view-model.ts` has no compliance or standing model.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show the standing delta or fine avoided.

## Proposed UX

- **Regulator card (Guided, People/Neighbours):** name, standing "71 - Trusted" with a trusted-threshold progress bar, open items count and the next deadline. Actions File, Inspections, Violations, Liability.
- **Compliance center:** three tabs. Filings rows (kind, period, due date, status, File). Inspections rows (scheduled date, readiness %, gaps, Prepare). Violations rows (kind, severity, date, fine, status, Respond).
- **Violation card:** "Manure runoff - severe", date, fine "$1,200", the exact fix ("Repair the lagoon berm"), and Pay, Fix, Dispute. It stays until resolved.
- **Inspection checklist:** category rows with Pass / Gap / N/A and a readiness "68%" donut with a text summary; gaps link to their fix.
- **Standing panel:** score history with causes, and an effect list ("Prices -1.5%", "Pollution rider premium $X").
- **Deadline calendar:** rows with due date, days left and an action; a list view for keyboard users.
- **Late filing card:** "The filing is late. A penalty was posted." with File now.
- **Primary flow:** alert "Filing due in 3 days" -> compliance center -> File -> preview cost and fine avoided -> submit -> standing updates and the calendar clears.

## Data and server needs

- Add a `regulator` projection to `TurnContext`: standing score, band, trusted threshold, history with causes, price/term multipliers and pollution rider premium.
- Add `filings` (kind, period, dueDay, status, penaltyCents), `inspections` (scheduledDay, readiness, gaps, re-inspection day), `violations` (id, kind, severity, day, fineCents, fix, status) to the context or `SessionDetail`.
- Extend `PreviewResult` with filing cost, standing delta, fine avoided and rider effect.
- Emit violations and late filings as persistent, actionable alerts rather than transient toasts; add dedupe by violation id so a resolved item is not double-counted.
- Add `GET /api/sessions/:sessionId/regulator` and `GET /api/sessions/:sessionId/compliance`; reuse `/preview`.

## Accessibility

- Standing is number, band and threshold.
- Violations use severity words, not just red.
- The calendar has a list view and a keyboard path.
- Money formatting is consistent.
- Reduced motion disables the progress-ring animation.
- Long regulator text is summarized first with the full text expandable.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see standing, file a report and understand the cost without reading JSON.
- [ ] A violation names its cause, severity, fine and fix.
- [ ] Standing visibly affects prices, terms or the insurance rider.
- [ ] Late filings and inspections have visible consequences and recovery actions.
- [ ] A resolved violation is not double-counted.
- [ ] The regulator is presented as a working counterparty with no persona.

## Core dependencies (out of scope)

- Standing deltas, compliance factors, rider rates, violation marking and price effects are engine rules. The UX presents them.
- The regulator is a reputation key with no named person in the catalog.
- No home-life or social dimension is simulated for the regulator.
