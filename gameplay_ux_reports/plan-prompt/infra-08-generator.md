# Generator - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/infra-08-generator.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the `Power & backup` panel is a real instrument: grid state with cause and days remaining, generator fuel in litres, rated kW, installed automation load, reserve hours, an estimate-labelled `Backup reserve` gauge with a two-night target, transfer-switch state, an overload warning, the paused-automation list with each load, and `Refuel generator` / `Report outage` verbs (`power-panel.tsx:163-283`), and the run-details popover now carries a live grid line with backup nights and paused count (`farm-summary.tsx:342-362`). The low-reserve alert now reaches the observation alert feed (`observe-views.ts:5084-5086`), which fixes the previous report's "alert exists but no surface" gap. Still missing: generator condition, due day and last inspected are only on the Water watch row, not the power panel; there is no prioritized critical-load list, no load shedding (the engine policy is `skip_all`, `power-system.ts:764-785`), no test run, no tank-capacity bound on refuel, no grid-return receipt, and a missing fuel value still reads as `0` rather than `unknown`.

## What the prompt asks for

- A visible backup-power asset with condition, the 100-day inspection clock, capacity and fuel.
- A prioritized critical-load list: what it powers and what stops when it fails.
- Fuel as a real resource: burn during an outage, a low-reserve warning and a refuel action.
- A clear distinction between the generator (the machine) and the auto-transfer automation (what decides when it runs).
- Repair, then verify that automation resumes after the outage.
- Guided Farm: `Power` group rows with condition, fuel gauge, due day and `Standby`/`Running`/`Failed`; a grid-outage banner with loads on backup and the fuel reserve; the `Power` card linking here.
- Manual: `More tools` -> `Infrastructure`/`Energy`; inspect/repair/refuel/test and a panel with grid status, generator status and critical loads.
- AI cockpit: a `Power resilience` panel with outage timeline, fuel burn, loads served, paused automation and the model's calls.
- Screens: generator card, load list, outage banner, refuel sheet, test receipt, repair sheet, receipts and an empty state that teaches the machine/switch split.
- Feedback: cost, fuel, nights and what is protected before refuel or test; a persistent compact banner updating once per day; amber at two nights and red at one; exhaustion listing stopped systems; `Grid restored - automation resumed`; in-dialog receipts and the deal visible before commitment.
- Progression: unlock with the first powered automation or `Storm readiness`, with mastery badges for a three-night outage and no automation lost to an empty tank.
- Failure paths: fuel exhausted, generator failed, overload tripped, insufficient cash, pledged asset; a rejected action changes nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Generator row with condition, fuel, due day, status | partial | partial | partial | the Water watch row shows kind `Power`, condition, annual due day and `power` affect (`water-desk.tsx:2038-2119`); the Power panel shows fuel, capacity, load, reserve and paused assets (`power-panel.tsx:163-283`) in the Equipment desk (`equipment-desk.tsx:2649-2655`); neither surface shows the whole asset and there is no cross-link |
| 100-day inspection clock and failed state | partial | partial | no | `INSPECTION_DUE_DAY.generator = 100` (`infrastructure-service.ts:53`); a failed generator or condition at or below 20 zeroes `generatorInfrastructureFactor`, which disables backup (`power-system.ts:113`, `125-157`); the watch row countdown ignores the year index (`water-desk.tsx:2046-2049`) while the engine does not (`infrastructure-service.ts:87-99`) |
| Fuel gauge with litres and nights at current load | yes | yes | partial | fuel in litres and `Nights of backup` / `Backup reserve` gauge marked `estimate` with a two-night target (`power-panel.tsx:179-241`), from `generatorReserveHoursForState` (`power-system.ts:173-179`) and the seam readout (`power-plan.ts:119-157`) |
| Prioritized critical-load list (milker, cooler, wells, fans, house) | no | no | no | only `pausedAutomation` is listed, after the fact, with kind and kW (`power-panel.tsx:242-261`; `observe-views.ts:2912-2915`); no priority, draw or served table |
| Persistent outage banner with loads and reserve | partial | partial | partial | the Power panel prints grid state, cause and days remaining (`power-panel.tsx:163-178`), and the run-details popover prints grid, nights and paused count (`farm-summary.tsx:267-271`, `342-362`); neither is a farm-wide banner or tray strip |
| Refuel bounded to tank, default full, with nights added | partial | partial | partial | `refuel_generator` accepts any positive integer litres and has no tank bound, step or default (`infrastructure.ts:757-840`); the panel offers it (`power-panel.tsx:262-283`); the shared summary has no `refuel_generator` case, so no cost or nights-added deal block (`action-summary.ts:466-484`) |
| Shed load (multi-select) | no | no | no | the engine policy is `skip_all` (`power-system.ts:764-785`); no shed tool or control exists |
| Test run 1-30 minutes | no | no | no | no generator test tool exists |
| Low-reserve warning at two nights, red at one | partial | partial | partial | `GENERATOR_LOW_RESERVE_NIGHTS = 2` (`power-system.ts:99-100`) and `lowGeneratorReserveAlert` publishes a two-night alert with `refuel_generator` (`power-system.ts:805-827`); it now fans into the observation alert feed (`observe-views.ts:5084-5086`); the gauge tones danger/warning (`power-panel.tsx:226-241`); no one-night red tier and no dedicated banner |
| Exhaustion lists stopped systems, never silent | partial | partial | partial | the engine emits an `OUTAGE_FUEL_EXHAUSTED` notice naming `refuel_generator` (`power-system.ts:401-423`); paused automation with load is listed (`power-panel.tsx:242-261`); no exhaustion card and no next-step verbs beyond refuel |
| Grid return shows resumed automation | no | no | no | state flips to `gridUp` when the outage count reaches zero (`power-system.ts:392-400`), but no notice or receipt names what came back; the panel simply stops showing `Grid DOWN` (`power-panel.tsx:163-178`) |
| Generator distinct from auto-transfer | yes | yes | partial | the panel separates capacity, load, reserve and switch (`power-panel.tsx:179-202`) with copy that the generator makes power and the switch moves it (`power-panel.tsx:211-215`, `382-404`); the glossary defines both (`glossary.ts:525-537`) |
| Missing fuel reads `unknown`, never `empty` | no | no | no | `PowerState.generatorFuelL` is always a number (`power-system.ts:28-54`) and the seam reader defaults a missing value to `0` (`power-plan.ts:121-123`), so an absent figure would read as empty |
| Receipts and NAV | no | no | no | no outage, refuel or NAV receipt; the generator's NAV is priced (`infrastructure-service.ts:330-342`) but not shown |
| Empty state that teaches | partial | partial | no | `No power, fuel, generator, backup or outage records reported.` (`power-panel.tsx:339-342`) does not explain the machine/switch split |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The generator is split across two desks: condition and due day in the Water watch (`water-desk.tsx:2038-2119`), fuel, capacity, grid state and reserve in the Equipment Power panel (`equipment-desk.tsx:2649-2655`; `power-panel.tsx:163-283`), with no cross-link.
- There is no generator card that puts capacity, last inspected, repair price, status word and fuel together, even though the asset carries condition, due day and repair cost (`infrastructure-assets.ts:183-214`) and `get_infrastructure_status` prints overdue days, service factor and enabling tool (`infrastructure.ts:415-466`).
- The critical-load list does not exist: automation assets are the only loads modelled, and they are shown only when paused (`power-panel.tsx:242-261`; `observe-views.ts:2912-2915`).
- Load shedding is not modelled: the engine is deliberately `skip_all` (`power-system.ts:760-785`), so a `Shed load` control would be a lie until the engine changes.
- No test-run tool exists, so the safe-practice path ("a short test before the first real outage") cannot be offered.
- `refuel_generator` accepts any positive integer litres with no tank capacity, no 10 L step and no full-tank default (`infrastructure.ts:757-780`); the action dialog also has no generator-specific deal block (`action-summary.ts:466-484`).
- (fixed) The reserve alert is no longer engine-only: it is fanned into the observation alert feed (`observe-views.ts:5084-5086`) and the run-details line shows backup nights (`farm-summary.tsx:342-362`). It is still not a dedicated banner.
- Fuel exhaustion and generator failure have no dedicated card; the paused list is present but the next actions are only the generic refuel and report buttons (`power-panel.tsx:262-283`).
- Grid return has no receipt: the panel stops showing `Grid DOWN` (`power-panel.tsx:163-178`; `power-system.ts:392-400`).
- The fuel number has no `unknown` state, and the seam reader defaults it to zero (`power-system.ts:28-54`; `power-plan.ts:121-123`).
- The glossary explains the standby generator and transfer switch (`glossary.ts:525-537`), but no tutorial step or objective introduces power (`tutorial.ts:99-175`).
- (new) Two gauges use different denominators: `Fuel reserve (est.)` is summed asset fuel over summed tank capacity (`power-plan.ts:345-368`; `power-panel.tsx:374-380`), `Backup reserve` nights is seam reserve hours / 24 (`power-plan.ts:131-153`), and the seam reserve hours divide fuel by installed automation load (`power-system.ts:173-179`) while the low-reserve alert divides fuel by generator burn at rated capacity (`power-system.ts:805-816`). The same tank can be "2 nights" to the gauge and below reserve to the alert.
- (new) The transfer-switch state is shown on the Power panel (`power-panel.tsx:194-201`) but not on the Water watch row, so the row that owns the asset's condition never says whether backup can reach the farm.

## Proposed UX

- **One Generator card, openable from both the Water watch row and the Power panel:** condition bar, due day and word countdown, last inspected, capacity in kW, fuel gauge in litres with `nights at current load (estimate)`, status (`Standby`, `Running`, `Failed`), and `Inspect`, `Repair`, `Refuel`, `Test run`.
- **Outage banner in the tray:** `Power out - generator running - 34 L - 2 nights at current load` with `Refuel`, `Shed load` (disabled with `Load shedding is not modelled yet` until the engine supports it) and `Repair`.
- **Load list table:** each critical system with priority, draw in kW, `on backup` / `shed` / `stopped`, and a footer comparing total draw to capacity.
- **Refuel sheet:** litres bounded to the tank, step 10 L, default full, with cost, cash after and `nights added at current load`; confirm is one cost line.
- **Test receipt:** start, load, fuel used, result and any fault found; it never changes the outage state.
- **Grid-return receipt:** `Grid restored - automation resumed` with the list of systems that came back, one line each.
- **Primary flow:** an outage notice -> the banner shows fuel and nights -> the player refuels or sheds -> confirm updates the gauge and the banner once -> grid returns -> the receipt lists resumed automation -> the card returns to `Standby`.
- **Empty state:** "No generator yet. A generator keeps critical systems running when the grid goes down. The auto-transfer switch is a separate automation."

## Data and server needs

- Publish the generator asset's `conditionPct`, `dueDay`, `overdueDays`, `repairCostCents` and `lastInspectedDay` beside the power seam (`protocol.ts:2208-2228`; `infrastructure-assets.ts:183-214`).
- Add `tankCapacityL` to the power seam or asset so refuel can be bounded; today only `generatorFuelL` exists (`power-system.ts:28-54`).
- Publish the critical-load list: each automation asset with kind, kW, priority and current state; `pausedAutomation` is only the post-outage subset (`observe-views.ts:2912-2915`).
- Expose the reserve alert as a first-class banner item; it is now in the alert feed (`observe-views.ts:5084-5086`) but not pinned.
- Add a test-run tool and receipt, or explicitly withhold it with a reason until the engine supports it.
- Add load shedding to the engine before the UI offers it; the current policy is `skip_all` (`power-system.ts:760-785`).
- Emit a grid-return receipt listing automation that resumed, from the same source that unpauses it.
- Reconcile the two reserve figures (gauge nights vs alert nights) on one published denominator, or label each with the draw it assumes (`power-system.ts:173-179`, `805-816`).
- Surface the generator's NAV line from `infrastructureAssetNavCents` (`infrastructure-service.ts:330-342`).

## Accessibility

- Fuel is a number in litres, a gauge and a word (`full`, `low`, `empty`, `unknown`), not colour alone.
- Outage status is text plus icon; the alarm tone is optional with a visual equivalent.
- The load list is a table with headers and priorities; the gauge exposes litres, the word and the drawn level as one labelled value.
- Keyboard path to refuel and shed load, with focus returning to the banner on close (`action-dialog.tsx:166`).
- Reduced motion removes flicker; the outage state stays clear (`juice.ts:14-22`).
- At 360 px the outage block and asset table wrap or scroll inside their card without page-level horizontal overflow, and `Refuel generator` / `Report outage` keep 44 px targets (`power-panel.tsx:262-283`).

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has powered systems and that the grid can go down.
- **Likely misconception:** the generator and the auto-transfer switch are one thing. The card keeps the machine (fuel, capacity, repair) separate from the automation that starts it.
- **First success:** refuel during an outage and watch `nights at current load` rise on the banner.
- **Teaching order:** read the fuel gauge, what is on backup, shed load, refuel, grid return, then the transfer-switch automation.
- **Safe practice:** a short test run before the first real outage, with the load list and fuel used in the test receipt.

## Usability risks

- **Running out of fuel mid-outage with no plan** - prevention: an amber two-night line, a red one-night line and the stopped-systems list ready; recovery: the exhaustion card offers `Refuel` and `Shed load` together.
- **Blaming the generator for a load it cannot carry** - prevention: the load list shows priority and draw against capacity; recovery: the overload card offers shed load and restart. The panel already warns when load exceeds capacity (`power-panel.tsx:203-210`).
- **Expecting refuel to buy more than it does** - prevention: the refuel sheet shows litres, cost and nights added at the current load; recovery: load can be shed from the same banner and the estimate updates. The generic refuel dialog currently shows none of these (`action-summary.ts:466-484`).
- **Trust risk: `nights at current load` read as settled** - prevention: it is labelled an estimate from the current draw and updates once per day; recovery: the load list shows the draw it assumed.
- **Trust risk: two nights figures disagreeing** - prevention: one denominator or two explicit labels; recovery: the card names the draw behind each (`power-system.ts:173-179`, `805-816`).
- **A missing fuel figure read as empty** - prevention: `Not published` with an `unknown` gauge state; recovery: a test run measures what the gauge cannot.
- **Refuelling with no cash** - prevention: the refuel action shows the cost and cash after before confirm, and the engine refuses over cash (`infrastructure.ts:788-802`); recovery: the refusal names `borrow_operating_line`.

## Emotional experience and pacing

- **Before:** storm dread and the satisfaction of being prepared.
- **During:** a controlled emergency - watch the gauge, choose what stays on, keep the cooler running.
- **After:** relief when the grid returns and the resume receipt lists what came back.
- **Peak and ending:** the generator catching at the start of the outage is the peak; the grid-return receipt is the ending and should feel like a checklist closing.

## Juice and feedback moments

- **Generator catches during an outage** (level 3, milestone): the lights steady and the banner flips to `Running` with fuel nights; reduced motion: instant banner state, no flicker; sound: a short engine catch, opt-in.
- **Refuel** (level 2): the gauge climbs and the nights estimate ticks up once; reduced motion: final gauge; sound: none.
- **Low reserve** (level 1): amber at two nights, red at one, with a plain sentence; reduced motion: same; sound: one optional chime.

## Open questions

- Which loads should the generator shed first by default, and can the player reorder that list?
- Does a student learn more from a test run or from a scripted first outage?
- How much fuel uncertainty (litres versus nights) can be shown before the gauge stops feeling readable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between the generator and the auto-transfer automation.
- [ ] The fuel gauge and the night reserve are visible during an outage.
- [ ] A low reserve warns before exhaustion, and exhaustion lists the systems that stopped.
- [ ] Refuelling and load shedding visibly change the reserve estimate.
- [ ] Grid return shows which automation resumed.
- [ ] A rejected action changes nothing.
- [ ] Refuel litres are bounded to the tank, unit-labelled, and show cost, cash after and nights added before confirm.
- [ ] The load list shows priority and draw against capacity, and shedding is a picker, not a typed name.
- [ ] `Nights at current load` is labelled an estimate with its assumed draw; a missing fuel value is `unknown`, never `empty`.
- [ ] The outage-end receipt lists which automation resumed.
- [ ] The gauge and the reserve alert agree on one nights figure, or each states the draw it assumes.
- [ ] A test names the behaviour: shedding one load raises the nights estimate and the total draw falls.

## Core dependencies (out of scope)

- The bridge between the generator infrastructure asset and power availability is engine-owned (`power-system.ts:125-246`).
- Registered capacity, fuel burn and low-reserve calculations are engine rules (`power-system.ts:99-115`, `332-351`, `805-827`).
- Grid outage events and automation pausing must be exposed in state (`power-system.ts:248-434`).
- The auto-transfer automation is a separate engine asset; the UI can explain but not merge them.
- Load shedding is not modelled (skip-all policy, `power-system.ts:760-785`); per-load shedding is engine work before any control can exist.
- Storm damage and NAV pricing come from the engine (`infrastructure-service.ts:330-342`).
