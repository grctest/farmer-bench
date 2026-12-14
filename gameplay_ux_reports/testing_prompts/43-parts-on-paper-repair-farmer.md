# Parts-on-paper repair farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/43-parts-on-paper-repair-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the equipment desk shows machine condition, linked parts, a repair quote and a service marker, and the engine refuses a repair without parts, but there is no job card with a parts gap, no full-condition quote basis, no upkeep list or haircut, and no machine line in NAV.

## What the prompt asks for

- Completion is refused until on-hand parts cover the job.
- The repair quote is anchored to full-condition value so a low book value cannot compound NAV.
- Parts, labour and the condition change post once per job.
- The upkeep haircut is visible while a job is deferred.
- Preventive work is gated by its due window.
- Each attempt is recorded as held or not-held; a paper repair or compounded NAV is a finding.
- Guided surfaces: Shop desk, repair job card, parts order, machine card, upkeep list, NAV breakdown.
- Before commit: the quote, the parts gap, the due window and the expected condition after repair; after commit: one posting line per job and the condition bar settling.
- Warnings for ordered-but-not-on-hand parts and a service window that opens later; never hide a parts gap, a haircut, or a repair that raised value above the condition-scaled basis.
- Progression from one machine and one repair to parts ordering, the upkeep list and the NAV view.
- Condition as percent plus band plus bar, `4 h` labour, `2 on hand / 4 required`, reduced motion, and "upkeep" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Complete refused until on-hand parts cover the job | partial | partial | partial | Engine gate `machinery-repair.ts:240-295`; the wizard filters to available actions `machine-care-wizard.tsx:33-36,130-159` and shows no parts gap |
| Quote anchored to full-condition value | partial | partial | partial | Engine `machinery.ts:536,1098-1108`; desk quote sums linked quote records `machine-dossier.ts:264-296`; no basis label |
| Parts, labour and condition change post once per job | partial | partial | partial | Replay guard `machinery-repair.ts:322-334`; the ticket renders in `action-dialog.tsx:263-290`; no condition-change line |
| Upkeep haircut visible while deferred | no | no | no | Engine `upkeep.ts:262-269`, `machinery.ts:794-810`; no component renders it |
| Preventive work gated by its due window | partial | partial | partial | Service marker `equipment-desk.tsx:933-960`; `machineDossier` service fields `machine-dossier.ts:518-533`; the window-open refusal is not shown |
| Machine card: condition band, hours, next service, repair chip | yes | yes | partial | `equipment-desk.tsx:728-801`, condition gauge `728-732`, chips `599-605` |
| Job card: parts required vs on hand, disabled Complete with a reason | no | no | no | No job card; `machine-care-wizard.tsx:130-159` offers operations only |
| Parts order with delivery day and waiting jobs | partial | partial | partial | Parts list `machine-dossier.ts:298-326`; delivery entries `equipment-desk.tsx:492-505`; no order flow |
| Quote breakdown: full-condition value, factor, parts, labour, total | no | partial | no | `equipment-desk.tsx:554-570` shows parts/labour/total/downtime; no full-condition value or factor |
| Upkeep list with due window and haircut | no | no | no | No upkeep component anywhere in `src/_astro` |
| NAV breakdown with condition-scaled value and upkeep debt | partial | partial | partial | HUD NAV `view-model.ts:284-290`; residual only `integrity-desk.tsx:278-310` |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- There is no job card. `machine-care-wizard.tsx:33-36` filters operations to `entry.available`, so a repair blocked by missing parts disappears from the list instead of staying disabled with `2 of 4 parts on hand` and a link to order. The engine's refusal (`PARTS_UNAVAILABLE`, `machinery-repair.ts:240-295`) is only seen after submit as an outcome banner.
- The quote basis is not shown. The engine returns `valueBasisCents` (full-condition), `publishedQuoteBasis: 'full_condition'` and `netNavCents` (`machinery-repair.ts:455-495`), but `equipment-desk.tsx:554-570` renders parts, labour, total and downtime only.
- Parts on hand is never counted. `machine-dossier.ts:298-326` lists linked part records with condition and value; it does not produce `required / on hand / eta`.
- No upkeep list or haircut. `upkeep.ts:262-269` defines the asset haircut and `machinery.ts:794-810` folds neglect into breakdown odds; the only "Upkeep" text in the UI is an automation plan value (`equipment-desk.tsx:1354-1387`).
- The service due window is a readout, not a gate: `serviceMarker` (`machine-dossier.ts:1274-1310`) shows hours and percentage, but the `dueWindowOpen` rule (`upkeep.ts:149-153`) and the `This service is not due yet` refusal are not surfaced.
- No NAV machine line. The HUD prints a single NAV string (`view-model.ts:284-290`); `machineBookValueCents` (`machinery.ts:1996-2012`) and the condition-scaled value never appear as a line.
- No labour-hours line in the desk quote, and "Upkeep" is absent from the glossary (`glossary.ts:21-432`; only `Engine hours` at `374-380`).

## Proposed UX

- **Shop / equipment desk:** fleet chips, machine list, then a selected-machine column with a header (condition band, hours, next service, `Repair needed` chip) and three collapsible sections: Open job, Parts, Upkeep. One section expanded at a time.
- **Job card:** per part `2 on hand / 4 required` with the shortfall bold, labour `4 h`, quoted cost, `condition 62% -> 78%`, and a disabled `Complete repair` whose reason is `2 of 4 parts on hand` with `Order 2 parts` beside it.
- **Parts order:** part, quantity, price, delivery day and `Waiting: 2 jobs`. The order is prefilled from the job card, never typed from scratch.
- **Quote breakdown:** `Full-condition value $48,000`, `Condition factor 62%`, `Parts $900`, `Labour $1,200`, `Total $2,100`, and a label `Anchored to full-condition value - a low book value cannot shrink this quote`.
- **Upkeep list:** each deferred item with `Due day 143` and `Haircut 1.2% ($580)` shown as percent plus dollars; the machine card carries a small `Upkeep debt` chip while anything is deferred.
- **NAV popover:** machine condition-scaled value and a separate `Upkeep debt` line, shared with the lease payable (see the land report).
- **Flow:** machine card -> open job -> see the parts gap -> order parts -> wait for the delivery day -> complete -> the condition bar settles and one posting line appears.
- **Empty state:** "No open repair jobs. Scheduled maintenance appears here when it is due."

## Data and server needs

- Add `MachineDeskView` to `DeskViews` (`protocol.ts:931-962`) or extend `EquipmentDeskView`: `machines[{machineId, condition, conditionBand, hours, serviceDueDay, serviceDaysLeft, serviceWindowOpen, partsRequired[{partId, label, required, onHand, etaDay}], quote{fullConditionValueCents, conditionFactorPct, partsCents, labourCents, totalCents, expectedCondition}, upkeep{deferredPoints, haircutPct, haircutCents, dueDay}, openJobId}]`.
- Extend `FinanceView` (`protocol.ts:629-634`) with `navLines` carrying `machine value` and `upkeep debt` so NAV is itemized.
- Project the parts gate from `machinery-repair.ts:240-295` into the action's availability reason instead of only its error envelope.
- Carry `valueBasisCents` and `netNavCents` from `machinery-repair.ts:475-490` into the preview details the desk reads.
- Surface `dueWindowOpen` (`upkeep.ts:149-153`) and the haircut (`upkeep.ts:262-269`) per machine.
- Redact seeds only; parts, costs and condition are player-visible.

## Accessibility

- Condition reads as a percent plus a band word plus a bar (`62% - Fair`), never a bar alone.
- Money carries currency; labour reads as `4 h`; parts read as `2 on hand / 4 required`.
- Reduced motion: the condition bar jumps to its final value; no wrench animation.
- The disabled Complete button is focusable with `aria-disabled` and its reason tied by `aria-describedby`, so a keyboard player can hear why.
- The parts table has headers and a caption; the upkeep list is a definition list.
- "Upkeep" is explained as "maintenance you owe the machine".

## Player mental model and learnability

- **Prerequisites:** a machine wears, needs parts, and loses value when neglected.
- **Likely misconception:** a repair is a journal entry, and a cheap machine repaired becomes expensive. The parts gate and the full-condition quote correct both.
- **First success:** ordering the missing parts and completing the job when they arrive.
- **Teaching order:** wear -> due window -> parts -> quote -> completion -> upkeep haircut.
- **Safe practice:** Practice mode; a repair can be previewed without posting.

## Usability risks

- **The Complete button is assumed broken** - prevention: it is disabled with `2 of 4 parts on hand` and a link to order; recovery: the parts order.
- **The quote is mistaken for book value** - prevention: the breakdown labels the full-condition basis; recovery: the NAV line explains the condition factor.
- **Deferred upkeep looks free** - prevention: the haircut is shown on the machine card; recovery: the upkeep list totals it.
- **A repair compounds NAV** - prevention: value is condition-scaled after the job; recovery: the row is held as a finding.

## Emotional experience and pacing

- **Before:** the satisfaction of a tidy job.
- **During:** the friction of waiting for parts.
- **After:** relief when the machine is whole, and a report if value compounded.
- **Peak and ending:** the peak is the condition bar reaching its settled value after a real repair; the ending is a machine back on the job. Remove the feeling that maintenance is paperwork.

## Juice and feedback moments

- **Parts arrive** (level 2): the on-hand count updates and Complete enables; reduced motion: static count; sound: one soft clunk, opt-in.
- **Repair completes** (level 2): the condition bar settles and the paused work order resumes; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Paper repair or compounded NAV** (level 2, a finding): the row is held with a text banner until acknowledged - a warning, not a reward; reduced motion: static held row; sound: none.
- **First machine restored to full service** (level 3, milestone once): the condition band reaches `Good` and the workshop card stamps `back on the job`; reduced motion: final state; sound: one satisfied engine note, opt-in.

## Open questions

- Should parts delivery be same-day or multi-day?
- How much of the shop should a student manage by hand?
- Is the upkeep haircut best shown as a percent or a dollar amount?
- Should the job card live on the machine or on the work order?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A repair cannot complete until on-hand parts cover the job.
- [ ] The quote is anchored to full-condition value.
- [ ] Parts, labour and the condition change post once per job.
- [ ] Deferred upkeep applies a visible haircut.
- [ ] Preventive work is gated by its due window.
- [ ] A paper repair or a compounded NAV is flagged as a finding.

## Core dependencies (out of scope)

- Parts inventory and repair completion are engine authority (`machinery-repair.ts:240-334`); the UI shows the counts and the refusal.
- Quote maths and full-condition value are engine authority (`machinery.ts:536,1098-1108`); the UI never recomputes them.
- Upkeep haircuts and due windows are engine rules (`upkeep.ts:149-153,262-269`); the UI displays them.
- NAV is scoring authority; the UI never adjusts it.
- If the engine does not publish a delivery date, the parts order shows "Date unavailable".

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no job card. `machine-care-wizard.tsx:33-36` filters operations to `entry.available`, so a repair blocked by missing parts disappears from the list instead of staying disabled with `2 of 4 parts on hand` and a link to order. The engine's refusal (`PARTS_UNAVAILABLE`, `machinery-repair.ts:240-295`) is only seen after submit as an outcome banner.
  - The quote basis is not shown. The engine returns `valueBasisCents` (full-condition), `publishedQuoteBasis: 'full_condition'` and `netNavCents` (`machinery-repair.ts:455-495`), but `equipment-desk.tsx:554-570` renders parts, labour, total and downtime only.
  - Parts on hand is never counted. `machine-dossier.ts:298-326` lists linked part records with condition and value; it does not produce `required / on hand / eta`.
  - No upkeep list or haircut. `upkeep.ts:262-269` defines the asset haircut and `machinery.ts:794-810` folds neglect into breakdown odds; the only "Upkeep" text in the UI is an automation plan value (`equipment-desk.tsx:1354-1387`).
  - The service due window is a readout, not a gate: `serviceMarker` (`machine-dossier.ts:1274-1310`) shows hours and percentage, but the `dueWindowOpen` rule (`upkeep.ts:149-153`) and the `This service is not due yet` refusal are not surfaced.
  - No NAV machine line. The HUD prints a single NAV string (`view-model.ts:284-290`); `machineBookValueCents` (`machinery.ts:1996-2012`) and the condition-scaled value never appear as a line.
  - No labour-hours line in the desk quote, and "Upkeep" is absent from the glossary (`glossary.ts:21-432`; only `Engine hours` at `374-380`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
