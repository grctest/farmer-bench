# Machine age and condition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/50-machine-age-condition-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already separates condition, hours, age, full-condition value, condition-scaled resale, the 25% used-sale haircut and the machinery NAV bucket, and the Equipment desk shows condition, hours, resale and book per machine; but age and depreciation are never shown, repair options have no condition or resale payoff, and the NAV machinery line cannot be expanded to the machines that make it.

## What the prompt asks for

- Machine value explainable: hours, age, condition, full-condition value and depreciation as separate, readable lines.
- Repairs improving condition and therefore value, so the investment compounds into net worth.
- A used-machine baseline that stays stable over time so the player trusts the numbers.
- The repair decision as a real trade-off: cost now versus value and reliability later.
- The result reflected in the net-worth breakdown, not a hidden ledger.
- A "Machine health" card in the shed and a repair suggestion ("This tractor is at 41% condition - repair or replace?").
- A valuation tab: hours, age estimate, condition, full-condition value, current value, depreciation line and repair history.
- A repair compare table: option, cost, condition before/after, resale before/after, net gain or loss, recommendation chip.
- A net-worth card whose machinery line expands to per-machine values.
- An hours card (this year, lifetime) noting that hours proxy age.
- Warnings: "This repair costs more than it adds to resale", "below 25% condition, may break down mid-job".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition, hours per machine | yes | yes | no | Gauge and dossier rows (`equipment-desk.tsx:263-271`, `506-553`, `768-807`) |
| Full-condition value versus current value | partial | partial | no | `MachineView.fullConditionValueCents` exists (`protocol.ts:1027`); shown only as a raw field in the selected-asset list (`equipment-desk.tsx:376-378`, `735-741`) |
| Age estimate | no | no | no | `machineAgeYearsAt` is engine-only (`machinery.ts:1937-1976`); `MachineView` has no age or acquisition date (`protocol.ts:1018-1053`) |
| Depreciation explained | no | no | no | 4%/yr age factor and hours scale (`machinery.ts:1925-1930`, `2032-2085`); no line in any panel |
| Repair payoff (cost versus resale gain) | no | no | no | Repair quote lists parts, labour, total, downtime only (`equipment-desk.tsx:554-570`, `1041-1049`) |
| Repair recommendation | partial | partial | no | `machinePlan` warns when condition is high or critical (`machine-plan.ts:78-100`); no payoff-based chip |
| Repair history | no | no | no | Dossier has no history section; only `lastServiceEngineHours` (`protocol.ts:1023`) |
| Net-worth machinery line expandable | no | no | no | NAV buckets are merged label lists (`finance-desk.tsx:773-811`, `finance-plan.ts:441-477`) |
| Machine health card with suggestion | partial | partial | no | Fleet chips incl. average condition (`equipment-desk.tsx:599-605`); care wizard exists (`machine-care-wizard.tsx:27-52`) |
| Breakdown risk below a threshold | no | no | no | No breakdown model in the UI; `outOfService` is shown only after the fact (`equipment-desk.tsx:788-790`) |
| Service life estimate | yes | yes | no | `serviceMarker` gauge (`machine-dossier.ts:1274-1310`, `equipment-desk.tsx:957-974`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The value decomposition is missing: `realisticResaleValueCents` applies condition once, then hours/age appraisal and the 25% used-sale haircut (`machinery.ts:579-616`), but the desk shows only the final resale and book (`equipment-desk.tsx:542-553`), so the player cannot see why a 90%-condition machine is worth far less than its full-condition value.
- Age is engine-only: `machineAgeYearsAt` exists (`machinery.ts:1937-1976`) and `sell_machine` even returns `ageYears` (`machinery.ts:1592-1607`), but `MachineView` carries no acquisition date or age, so the valuation tab cannot show it.
- No depreciation line: the annual age factor and hours scale (`machinery.ts:1925-1930`) are constants with no UI presence anywhere in `machine-dossier.ts` or `equipment-desk.tsx`.
- Repair is priced but not evaluated: `repairQuote` aggregates parts and labour (`machine-dossier.ts:264-295`), yet nothing computes the condition gain or the resale after repair, so "costs more than it adds" can never be shown.
- The repair thresholds are inconsistent: the equipment gauge warns below 70 and fails below 40 (`equipment-desk.tsx:112-114`), while the care plan warns below 60 and calls below 30 critical (`machine-plan.ts:56-62`, `79-81`).
- Net worth is opaque: the machinery bucket comes from merged finance fields (`finance-plan.ts:441-477`) and is rendered as one `LedgerTable` row group (`finance-desk.tsx:773-781`); no machine ids or values are attached.
- No reliability story: `outOfService` and `repairTimeDays` show a breakdown after it happens (`equipment-desk.tsx:788-798`), but there is no risk indicator before working a low-condition machine.
- Hours have no trend: the dossier shows a single `Engine hours` figure (`equipment-desk.tsx:510-517`), not hours this year versus lifetime.

## Proposed UX

- **Valuation tab** on the machine sheet: a stat row with engine hours, age estimate ("6 years", labeled `estimate from acquisition date` or `from hours`), condition `%` with word band, full-condition value, current resale and book; then a small waterfall - full-condition value -> condition factor -> hours factor -> age factor -> used-sale haircut -> resale - each line signed and labeled `engine value`.
- **Depreciation line** under the waterfall: "Age reduces value about 4% per year; hours reduce it further: 3,200 h on a 4,000 h scale." with the current year's drop as a signed number.
- **Repair compare table** in the same tab: option, cost, condition before -> after, resale before -> after, net gain or loss, and a chip `Worth it` / `Not worth it` / `Insurance only`. The confirm repeats both numbers before cash is spent.
- **Machine health card** in the shed header: average condition, count below 25%, count out of service, and one suggestion ("This tractor is at 41% condition - repair or replace? Repair: $4,200 for +37% condition and +$6,100 resale").
- **Net-worth card** in Finance: the machinery line is expandable into per-machine rows (id, name, condition, book, resale, delta), with the sold or repaired machine highlighted once.
- **Hours card**: hours this year, lifetime hours, and the note "hours stand in for age when no purchase date is recorded".
- **Primary flow**: Office -> Equipment -> machine -> Valuation -> read the waterfall -> compare a repair -> repair -> see condition and resale update -> Finance -> expand machinery -> see the new value.

## Data and server needs

- Add `ageYears` (and its basis: `acquisition` or `hours`), `conditionFactor`, `hoursFactor`, `ageFactor`, `haircutPct` and `appraisalCents` to `MachineView` from `realisticResaleValueCents`/`machineAgeYearsAt` (`machinery.ts:579-616`, `1937-1976`).
- Extend the repair quote with `conditionBefore`, `conditionAfter`, `resaleBeforeCents`, `resaleAfterCents` and `netGainCents` from `dealerRepairQuoteCents` plus `withRecomputedResale` (`machinery.ts:500-520`, `620-636`).
- Project the machinery NAV bucket per machine (id, label, book, resale) instead of one merged label (`finance-plan.ts:441-477`).
- Include `serviceHoursThisYear` and `lifetimeHours` in the machine view (`protocol.ts:1018-1053`).
- Publish a breakdown-risk reading or an explicit `not modelled` field so the warning is honest rather than invented (`core_proposals` aside).
- Expose the repair history rows (day, option, cost, condition delta, resale delta) from machine state or the journal.

## Accessibility

- Condition is a bar plus a word plus a percentage; depreciation is a signed number with a sentence, never colour alone.
- The waterfall is a table with row headers and right-aligned tabular currency; the recommendation chip is a word.
- Keyboard path: Equipment -> machine -> Valuation tab -> repair option -> confirm; the tablist supports arrow keys like the Herd page (`animals-desk.tsx:608-626`).
- The net-worth expansion is a disclosure button with `aria-expanded` and the machine list as a table.
- Reduced motion removes the wrench animation and the rolling digits; final values render immediately.

## Player mental model and learnability

- **Prerequisites:** the student can read a machine card (hours, condition) and knows net worth sums cash, machinery, land and livestock.
- **Likely misconception:** a repair always adds its cost back in value; condition raises resale but hours, age and the used haircut still apply, so the repair table must show resale gain separately from net gain.
- **First success:** open the starter tractor's valuation, repair it once and watch condition move from 41% to 78% on both the machine card and the machinery line of net worth.
- **Teaching order:** condition and hours -> full-condition value versus current value -> the depreciation chain -> compare one repair -> repair it -> check net worth.
- **Safe practice:** the starter tractor's first repair is cheap and guided, with the recommendation chip explaining the choice.

## Usability risks

- **Repairing a machine whose repair costs more than the resale gain** - prevention: the compare table shows net gain or loss and a `Not worth it` chip; recovery: the dialog names the cheaper alternative or replace option before cash is spent.
- **Expecting net worth to jump by the repair cost** - prevention: the payoff preview shows book value up but resale value changed by its own factor; recovery: the net-worth card expands the machinery line to explain the difference.
- **Working a machine below 25% condition** - prevention: the shed card warns "may break down mid-job"; recovery: the breakdown keeps the machine and job visible with a repair path.
- **Blocked repair on a busy machine** - prevention: the repair button is disabled with "bound to a work order"; recovery: `Reassign` or `Wait` from the card.

## Emotional experience and pacing

- **Before:** curiosity mixed with skepticism about whether an old tractor is worth a winter.
- **During:** focused comparison as the repair table updates cost against value.
- **After:** pride when the balance sheet climbs; honest disappointment when the repair is not worth it, with the cost still visible.
- **Peak and ending:** the condition bar jumping after the repair is the peak; the net-worth card showing the new machinery line is the ending. Remove any feeling that depreciation is a mystery drop.

## Juice and feedback moments

- **Repair confirm** (level 2): the condition bar fills and the value digits roll up; reduced motion: instant bar and final value; sound: a wrench clank, opt-in.
- **Repair compare hover** (level 1): the before/after resale numbers preview on the row; reduced motion: same; sound: none.
- **Depreciation line** (level 1): the annual drop animates once with a signed number and a sentence; reduced motion: static signed number; sound: none.
- **Net-worth breakdown** (level 2): the machinery bucket expands to per-machine values with the repaired machine highlighted; reduced motion: the list opens without the highlight pulse; sound: none.

## Open questions

- Does a student learn more from one guided repair or from comparing three repair tiers at once?
- Should breakdowns from low condition be deterministic or chancy, and how does the UI keep either fair?
- Is "condition %" intuitive, or does it need an anchor like "tires and engine still good"?

## Acceptance criteria

- [ ] A student can see why a machine is worth what it is worth (hours, age, condition).
- [ ] Repair options show cost versus value gain before the player spends.
- [ ] A repair changes condition and value in the machine card and in net worth.
- [ ] Depreciation appears as an explained line, not a mystery drop.
- [ ] Selling uses the condition-scaled quote and posts gain/loss.
- [ ] A repair that is not worth it is marked as such.
- [ ] A blocked repair leaves the machine unchanged and explains why.

## Core dependencies (out of scope)

- Depreciation rates, condition scaling and full-condition value formulas are engine values (`machinery.ts:1925-2016`).
- Hours accrual depends on work-order recording in the machinery system.
- The machinery NAV bucket and net-worth aggregation come from the scoring/finance engines.
- Breakdown reliability modelling, if added, is engine work beyond this UX.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The value decomposition is missing: `realisticResaleValueCents` applies condition once, then hours/age appraisal and the 25% used-sale haircut (`machinery.ts:579-616`), but the desk shows only the final resale and book (`equipment-desk.tsx:542-553`), so the player cannot see why a 90%-condition machine is worth far less than its full-condition value.
  - Age is engine-only: `machineAgeYearsAt` exists (`machinery.ts:1937-1976`) and `sell_machine` even returns `ageYears` (`machinery.ts:1592-1607`), but `MachineView` carries no acquisition date or age, so the valuation tab cannot show it.
  - No depreciation line: the annual age factor and hours scale (`machinery.ts:1925-1930`) are constants with no UI presence anywhere in `machine-dossier.ts` or `equipment-desk.tsx`.
  - Repair is priced but not evaluated: `repairQuote` aggregates parts and labour (`machine-dossier.ts:264-295`), yet nothing computes the condition gain or the resale after repair, so "costs more than it adds" can never be shown.
  - The repair thresholds are inconsistent: the equipment gauge warns below 70 and fails below 40 (`equipment-desk.tsx:112-114`), while the care plan warns below 60 and calls below 30 critical (`machine-plan.ts:56-62`, `79-81`).
  - Net worth is opaque: the machinery bucket comes from merged finance fields (`finance-plan.ts:441-477`) and is rendered as one `LedgerTable` row group (`finance-desk.tsx:773-781`); no machine ids or values are attached.
  - No reliability story: `outOfService` and `repairTimeDays` show a breakdown after it happens (`equipment-desk.tsx:788-798`), but there is no risk indicator before working a low-condition machine.
  - Hours have no trend: the dossier shows a single `Engine hours` figure (`equipment-desk.tsx:510-517`), not hours this year versus lifetime.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
