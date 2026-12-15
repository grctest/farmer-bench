# Generator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-08-generator.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the `Power & backup` card is a real instrument panel with grid state, cause, outage days, generator fuel and capacity, installed load, reserve hours as a labelled estimate, transfer-switch state, a low-reserve gauge and the paused-automation list, plus `Refuel generator` and `Report outage` verbs; but it lives in the Equipment office with no condition, due day or last inspected, no prioritized load list or load shedding, no test run, no persistent outage banner and no grid-return receipt.

## What the prompt asks for

- A visible backup-power asset with condition, the 100-day inspection clock, capacity and fuel.
- A prioritized critical-load list: what it powers and what stops when it fails.
- Fuel as a real resource: burn during an outage, a low-reserve warning and a refuel action.
- A clear distinction between the generator (the machine) and the auto-transfer automation (what decides when it runs).
- Repair, then verify that automation resumes after the outage.
- Guided Farm: `Power` group rows with condition, fuel gauge, due day and `Standby`/`Running`/`Failed`; a grid-outage banner with loads on backup and the fuel reserve; the `Power` card linking here.
- Manual: `More tools` -> `Infrastructure`/`Energy`, inspect/repair/refuel/test and a panel with grid status, generator status and critical loads.
- AI cockpit: a `Power resilience` panel with outage timeline, fuel burn, loads served, paused automation and the model's calls.
- Screens: generator card, load list, outage banner, refuel sheet, test receipt, repair sheet, receipts and an empty state that teaches the machine/switch split.
- Feedback: cost, fuel, nights and what is protected before refuel or test; a persistent compact banner updating once per day; amber at two nights and red at one; exhaustion listing stopped systems; `Grid restored - automation resumed`; in-dialog receipts and the deal visible before commitment.
- Progression: unlock with the first powered automation or `Storm readiness`, with mastery badges for a three-night outage and no automation lost to an empty tank.
- Failure paths: fuel exhausted, generator failed, overload tripped, insufficient cash, pledged asset; a rejected action changes nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Generator row with condition, fuel, due day, status | partial | partial | partial | the Water desk watch row shows kind `Power`, condition and due day (`water-desk.tsx:2031-2098`); the Power panel shows fuel, capacity and paused assets (`power-panel.tsx:124-266`) in the Equipment desk (`equipment-desk.tsx:2673`); neither surface shows the whole asset |
| 100-day inspection clock and failed state | partial | partial | no | `infrastructure-service.ts:71-72` sets 100 days; `generatorInfrastructureFactor` zeroes backup at condition ≤ 20 (`power-system.ts:112-156`); the row countdown ignores the year index (`water-desk.tsx:2044-2048`) |
| Fuel gauge with litres and nights at current load | yes | yes | partial | fuel in litres and a `Backup reserve` gauge marked `estimate` (`power-panel.tsx:173-228`), from `generatorReserveHoursForState` (`power-system.ts:177-184`) |
| Prioritized critical-load list (milker, cooler, wells, fans, house) | no | no | no | only `pausedAutomation` is listed after the fact (`power-panel.tsx:230-249`; `observe-views.ts:2916-2935`); no priority, draw or served table |
| Persistent outage banner with loads and reserve | partial | partial | partial | grid state, cause and days remaining render inside the panel (`power-panel.tsx:156-172`); no farm-wide banner or tray strip |
| Refuel bounded to tank, default full, with nights added | partial | partial | partial | `refuel_generator` exists (`registry/infrastructure.ts:759-846`) and the panel offers it (`power-panel.tsx:250-262`); no tank capacity bound exists, the dialog has no full-tank default, and it does not show nights added |
| Shed load (multi-select) | no | no | no | the engine policy is skip-all (`power-system.ts:770-798`); no shed tool or control exists |
| Test run 1-30 minutes | no | no | no | no generator test tool exists |
| Low-reserve warning at two nights, red at one | partial | partial | partial | `lowGeneratorReserveAlert` publishes a two-night alert with `refuel_generator` (`power-system.ts:799-838`); the gauge tones danger/warning (`power-panel.tsx:214-228`); no one-night red tier, no banner |
| Exhaustion lists stopped systems, never silent | partial | partial | partial | paused automation with load is listed (`power-panel.tsx:230-249`); fuel exhaustion and generator failure have no dedicated card or next-step verbs beyond refuel |
| Grid return shows resumed automation | no | no | no | state resumes, but no receipt names what came back |
| Generator distinct from auto-transfer | yes | yes | partial | the panel separates the two with explanatory copy (`power-panel.tsx:186-207`); the glossary defines both (`glossary.ts:524-537`) |
| Missing fuel reads `unknown`, never `empty` | partial | partial | no | the seam always carries a number (`power-system.ts:28-54`) and the panel prints it as litres; no unknown state is modelled |
| Receipts and NAV | no | no | no | no outage, refuel or NAV receipt; the generator's NAV is priced (`infrastructure-service.ts:353-359`) but not shown |
| Empty state that teaches | partial | partial | no | `No power, fuel, generator, backup or outage records reported.` (`power-panel.tsx:319-322`) does not explain the machine/switch split |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The generator is split across two desks: condition and due day in the Water watch (`water-desk.tsx:2031-2098`), fuel, capacity and grid state in the Equipment Power panel (`equipment-desk.tsx:2673`; `power-panel.tsx:124-266`), with no cross-link.
- There is no generator card with capacity, last inspected, repair price, status word and fuel together, even though the asset carries condition, due day and repair cost (`infrastructure-assets.ts:181-216`).
- The critical-load list does not exist: automation assets are the only loads modelled, and they are shown only when paused (`observe-views.ts:2916-2935`).
- Load shedding is not modelled: the engine is deliberately skip-all (`power-system.ts:770-798`), so a `Shed load` control would be a lie until the engine changes.
- No test-run tool exists, so the safe-practice path ("a short test before the first real outage") cannot be offered.
- `refuel_generator` accepts any positive litres and has no tank capacity, no 10 L step and no full-tank default (`registry/infrastructure.ts:759-800`).
- The reserve alert exists in the engine (`power-system.ts:799-838`) but is not a visible banner; the panel's gauge is the only surface.
- Fuel exhaustion and generator failure have no dedicated card; the paused list is present but the next actions are only the generic refuel/report buttons.
- Grid return has no receipt: the panel simply stops showing `Grid DOWN`.
- The fuel number has no `unknown` state, so a missing value would render as a number or be dropped, never `Not published`.
- The glossary explains the standby generator and transfer switch (`glossary.ts:524-537`), but no tutorial step or objective introduces power (`tutorial.ts:104-167`).

## Proposed UX

- **One Generator card, openable from both the Water watch row and the Power panel:** condition bar, due day and word countdown, last inspected, capacity in kW, fuel gauge in litres with `nights at current load (estimate)`, status (`Standby`, `Running`, `Failed`), and `Inspect`, `Repair`, `Refuel`, `Test run`.
- **Outage banner in the tray:** `Power out - generator running - 34 L - 2 nights at current load` with `Refuel`, `Shed load` (disabled with `Load shedding is not modelled yet` until the engine supports it) and `Repair`.
- **Load list table:** each critical system with priority, draw in kW, `on backup` / `shed` / `stopped`, and a footer comparing total draw to capacity.
- **Refuel sheet:** litres bounded to the tank, step 10 L, default full, with cost, cash after and `nights added at current load`; confirm is one cost line.
- **Test receipt:** start, load, fuel used, result and any fault found; it never changes the outage state.
- **Grid-return receipt:** `Grid restored - automation resumed` with the list of systems that came back, one line each.
- **Primary flow:** an outage notice → the banner shows fuel and nights → the player refuels or sheds → confirm updates the gauge and the banner once → grid returns → the receipt lists resumed automation → the card returns to `Standby`.
- **Empty state:** "No generator yet. A generator keeps critical systems running when the grid goes down. The auto-transfer switch is a separate automation."

## Data and server needs

- Publish the generator asset's `conditionPct`, `dueDay`, `overdueDays`, `repairCostCents` and `lastInspectedDay` beside the power seam (`protocol.ts:2175-2187`; `infrastructure-assets.ts:181-216`).
- Add `tankCapacityL` to the power seam or asset so refuel can be bounded; today only `generatorFuelL` exists (`power-system.ts:28-54`).
- Publish the critical-load list: each automation asset with kind, kW, priority and current state; `pausedAutomation` is only the post-outage subset (`observe-views.ts:2916-2935`).
- Expose the reserve alert (`lowGeneratorReserveAlert`) as a first-class banner item (`power-system.ts:799-838`).
- Add a test-run tool and receipt, or explicitly withhold it with a reason until the engine supports it.
- Add load shedding to the engine before the UI offers it; the current policy is `skip_all` (`power-system.ts:770-798`).
- Emit a grid-return receipt listing automation that resumed, from the same source that unpauses it.
- Surface the generator's NAV line from `infrastructureAssetNavCents` (`infrastructure-service.ts:353-359`).

## Accessibility

- Fuel is a number in litres, a gauge and a word (`full`, `low`, `empty`, `unknown`), not colour alone.
- Outage status is text plus icon; the alarm tone is optional with a visual equivalent.
- The load list is a table with headers and priorities; the gauge exposes litres, the word and the drawn level as one labelled value.
- Keyboard path to refuel and shed load, with focus returning to the banner on close.
- Reduced motion removes flicker; the outage state stays clear (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has powered systems and that the grid can go down.
- **Likely misconception:** the generator and the auto-transfer switch are one thing. The card keeps the machine (fuel, capacity, repair) separate from the automation that starts it.
- **First success:** refuel during an outage and watch `nights at current load` rise on the banner.
- **Teaching order:** read the fuel gauge, what is on backup, shed load, refuel, grid return, then the transfer-switch automation.
- **Safe practice:** a short test run before the first real outage, with the load list and fuel used in the test receipt.

## Usability risks

- **Running out of fuel mid-outage with no plan** - prevention: an amber two-night line, a red one-night line and the stopped-systems list ready; recovery: the exhaustion card offers `Refuel` and `Shed load` together.
- **Blaming the generator for a load it cannot carry** - prevention: the load list shows priority and draw against capacity; recovery: the overload card offers shed load and restart.
- **Expecting refuel to buy more than it does** - prevention: the refuel sheet shows litres, cost and nights added at the current load; recovery: load can be shed and the estimate updates.
- **Trust risk: `nights at current load` read as settled** - prevention: it is labelled an estimate from the current draw and updates once per day; recovery: the load list shows the assumed draw.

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
- [ ] `Nights at current load` is labelled an estimate; a missing fuel value is `unknown`, never `empty`.
- [ ] A test names the behaviour: shedding one load raises the nights estimate and the total draw falls.

## Core dependencies (out of scope)

- The bridge between the generator infrastructure asset and power availability is engine-owned (`power-system.ts:124-246`).
- Registered capacity, fuel burn and low-reserve calculations are engine rules (`power-system.ts:99-115`, `334-363`, `799-838`).
- Grid outage events and automation pausing must be exposed in state (`power-system.ts:248-448`).
- The auto-transfer automation is a separate engine asset; the UI can explain but not merge them.
- Load shedding is not modelled (skip-all policy, `power-system.ts:770-798`); per-load shedding is engine work before any control can exist.
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1392-1421`; `infrastructure-service.ts:353-359`).
