# Resilient power and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/39-resilient-power-automation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk renders the power seam (grid state, outage days, fuel, reserve hours, transfer state, paused automation), the automation assets, rules and Nightly log, and the Work Orders desk shows carry-over rows with a TTL bar; but there is no Uptime board, no per-load critical list, no grid-drop simulator, no per-row resume/cancel, no bounded timer editor, and no automation-capital haircut line in NAV.

## What the prompt asks for

- Orient: grid state, generator capacity and fuel, installed load, rule and asset condition, service deadlines and the next enabling tool.
- Keep power on: a fuelled generator with a real transfer path, bounded outage days, load coverage and a low-reserve recovery.
- Automate with rules: irrigation timers and controllers with threshold bounds, power gates and actual settlement - not just a saved rule.
- Survive carry-over: standing rules and assets persist, paused orders revalidate, stale orders cancel with a priced sunk cost, and automation never silently resumes an operator pause.
- Know your capital: automation and sensor residuals, haircuts and liabilities in NAV, with no double count.
- Drill failure: a failed well blocks irrigation, a failed barn reduces housing, a failed bin increases Night shrink, and a repair restores the exact seam.
- Reconcile the year: automation capital, service, fuel, protected yield and avoided shrink against a no-backup control.
- Read the result: fuel, cash, condition, coverage and automation state after commitment, with the Night effect in the journal.
- Never hide uncovered critical systems, that coverage is an estimate from nameplate kW, or that a paused rule will not auto-resume; always separate protected value (estimate) from posted cost (settled).
- Keep it accessible: gauges with numbers and words, no color-only state, units everywhere, a text-list simulator, reduced motion without losing values, and 8th-grade copy that explains reserve, critical load, carry-over and haircut.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power strip: grid, outage days, fuel, load, reserve, transfer | partial | partial | partial | `PowerSeamBlock` (`power-panel.tsx:124`) reads `powerSeamReadout` (`power-plan.ts:115`); shown at `equipment-desk.tsx:2480` and as a chip at `farm-summary.tsx:344`; the AI log lists calls (`AIScreen.tsx:89`) |
| Critical-load list with kW, protection and coverage | no | no | no | Only `installedAutomationLoadKw` is published (`power-plan.ts:75`); the seam has no per-load rows |
| Generator card: rating, fuel, transfer, condition, service | partial | partial | no | Capacity, fuel and transfer in the seam block (`power-panel.tsx:173-194`); service rows from `serviceQueue` (`automation-plan.ts:281`); no generator condition card |
| Refuel and report-outage verbs | partial | partial | partial | Buttons appear only when the catalog offers the tool (`power-panel.tsx:252-261`); tools exist at `infrastructure.ts:759` and `operations.ts:901`, but the Guided catalog's `refuel` is machine-only (`action-catalog.ts:1520`), so the generator button never appears in Guided |
| Automation cards: rule, last/next run, power gate, pause reason | partial | partial | no | `automationStatusSlice` (`automation-plan.ts:505`) read at `equipment-desk.tsx:363-377`; rule catalogue (`automation-plan.ts:674`) |
| Irrigation timer with threshold bounds | no | partial | no | `set_automation` (`operations.ts:388`) is a schema form; no timer editor with bounds in the desk |
| Carry-over drawer: paused orders, age, reason, resume/cancel | partial | partial | partial | Paused rail with window and TTL bar (`work-orders-desk.tsx:232`, `:424`, `:435-441`); year-boundary table (`integrity-desk.tsx:702`); `carryoverRows` (`carryover-plan.ts:129`) |
| Resume conditions and resume verbs | no | partial | partial | `set_resume_conditions` (`scheduler.ts:1249`), `resume_work_order` (`scheduler.ts:1311`); no per-row button in the rail |
| Infrastructure health: failed asset blocks a function | partial | partial | no | `inspect_infrastructure_asset` (`infrastructure.ts:234`), `repair_infrastructure_asset` (`infrastructure.ts:274`); `assetWatch` rows (`protocol.ts:2145`); no blocked-seam list |
| "What if the grid drops now?" simulator | no | no | no | Nothing in `power-plan.ts` or `power-panel.tsx` simulates a drop; `get_power_status` (`operations.ts:944`) is a read-only report |
| NAV: automation capital, haircut, liabilities | partial | partial | no | `navBreakdown` (`finance-plan.ts:441`) buckets asset/liability rows generically; no automation-specific residual or haircut line |
| Paused automation named with load | yes | yes | partial | Paused badges with asset, kind and kW (`power-panel.tsx:231-248`); `PausedAutomation` (`power-plan.ts:56`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The power seam stops at totals: `PowerSeamReadout` (`power-plan.ts:66`) has grid, fuel, kW, reserve and paused ids, but no per-load list, so the player cannot see which critical system a kW covers or what stops first.
- There is no simulator. `powerSeamReadout` only formats the current seam; nothing shows "if the grid dropped now, reserve hours and stops would be X", and no dry run exists.
- The carry-over rail names the resume window (`work-orders-desk.tsx:424`) and the auto-cancel countdown (`:435-441`) but offers no Resume or Cancel button per row; the verbs live in the generic action list.
- The automation rule drawer shows plan lines and warnings, but there is no irrigation-timer editor with threshold, amount and window bounds.
- The transfer switch is displayed from the seam (`power-panel.tsx:186-193`) but no Guided action installs one; the player must find the tool elsewhere.
- `powerSummary` (`power-plan.ts:341`) computes a fuel percentage from tank capacity - an estimate, correctly labelled - but the automation-capital haircut is never separated from generic NAV buckets.
- No power suggestion exists in `buildSuggestions` (`suggestions.ts:100`); a low reserve or a paused rule never becomes a card.
- `hints.ts` has no power hint, and the glossary explains a standby generator (`glossary.ts:525`) and transfer switch (`glossary.ts:532`) but has no entry for reserve hours, critical load, carry-over or haircut.

## Proposed UX

- **Uptime board (Equipment desk, first card):** a power strip with grid icon and word, outage days, generator kW, fuel hours at current load and "covered 34 of 40 kW"; below it the critical-load list, generator card, automation cards and carry-over drawer.
- **Critical-load list:** one row per load with kW, what it protects (irrigation, housing, storage) and covered/uncovered; sorted by consequence, uncovered first. Each row carries an icon, a word and a number.
- **Generator card:** rating, fuel, transfer-switch status, condition, service date, low-reserve warning and the Refuel / Install transfer actions with their preview.
- **Automation cards:** rule name, condition, last run, next run, power gate and a pause-reason chip that links to the fixing action; a timer editor with threshold, amount and window bounds.
- **Carry-over drawer:** paused orders with age, reason and conditions, plus per-row Resume / Cancel; a stale row shows the priced sunk cost before cancel, and an operator pause says it will never auto-resume.
- **Grid-drop simulator:** a text list - "3 critical loads, 18 h reserve; these stop in order: well pump at 6 h, barn fan at 11 h" - with no cost and no state change, plus a drill toggle that never mutates the farm.
- **Infrastructure list:** wells, pumps, barns and bins with condition, the function they block and a repair action that restores the exact seam.
- **Primary flow:** read the strip -> refuel before the outage -> survive a short outage -> install a transfer switch -> set a timer -> inspect a paused rule -> resume or cancel -> repair a failed well -> read NAV.
- **Empty state:** "No power assets yet. A generator and a transfer switch turn an outage into a backup; the grid alone is all this farm has."

## Data and server needs

- Extend the power seam projection with a critical-load list (id, kW, protected function, covered) and a consequence order; today only `installedAutomationLoadKw` is projected (`power-plan.ts:75`).
- Add a `simulateGridDrop` read model computed from the seam (reserve hours at current load, loads covered by generator kW, ordered stop list) - pure UI arithmetic over published numbers, labelled an estimate.
- Project `set_resume_conditions` and `resume_work_order` availability per carry-over row so the rail can offer the verbs (`scheduler.ts:1249`, `:1311`).
- Add a transfer-switch install action to the Guided catalog for the generator card, or project the enabling tool beside the "none" state.
- Split automation and sensor capital, residual, forced-liquidation haircut and liabilities into named NAV buckets instead of generic asset rows (`finance-plan.ts:441`).
- Return a structured automation-run summary (rule, outcome, kW, hours saved) rather than only notice text (`automation-plan.ts:379`).
- Project service deadlines and fees per automation asset so the generator card and the automation cards share one service row (`automation-plan.ts:281`).
- Expose the wet-bin, failed-barn and failed-well Night effects as named rows so a repair can show the seam it restores.

## Accessibility

- Every gauge carries a number and a word: "18 h reserve", "34 of 40 kW covered", "2 of 4 loads".
- Covered, uncovered, paused and failed each carry an icon and a word, never color alone.
- Units are everywhere: kW, kWh, hours, litres and dollars, with tabular figures.
- The simulator is a text list first; a diagram, when added, is decorative and `aria-hidden`.
- Keyboard path is complete: map -> Uptime board -> card -> dialog -> confirm, with the critical-load list arrow-navigable, focus trapped in dialogs and returned to the card on Escape.
- At 360 px the power strip, critical-load list and automation cards stack in one column with no horizontal overflow; generator and card actions are 44 px targets; axe is clean (no serious/critical) on the board and an open refuel dialog.
- Each gauge's accessible name matches its visible text ("18 hours reserve"); reduced motion removes gauge drain and relay animation and final values appear at once.

## Player mental model and learnability

- **Prerequisites:** the student knows electricity powers machines and that outages happen.
- **Likely misconception:** an outage only stops lights, and a saved automation rule keeps running forever. The critical-load list and the pause reasons correct both: power is a chain and automation obeys conditions.
- **First success:** carrying one critical load through a short outage.
- **Teaching order:** read the strip -> refuel -> survive an outage -> install a transfer -> set a timer -> carry over -> repair.
- **Safe practice:** practice mode with a simulated outage and a free simulator; refuels spend real money only after the preview.

## Usability risks

- **Reserve is assumed infinite** - prevention: hours at current load are always shown with a low-reserve state; recovery: refuel or shed is one click away.
- **A paused automation is blamed on a bug** - prevention: every pause names its cause (power, failed asset, operator, window); recovery: the card links to the fixing action.
- **The transfer switch is assumed installed** - prevention: the generator card says "manual transfer" until the asset exists; recovery: the install action is on the card.
- **Trust risk: coverage is treated as a guarantee** - prevention: label it "estimated from nameplate kW" and show the actual load; recovery: the post-outage report compares planned and actual coverage.
- **A failed asset's repair action is disabled with no reason** - prevention: a repair that cannot run says why under the button ("needs $400; you have $120"); recovery: the queue shows the delay and the alternative.
- **A paused order is read as cancelled** - prevention: paused and cancelled are distinct words with distinct icons, and a pause names its cause; recovery: the drawer offers resume with revalidation or cancel with the sunk cost.
- **Reserve hours are read as a promise** - prevention: "at current load" is written beside the hours and a changed load recomputes them visibly; recovery: the outage report shows burn against plan.

## Emotional experience and pacing

- **Before:** quiet vigilance - a system checked, not feared.
- **During:** controlled urgency when the grid drops, then calm as the reserve holds.
- **After:** relief when nothing stopped; a specific worry when something did.
- **Peak and ending:** the peak is an outage survived with every critical load covered; the ending is the season report - uptime, fuel, repairs and protected value. Remove the feeling of helplessness: every stop has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): the strip turns to outage with days and reserve; reduced motion: static strip; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): critical-load rows turn covered one by one; reduced motion: rows change at once; sound: a single relay click, opt-in.
- **Repair completes** (level 2): the blocked seam reopens and the paused order flips to ready; reduced motion: final state; sound: one warm mechanical click, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven?
- How much electrical detail is fun before the board becomes a wiring diagram?
- Does a no-backup control season teach the value of resilience better than a summary line?
- Should the simulator ever be allowed to pre-spend money ("drill with a real refuel") or stay permanently free?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Reserve hours and critical-load coverage are visible before an outage night.
- [ ] A transfer switch that is not installed is shown as missing, with the enabling action.
- [ ] A paused rule or order names its cause and the next enabling tool.
- [ ] Carry-over preserves standing rules and cancels stale orders with a priced sunk cost.
- [ ] A failed well, barn or bin visibly blocks its function, and a repair restores it.
- [ ] Automation capital enters NAV once, with haircuts and liabilities labelled.
- [ ] Coverage estimates are labelled as estimates, and any unpublished value shows "unavailable".
- [ ] No raw tool name, engine id or JSON appears on the Uptime board or a dialog; generators, assets and orders are named as the player knows them.
- [ ] Litres, thresholds and outage days are bounded, unit-labelled and defaulted; an out-of-band value explains itself at the field.
- [ ] Reserve hours, coverage and pause reasons sit beside the choice, and protected-value estimates are visually separate from posted costs.
- [ ] An action ends in an in-dialog receipt, and a test names it: installing a transfer switch moves the critical-load rows from uncovered to covered in the simulator.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules (`power-system.ts`); the UI displays their state and never recomputes them.
- Automation assets, Night rule execution and effects are engine authority (`automation-assets.ts`, `automation-effects.ts`); the UI shows what ran and what it changed.
- Scheduler carry-over, resume conditions and stale cancellation are engine authority (`scheduler.ts`); the UI explains the decisions.
- Infrastructure failure and repair are engine rules; the UI shows the blocked seam.
- Capital residuals, haircuts, liabilities and NAV are engine and scoring authority; the UI displays both bases.
