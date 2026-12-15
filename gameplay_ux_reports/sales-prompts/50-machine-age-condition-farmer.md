# Machine age and condition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/50-machine-age-condition-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk already publishes a machine's condition gauge, engine hours, resale value, book value and repair quote, and `repair_machine` returns the NAV-consistent value gain and net NAV, but nothing compares a repair's cost against its resale gain, depreciation and age are never explained as lines, condition has no word, net worth has no per-machine drill-down, and the receipt truncates exactly the value-gain lines.

## What the prompt asks for

- Machine value made explainable: hours, age estimate, condition, full-condition value, current value and depreciation as separate readable lines.
- Condition shown as a bar plus a word plus a percentage.
- A repair comparison: option, cost, condition before/after, resale before/after, net gain or loss and a recommendation.
- A repair review that shows cost, condition gain, book and resale gain and cash after before the spend, with a breakdown-risk warning at low condition.
- An in-dialog receipt after repair with condition before and after, cash spent and book/resale deltas, plus "Repair another".
- Net worth with a machinery bucket that expands to per-machine values, the repaired machine highlighted.
- Selling at the condition-scaled quote with gain or loss posted.
- Blocked repairs explained (bound work order, unaffordable), leaving the machine unchanged.
- Unappraised machines labelled, never shown as 0%.
- Keyboard completion, 360 px stacking, tabular currency, reduced motion on the wrench animation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card with condition, hours and value | partial | partial | partial | Dossier reads condition, hours, service, lease, resale and book (`machine-dossier.ts:5-20`, `equipment-desk.tsx:673-720`); the AI side is only a grouped decision trace (`decision-trace.ts:44-50`) |
| Condition as bar + word + percentage | partial | partial | no | `MetricGauge` shows a bar and percentage with a tone (`equipment-desk.tsx:1242-1248`); the tone threshold is colour-only (`:118-120`); no word such as "good" |
| Full-condition value, current value, depreciation | partial | partial | no | Resale and book are listed (`:709-720`); full-condition value is returned by tools (`machinery.ts:1603`, `machinery-repair.ts:477`) but never shown; no age or depreciation line |
| Repair compare with resale gain and recommendation | no | partial | no | The dossier lists parts, labour, total and downtime only (`equipment-desk.tsx:721-737`); Shop compare ranks vendor quotes, not repair tiers (`:1717-1785`, `machine-dossier.ts:927`) |
| Repair preview before spending | partial | partial | no | Engine computes `repairValueGainCents` and `repairNetNavCents` (`machinery.ts:1128-1148`) and returns them after the repair (`machinery-repair.ts:477-484`); the form summary has no repair case (`action-summary.ts:476-488`) |
| Receipt keeps condition before/after and deltas | partial | partial | partial | Receipt stage exists but keeps four cents lines (`action-dialog.tsx:905-910`), dropping `valueGainCents` and `netNavCents` |
| Net worth machinery line expands per machine | partial | partial | partial | NAV breakdown is a generic bucket table with an identity check (`finance-desk.tsx:1297-1327`, `finance-plan.ts:441-460`); no per-machine disclosure |
| Sell at condition-scaled quote with gain/loss | partial | partial | partial | `sell_machine` returns quote, book, gain and loss (`machinery.ts:1596-1612`); the machines asset slice has quote and book (`observe-views.ts:1876-1885`) but renders as a generic readout (`market-desk.tsx:1059-1063`) |
| Blocked repair explained | partial | partial | no | Tool refusals carry codes and enabling tools; the care wizard warns on critical condition and out-of-service (`machine-plan.ts:79-84`) |
| Unappraised machine labelled, not zero | partial | partial | no | The dossier says "No condition, hours, service, lease, fuel or value details reported" (`equipment-desk.tsx:1289-1293`); there is no Appraise verb and rows without a condition simply omit the gauge (`:271`) |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **No age or depreciation line.** `machineAgeYearsAt` and the 4%/year age factor exist engine-side (`machinery.ts:630-650`, `:1608`) but no projection carries them, so a value drop reads as a mystery.
- **No condition word.** Only `%` and a tone colour (`equipment-desk.tsx:118-120`, `:1202-1208`); the accessible name standard wants "good, 72%".
- **No repair comparison.** The engine knows the value gain (`machinery.ts:1128-1140`) and the net NAV after the cash charge (`:1142-1148`), but the desk shows neither before the spend.
- **Receipt truncation.** `moneyLines` keeps the first four cents keys (`action-dialog.tsx:905-910`), and `valueGainCents`/`netNavCents` arrive after `costCents`/`chargedQuoteCents` (`machinery-repair.ts:459-484`), so the learning line is the one dropped.
- **Net worth is not drillable.** The machinery bucket is one line in a generic ledger table; there is no per-machine current value with the condition it was scaled from (`finance-desk.tsx:1297-1327`).
- **Book and resale are unpaired with full-condition value.** The dossier prints resale and book but not the full-condition basis, so a student cannot see that condition is what scales one to the other.
- **No "not worth it" signal.** Nothing marks a repair whose cost exceeds its value gain, even though the engine can compute it.
- **Hours are a single number.** The service section shows engine hours and next service (`equipment-desk.tsx:1423-1467`) but no hours-this-year versus lifetime split.
- **The care wizard leads with ids.** Machine rows show the id in mono before the name and only a condition percentage (`machine-plan.ts:13-34`, `machine-care-wizard.tsx:107-126`).

## Proposed UX

- **Machine valuation card** at the top of the dossier: machine name and year, engine hours, a condition bar with the word and percentage ("good · 72%"), a status chip (idle, in use, in repair), and three money facts in one row - full-condition value, current value and "if sold today" - with the signed difference between the last two.
- **Depreciation line** under the values: "Age and hours reduce value by about 9% a year - this 2016 baler is 7 years old." A single signed sentence, not a chart.
- **Repair compare table** replacing the flat repair entries: one row per tier the catalog offers (yard, dealer, express) with cost, downtime days, condition before -> after, resale before -> after, net gain or loss, and a recommendation chip ("worth it", "not worth it") driven by the engine's net NAV.
- **Repair review step** in the dialog: cost, condition gain, book value gain, resale gain and cash after on one panel; when condition is under 25% the breakdown-risk warning sits above the button in words.
- **Repair receipt**: condition 41% -> 78%, cash spent, value gain and net NAV, with "Repair another" and "View machine".
- **Net-worth machinery disclosure** in Finance: the machinery bucket expands to one row per machine - name, condition, current value - with the just-repaired machine highlighted and the row reconciling to the bucket.
- **Sell path**: the "if sold today" quote on the valuation card is the same figure the sell action previews, with book value beside it and the gain or loss signed.
- **Primary flow:** shed -> machine -> valuation card -> repair compare -> review -> receipt -> net worth check.
- Keep the card to one layer: the compare table is a disclosure inside the dossier, not a second wizard.

## Data and server needs

- Extend the machine dossier projection with `ageYears`, `fullConditionValueCents`, `currentValueCents`, `depreciationPctPerYear` and the resale haircut, all from engine helpers (`machinery.ts:550-650`).
- Publish a read-only repair quote list per machine: tier, `costCents`, `days`, `conditionGainApplied`, `valueGainCents`, `netNavCents` - the same helpers `repair_machine` already uses (`machinery.ts:1128-1148`).
- Raise the receipt's four-line cap or order money lines by the action's own priority (`action-dialog.tsx:905-910`).
- Add a per-machine breakdown to the NAV slice or a `navMachines` array in `desks.finance` so the disclosure reconciles to the bucket.
- `sell_machine` already returns `conditionAppliedCents`, `fullConditionValueCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1596-1612`); surface them in the sell summary.
- Keep `machinePlan` warnings but feed them the engine's value-gain verdict instead of the 80% heuristic (`machine-plan.ts:91-98`).

## Accessibility

- Keyboard: machine list -> valuation card -> repair compare rows -> repair dialog fields -> review -> receipt -> net-worth disclosure; Escape closes the dialog and returns focus to the repair row that opened it.
- The condition bar's accessible name is the word plus percentage; gain or loss is announced with sign and word, never colour alone.
- The repair comparison is a real table with a text recommendation, and the depreciation line is a sentence with a signed number.
- Values use `tabular-nums` with `$` and `%` units; the hours carry "h".
- Reduced motion removes the wrench animation and the value roll; the final values appear together.
- At 360 px the stat row and the compare table stack into labelled rows with no horizontal overflow; the condition bar keeps its percentage text and action targets stay 44 px.

## Player mental model and learnability

- **Prerequisites:** the student can read a machine card (hours, condition %) and knows net worth sums cash, machinery, land and livestock.
- **Likely misconception:** a repair adds its cost back in value. Condition raises book value but not always resale, so the table must show resale gain separately from net gain.
- **First success:** open the starter tractor, repair it once, and watch condition move from 41% to 78% on both the machine card and the machinery line of net worth.
- **Teaching order:** condition and hours -> full-condition versus current value -> one repair comparison -> the repair -> net worth.
- **Safe practice:** the starter tractor's first repair is cheap and guided, with the recommendation chip explaining the choice.

## Usability risks

- **Repairing at a net loss** - prevention: the compare table shows the signed net gain and a "not worth it" chip; recovery: the review step names the cheaper tier or the replace path before cash is spent.
- **Expecting net worth to jump by the repair cost** - prevention: the review shows book value rising while resale may not; recovery: the net-worth disclosure reconciles the machinery bucket to the repaired value.
- **Working a machine below 25% condition** - prevention: the shed card and review warn "may break down mid-job"; recovery: a breakdown keeps the machine and job visible with a repair path.
- **A blocked repair with no visible reason** - prevention: the button is disabled with "bound to a work order" and the order id; recovery: Finish the job or Wait from the same card.
- **Trust risk - missing condition read as zero** - prevention: "not appraised yet" instead of a 0% bar, with an Appraise action; recovery: appraisal fills the value lines before any repair is offered.

## Emotional experience and pacing

- **Before:** curiosity mixed with scepticism about whether an old tractor is worth a winter.
- **During:** focused comparison as the repair table updates cost against value.
- **After:** pride when the balance sheet climbs; honest disappointment when the repair is not worth it, with the cost still visible.
- **Peak and ending:** the condition bar jumping after the repair is the peak; the net-worth card showing the new machinery line is the ending. Remove any feeling that depreciation is a mystery drop.

## Juice and feedback moments

- **Repair confirm** (level 2): the condition bar fills and the value digits roll up to the settled figures; reduced motion: instant bar and final value; sound: wrench clank, opt-in.
- **Repair compare hover** (level 1): the before/after resale numbers preview on the row; reduced motion: same; sound: none.
- **Depreciation line** (level 1): the annual drop animates once with a signed number and a sentence; reduced motion: static signed number; sound: none.
- **Net-worth breakdown** (level 2): the machinery bucket expands to per-machine values with the repaired machine highlighted; reduced motion: list opens without the highlight pulse; sound: none.

## Open questions

- Does a student learn more from one guided repair or from comparing three repair tiers at once?
- Should breakdowns from low condition be deterministic or chancy, and how does the UI keep either fair?
- Is "condition %" intuitive, or does it need an anchor such as "tires and engine still good"?

## Acceptance criteria

- [ ] A student can see why a machine is worth what it is worth from hours, age and condition lines.
- [ ] Repair options show cost versus value gain before the player spends.
- [ ] A repair changes condition and value in the machine card and in net worth.
- [ ] Depreciation is an explained line, not a mystery drop.
- [ ] Selling uses the condition-scaled quote and posts the gain or loss.
- [ ] A repair that is not worth it is marked as such.
- [ ] A blocked repair leaves the machine unchanged and explains why.
- [ ] No machine id, tool name or JSON appears as the player-facing label; the machine is picked from a named list.
- [ ] Every money and percentage figure is unit-labelled, and an unappraised machine says so instead of 0%.
- [ ] The repair dialog shows cost, condition gain, book and resale gain and cash after before confirm.
- [ ] The receipt keeps the result with "Repair another", and the net-worth line reconciles to it.
- [ ] The repair flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Depreciation rates, condition scaling and full-condition value formulas are engine values (`machinery.ts:536-650`); the UI displays them.
- Hours accrual depends on work-order recording in the machinery system.
- The machinery NAV bucket and per-machine aggregation come from the scoring/finance engines.
- Breakdown reliability modelling beyond the existing hazard is engine work (`machinery.ts:351-394`).
