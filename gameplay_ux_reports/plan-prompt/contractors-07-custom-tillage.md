# Custom tillage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-07-custom-tillage.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `hire_contractor` (`service: till`) performs a real till operation and the engine already refuses a no-till field, but the dashboard shows no residue, moisture or trafficability data, and the refusal arrives as a tool error after submission instead of a guided refusal before money is spent.

## What the prompt asks for

- Hire a tillage crew to prepare a seedbed and see real residue and soil changes.
- Teach timing: wet or frozen ground is worse than waiting, and spring capacity is contested.
- Respect the farm's plan: a no-till field must refuse a paid tillage hire rather than silently accept it.
- Compare hiring with owning equipment and reconcile the cost against a field that is genuinely plantable.
- Keep standing as crew access, not price.
- Provide a field readiness panel, a no-till-aware wizard, a till report and a comparison card.
- Block wet/frozen ground with a next step, and never post a charge for a refused job.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See residue, moisture, trafficability, no-till status | no | no | no | `farm-board.tsx` and `selected-entity.tsx` show crop/stage/acres; no soil projection |
| Hire a tillage crew | partial | partial | partial | Specialist action in `GameScreen.tsx` -> "More tools" -> `ActionDialog`; `hire_contractor` via `schema-form.tsx` |
| No-till refusal before spending | no | no | no | Engine returns `TILLAGE_SYSTEM_CONFLICT` with `enablingTool: set_tillage_system`; no inline wizard check |
| Change the field plan | yes | partial | no | `Set tillage system` is a first-class Guided chore (`action-catalog.ts`) |
| Wet/frozen ground handling | no | no | no | `FIELD_NOT_TRAFFICABLE` is only a tool result |
| Quote strip and crew capacity | no | no | no | `get_contractor_market` output only as raw text in the inbox |
| Preview rate, total, residue change, penalty | partial | partial | no | `preview-results.tsx` shows code, changed sections and details |
| Post-till seedbed report | no | no | no | Field changes are not summarised; journal is code-level |
| Hired vs owned comparison | no | no | no | No comparison surface |

## Gaps

- `Guided Farm`: no "Seedbed not ready" field card, no tillage board entry, no till work-order card and no "Seedbed ready" report. Hire is hidden behind "More tools" with a free-text service.
- `ActionDialog`: no trafficability badge, no no-till chip, no wet-ground warning and no "Change plan / Pick another field" recovery. The wizard does not stop at field selection.
- `FarmView`: no residue cover, moisture, planting window or tillage system on field tiles.
- `PlayScreen.tsx`: no field residue/trafficability panel and no comparison of hired versus owned.
- `JournalPanel`: no residue before/after or compaction note; the code map has no tillage-specific text.
- `AIScreen`: no "refused: no-till plan" decision line; the transcript lists tool names.
- `RecordsDialog`: contractor bookings are skipped, and there is no tillage history per field.

## Proposed UX

Add a **Field readiness** panel and a **Tillage crew** board.

- **Field card:** "Seedbed not ready" with residue and moisture badges, a planting countdown and chips for no-till/conventional.
- **Readiness panel:** residue gauge, moisture, trafficability badge (Good / Marginal / Too wet / Frozen), no-till chip and a planting-window bar.
- **Tillage board card:** "Custom tillage - prepares a seedbed on your field", "$25-$62.50/acre by demand", next week and capacity pill.
- **Booking wizard:** Field -> Week -> Review. If no-till, Step 1 stops with "This field is under a no-till plan" and offers `Change plan` or `Pick another field`; if too wet or frozen, it offers the next trafficable week.
- **Comparison card:** hired crew vs owned tractor + operator vs rent, with cost and timing lines.
- **Till report:** residue before/after, compaction risk, seedbed score and "Next: plant within X days".
- **Contract card:** field, week, acres, crew-days, locked cost and status, cancellable with the 25% preview.

Primary flow: notice -> readiness panel -> board -> compare -> wizard (with no-till gate) -> confirm -> till report -> plant.

## Data and server needs

- Add a `fieldReadiness` projection to `TurnContext`: residue percent, soil moisture, trafficability state, tillage system, planting window and days since last till.
- Add `contractors` quotes/capacity for `till` and `contractorBookings` from `state.scheduled`.
- Surface `TILLAGE_SYSTEM_CONFLICT`, `FIELD_NOT_TRAFFICABLE`, `nextAvailableWeek` and `enablingTool` as typed fields the wizard can branch on before submission.
- Add an owned-versus-hired cost projection (machine operating cost from existing machinery data plus crew quote).
- Protocol views `FieldReadinessView` and `TillageReportView`; persist the report rather than relying on `localStorage`.

## Accessibility

- Trafficability uses words plus a meter; residue uses a percentage and a texture legend.
- The week strip is keyboard-navigable and summarised in text.
- Confirmation announces total and penalty; the no-till refusal is announced immediately, not only coloured.
- Money is dollars per acre; acres are integers.
- Reduced motion removes soil-turning animation; before/after numbers remain.
- Status never relies on green/red alone.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can go from an unready field to a tilled, plantable field without reading a tool name.
- [ ] A no-till field refuses the hire before any cost is posted, with a path to change the plan.
- [ ] The quote strip, crew-days and total are visible before confirming.
- [ ] The till operation changes residue/seedbed state and the change is reported in the journal.
- [ ] Wet or frozen ground is blocked with a clear next step.
- [ ] Cancelling previews penalty and standing, then leaves no charge or field effect.

## Core dependencies (out of scope)

- Residue decomposition, compaction, erosion and the real effect of tillage on yield are engine-owned; the prompt asks only that the player sees an honest seedbed report.
- Conservation-plan rules beyond "no-till refuses" would need core policy design.
- Owned-machine depreciation and repair are separate systems; the comparison card must use their published numbers rather than invent them.
