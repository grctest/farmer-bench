# Machine age and condition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/50-machine-age-condition-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk publishes a machine's condition gauge, engine hours, resale value, book value and linked repair quote, and `repair_machine` returns the value gain and net NAV on a Review dry-run as well as on the receipt; but nothing compares a repair's cost against its resale gain, age and depreciation are never shown as lines, condition has no word, net worth has no per-machine drill-down, and the repair receipt's "Cost" line is the cash labour only, not the full parts-plus-labour repair.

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
| Machine card with condition, hours and value | partial | partial | partial | `machineDossier` reads condition, hours, service, lease, fuel, out-of-service, resale and book (`machine-dossier.ts:9-22`, `:223-272`); the Equipment desk renders gauges and fact rows (`equipment-desk.tsx:1389-1395`, `:1429-1483`, `:713-760`); the AI side is only a grouped decision trace (`decision-trace.ts:5-20`, `:94-103`) |
| Condition as bar + word + percentage | partial | partial | no | `MetricGauge` prints the number and a progress bar with a tone (`game-ui.tsx:138-207`); the tone is a colour threshold (`equipment-desk.tsx:119-121`); no word such as "good" |
| Full-condition value, current value, depreciation | partial | partial | no | Resale and book are listed (`equipment-desk.tsx:749-759`); full-condition value is returned by repair and sale (`machinery-repair.ts:477`, `machinery.ts:1593`) but never shown; age exists in the engine (`machinery.ts:1844-1890`) and is returned by sale (`machinery.ts:1598`) but has no line |
| Repair compare with resale gain and recommendation | no | partial | no | The repair form is machine/vendor/conditionGain/express (`action-fields.ts:857-875`); the dossier's quote sums linked quote records (`machine-dossier.ts:279-310`, `equipment-desk.tsx:761-777`); no tier comparison, resale delta or recommendation |
| Repair preview before spending | partial | partial | no | Review dry-run returns the handler data including `costCents`, `valueGainCents` and `netNavCents` (`dry-run.ts:27-57`, `machinery-repair.ts:464-495`), but the form shows no live quote and `action-summary.ts` has no repair case (`action-summary.ts:445-485`) |
| Receipt keeps condition before/after and deltas | partial | partial | partial | The receipt keeps every settlement-shaped line (`settlement-preview.ts:37-50`, `action-dialog.tsx:984-1008`), so `valueGainCents`, `netNavCents` and `partsCostCents` survive (`machinery-repair.ts:477-493`); condition before/after are not returned as named lines |
| Net worth machinery line expands per machine | partial | partial | partial | NAV is a generic bucket table with a residual check (`finance-plan.ts:359-476`, `finance-desk.tsx:887-917`); no per-machine disclosure |
| Sell at condition-scaled quote with gain/loss | partial | partial | partial | `sell_machine` returns gross, commission, transport, proceeds, book, full-condition value, condition-applied value, age, gain and loss (`machinery.ts:1583-1602`); the `assetSales.machines` slice publishes only quote and book (`observe-views.ts:1889-1899`) in a generic readout (`market-desk.tsx:1349-1353`) |
| Blocked repair explained | partial | partial | no | Refusals carry codes and enabling tools for unknown, full-condition, pending, insufficient-cash (`machinery-repair.ts:98-137`, `:328-350`); the form does not pre-check bound, full condition or cash; the care wizard warns only under its own thresholds (`machine-plan.ts:79-99`) |
| Unappraised machine labelled, not zero | partial | partial | no | The dossier prints its empty sentence (`equipment-desk.tsx:1476-1483`) and omits a missing gauge (`:1429`); the care wizard prints "condition ?" (`machine-care-wizard.tsx:109-126`); there is no appraise verb, and fields without condition simply drop out (`machine-dossier.ts:234`, `:258-271`) |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **No age or depreciation line.** `machineAgeYearsAt` and the 4%/year age factor exist engine-side (`machinery.ts:1844-1890`, `:1987-1991`) but no projection carries them, so a value drop reads as a mystery.
- **No condition word.** Only `%` and a tone colour (`equipment-desk.tsx:119-121`, `:1389-1395`); the accessible name standard wants "good, 72%".
- **No repair comparison.** The engine prices vendor, express and conditionGain in one quote (`machinery-repair.ts:309-341`) but the desk shows no option rows, no resale delta and no "worth it" verdict.
- **The repair form is a blind cost input.** `conditionGain` is a free 1-100 number defaulting to 20 (`action-fields.ts:857-875`) with no cost shown as it changes, even though cost scales with the gain and the parts/labour split.
- **The repair receipt's "Cost" is cash labour only.** `costCents` is set to `quote.labourCents` (`machinery-repair.ts:319-320`) and returned as both `costCents` and `chargedQuoteCents` (`:469-470`), while the ledger debits the full `quote.totalCents` (parts + labour) and credits inventory for parts (`:415-441`). The combined `repairQuote` is a nested object the receipt does not flatten (`settlement-preview.ts:143-164`), so a player can read "Cost" as the whole repair.
- **Net worth is not drillable.** The machinery bucket is one line in a generic ledger table; there is no per-machine current value with the condition it was scaled from (`finance-plan.ts:359-476`).
- **Book and resale are unpaired with full-condition value.** The dossier prints resale and book but not the full-condition basis, so a student cannot see that condition is what scales one to the other.
- **No "not worth it" signal.** Nothing marks a repair whose cost exceeds its value gain, even though the engine returns `netNavCents` (`machinery-repair.ts:479-483`).
- **Hours are a single number.** The dossier shows engine hours and next service (`equipment-desk.tsx:717-740`) but no hours-this-year versus lifetime split.
- **The care wizard leads with ids.** Its machine rows show the id in mono before the name and only a condition percentage (`machine-care-wizard.tsx:109-126`; `machine-plan.ts:43-53` puts "Machine" before "Name").
- **Accessible names carry raw ids and repeat.** Two gauges are labelled `Condition ${selected.id}` / `Condition ${selectedMachineId}` (`equipment-desk.tsx:1391`, `:1431`), and the dossier region is `Dossier for ${selectedMachineId}` (`:1426`).
- **No repair history.** Nothing keeps past repairs, their cost or their outcome beside the machine, even though the ledger memo names each job (`machinery-repair.ts:415-419`).
- **No machine-health card in the shed.** The valuation facts live inside the Equipment desk dossier; the Guided Farm has no per-machine health card as the prompt imagines (`equipment-desk.tsx:1419-1484`).

## Proposed UX

- **Machine valuation card** at the top of the dossier: machine name and year, engine hours, a condition bar with the word and percentage ("good - 72%"), a status chip (idle, in use, in repair), and three money facts in one row - full-condition value, current value and "if sold today" - with the signed difference between the last two.
- **Depreciation line** under the values: "Age and hours reduce value by about 9% a year - this 2016 baler is 7 years old." A single signed sentence, not a chart.
- **Repair compare table** replacing the flat repair entries: one row per option the catalog offers (yard, dealer, express) at the chosen condition gain, with cost, downtime days, condition before -> after, resale before -> after, net gain or loss, and a recommendation chip ("worth it", "not worth it") driven by the engine's net NAV.
- **Repair review step** in the dialog: cost (cash and parts separately, then total), condition gain, book value gain, resale gain and cash after on one panel; when condition is under 25% the breakdown-risk warning sits above the button in words.
- **Repair receipt**: condition 41% -> 78%, cash spent, parts used, value gain and net NAV, with "Repair another" and "View machine".
- **Net-worth machinery disclosure** in Finance: the machinery bucket expands to one row per machine - name, condition, current value - with the just-repaired machine highlighted and the row reconciling to the bucket.
- **Sell path**: the "if sold today" quote on the valuation card is the same figure the sell action previews, with book value beside it and the gain or loss signed.
- **Primary flow:** shed -> machine -> valuation card -> repair compare -> review -> receipt -> net worth check.
- Keep the card to one layer: the compare table is a disclosure inside the dossier, not a second wizard.

## Data and server needs

- Extend the machine dossier projection with `ageYears`, `fullConditionValueCents`, `currentValueCents`, `depreciationPctPerYear` and the resale haircut, all from engine helpers (`machinery.ts:1844-1933`).
- Publish a read-only repair quote list per machine: option, `costCents`, `partsCents`, `days`, `conditionGainApplied`, `valueGainCents`, `netNavCents` - the same helpers `repair_machine` already uses (`machinery-repair.ts:309-341`).
- Surface `sell_machine`'s existing `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1583-1602`) in the sell summary.
- Add a per-machine breakdown to the NAV slice or a `navMachines` array in `desks.finance` so the disclosure reconciles to the bucket (`finance-plan.ts:359-476`).
- Machine options should carry condition, hours and bound state, and a disabled reason (`entity-options.ts:183`).
- Keep `machinePlan` warnings but feed them the engine's value-gain verdict instead of the 80% heuristic (`machine-plan.ts:92-99`).
- Receipt: label the labour-only line honestly ("Cash paid") and flatten `repairQuote` into parts/labour/total, or drop the misleading "Cost" label (`machinery-repair.ts:469-484`).

## Accessibility

- Keyboard: machine list -> valuation card -> repair compare rows -> repair dialog fields -> review -> receipt -> net-worth disclosure; Escape closes the dialog and returns focus to the repair row that opened it.
- The condition bar's accessible name is the word plus percentage; gain or loss is announced with sign and word, never colour alone.
- The repair comparison is a real table with a text recommendation, and the depreciation line is a sentence with a signed number.
- Values use `tabular-nums` with `$` and `%` units; the hours carry "h".
- Gauges and regions are named by machine name, not `machineId`, and two gauges on one screen must not share a name.
- Reduced motion removes the wrench animation and the value roll; the final values appear together.
- At 360 px the stat row and the compare table stack into labelled rows with no horizontal overflow; the condition bar keeps its percentage text and action targets stay 44 px.

## Player mental model and learnability

- **Prerequisites:** the student can read a machine card (hours, condition %) and knows net worth sums cash, machinery, land and livestock.
- **Likely misconception:** a repair adds its cost back in value. Condition raises book value but not always resale, so the table must show resale gain separately from net gain.
- **First success:** open the starter tractor, repair it once, and watch condition move from 41% to 78% on both the machine card and the machinery line of net worth.
- **Teaching order:** condition and hours -> full-condition versus current value -> one repair comparison -> the repair -> net worth.
- **Safe practice:** the starter tractor's first repair is cheap and guided, with the recommendation chip explaining the choice.

## Usability risks

- **Repairing at a net loss** - prevention: the compare table shows the signed net gain and a "not worth it" chip; recovery: the review step names the cheaper option or the replace path before cash is spent.
- **Choosing a huge condition gain without knowing the cost** - prevention: the gain control is a bounded stepper with a live price; recovery: the Review shows the total and cash after, and Back keeps the choice.
- **Reading the repair "Cost" as the whole repair** - prevention: cash and parts are separate labelled lines with a total; recovery: the receipt reconciles parts + labour to the repairs debit.
- **Expecting net worth to jump by the repair cost** - prevention: the review shows book value rising while resale may not; recovery: the net-worth disclosure reconciles the machinery bucket to the repaired value.
- **Working a machine below 25% condition** - prevention: the shed card and review warn "may break down mid-job"; recovery: a breakdown keeps the machine and job visible with a repair path.
- **A blocked repair with no visible reason** - prevention: the machine row is disabled with "bound to a work order" and the order; recovery: Finish the job or Wait from the same card.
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

- Does a student learn more from one guided repair or from comparing three repair options at once?
- Should breakdowns from low condition be deterministic or chancy, and how does the UI keep either fair?
- Is "condition %" intuitive, or does it need an anchor such as "tires and engine still good"?
- Should the repair receipt lead with cash paid or with the full parts-plus-labour cost?

## Acceptance criteria

- [ ] A student can see why a machine is worth what it is worth from hours, age and condition lines.
- [ ] Repair options show cost (cash and parts) versus value gain before the player spends.
- [ ] A repair changes condition and value in the machine card and in net worth.
- [ ] Depreciation is an explained line, not a mystery drop.
- [ ] Selling uses the condition-scaled quote and posts the gain or loss, and the preview shows both.
- [ ] A repair that is not worth it is marked as such.
- [ ] A blocked repair leaves the machine unchanged and explains why before submission.
- [ ] No machine id, tool name or JSON appears as the player-facing label; the machine is picked from a named list.
- [ ] Every money and percentage figure is unit-labelled, and an unappraised machine says so instead of 0%.
- [ ] The repair dialog shows cost, condition gain, book and resale gain and cash after before confirm.
- [ ] The receipt keeps the result with "Repair another", and the net-worth line reconciles to it.
- [ ] The condition gauge carries a word as well as a percentage, and no two gauges share an accessible name.
- [ ] The repair flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Depreciation rates, condition scaling and full-condition value formulas are engine values (`machinery.ts:1844-1933`); the UI displays them.
- Hours accrual depends on work-order recording in the machinery system.
- The machinery NAV bucket and per-machine aggregation come from the scoring/finance engines.
- Breakdown reliability modelling beyond the existing hazard is engine work.
- There is no appraise verb in the core today; a missing condition can only be labelled.
