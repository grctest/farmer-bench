# Generator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-08-generator.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a real generator asset, fuel reserve, low-reserve alert and refuel tool exist, and a Power & outage panel reads power-ish records, but the dashboard never renders the power seam itself: no outage banner, no nights-at-load, no critical-load list and no refuel action.

## What the prompt asks for

- Make the generator a visible backup-power asset with condition, a 100-day inspection clock, capacity and fuel.
- Show what it powers and what stops when it fails: a prioritized critical-load list.
- Make fuel real: burn during an outage, a low-reserve warning and a refuel action.
- Keep the generator machine distinct from the auto-transfer automation that decides when it runs.
- Let the player repair and verify that automation resumes after the outage.
- Guided Farm: a `Power` group with condition, fuel gauge, due day and `Standby` / `Running` / `Failed`, plus a grid-outage banner with the loads on backup and the fuel reserve.
- Manual: `More tools` > `Infrastructure` / `Energy` with inspect, repair, refuel, test, and a power panel.
- AI cockpit: a `Power resilience` panel with outage timeline, fuel burn, loads served, paused automation and the model's calls.
- Screens: generator card, load list, outage banner, refuel sheet, test receipt, repair sheet, receipts and an empty state that separates the generator from the transfer switch.
- Feedback: amber at two nights, red at one, an exhaustion list of stopped systems, and `Grid restored - automation resumed`.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Generator condition, due day and failed state visible | no | partial | no | the generator asset is projected as `{id, kind, conditionPct, dueDay, failed}` (`observe-views.ts:2288-2296`); the Drainage filter excludes it (`water-desk.tsx:369-373`) so only generic records show it (`records-dialog.tsx:79-108`) |
| 100-day inspection clock | no | no | no | `infrastructureDueDay('generator')` is engine-only (`infrastructure-service.ts:71-72`); no countdown or deadline reaches the UI |
| Fuel gauge and nights at current load | no | partial | no | fuel and reserve hours are projected into `desks.infrastructure.power` (`observe-views.ts:2297-2313`) but never rendered; the Power & outage panel reads records/machines instead (`power-panel.tsx:112-285`) |
| Grid outage banner with backup status | no | no | no | no astro component reads `gridUp`, `outageDaysRemaining` or `pausedAutomation` (grep of `src/_astro` returns none) |
| Critical-load list with priority | no | partial | no | installed automation load is summed by kind (`power-system.ts:160-167`, `AUTOMATION_POWER_KW`); no per-load priority list is projected or shown |
| Refuel action with preview | no | no | no | `refuel_generator` exists as a tool (`registry/infrastructure.ts:730-800`) but has no catalog entry (`action-catalog.ts`) |
| Low-reserve warning | partial | partial | no | `GENERATOR_LOW_RESERVE_NIGHTS = 2` and a generated alert exist (`power-system.ts:99`, `power-system.ts:826-838`); the alert surfaces only as a generic Inbox/alert line (`journal-panel.tsx:346-362`) |
| Exhaustion lists stopped systems | no | no | no | a generator-fuel alert exists (`observe-alerts.ts:3030-3038`) but no stopped-systems list is projected |
| Generator vs auto-transfer taught as separate | partial | partial | no | the card does not exist; `generator_auto_transfer` is a separate automation profile (`automation-profiles.ts:148-158`) while registering a generator infrastructure asset also installs power capacity (`registry/infrastructure.ts:215-220`, `power-system.ts:477-530`) |
| Repair sheet and grid-return receipt | no | no | no | no generator receipt exists; NAV is silent (`scoring-nav-helpers.ts:35-48`) |
| Empty state separating generator and transfer | no | no | no | no generator section or empty state exists in the dashboard |
| Power resilience panel and model calls | no | no | partial | the AI cockpit is a job log/timeline (`AIScreen.tsx:167-213`); no resilience panel exists |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The power seam is projected and unused: `desks.infrastructure.power` carries `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation` (`observe-views.ts:2297-2313`), and no astro component reads it.
- The Power & outage panel is record-driven, not seam-driven: it infers backup from machine/record fields (`power-plan.ts:209-236`) and can miss a real installed generator entirely.
- No outage banner exists, so the drama of an outage - fuel, loads on backup, paused automation - never reaches the player.
- No refuel or shed-load action: `refuel_generator` (`registry/infrastructure.ts:730-800`) is Manual-only through the tool browser, with no preview of litres, cost or nights added.
- The low-reserve alert has no card, no gauge and no amber/red line; it is one text line among many (`journal-panel.tsx:346-362`).
- The generator asset and the transfer automation are easy to conflate because registration auto-installs power (`registry/infrastructure.ts:215-220`) and `installGenerator` sets `autoTransfer: true` (`power-system.ts:477-530`); no UI explains the split.
- There is no load list with priorities, so `Shed load` has nothing to act on; only an aggregate kW figure exists (`power-system.ts:160-167`).
- A failed generator condition derates backup in the engine (`power-system.ts:117-140`) but the panel shows no condition or failed state.
- No generator deadline beyond the fuel-exhausted item (`observe-alerts.ts:860-900`), and no test-run surface with a receipt.
- `explainCode` has no `GENERATOR_LOW_RESERVE`, `POWER_UNAVAILABLE` or `FUEL_EXHAUSTED` copy (`language.ts:3-30`), and `GLOSSARY` has no `standby`, `transfer switch`, `load shedding` or `outage` term (`glossary.ts:18-430`).

## Proposed UX

- **Buildings & works > Power (Guided Farm):** `Generator G-1` row with condition, a fuel gauge in litres, `Nights at current load: 2.3`, due day, status (`Standby`, `Running`, `Failed`) and a `Transfer switch: installed` chip.
- **Outage banner (persistent, compact):** `Power out - generator running.` with `Fuel 34 L - about 2 nights at current load`, `Automation paused: 3`, and `Refuel` / `Shed load` / `Repair`.
- **Generator card:** id, condition, due day and countdown, capacity kW, fuel gauge with litres and nights, status, last inspected, and `Refuel` / `Test run` / `Inspect` / `Repair`.
- **Critical-load list:** a small table - milker, cooler, wells, barn fans, house - with priority, draw kW, `on backup` state and a `Shed` action for non-critical rows.
- **Refuel sheet (preview):** litres, cost, `Nights added at current load: +1.4`, cash after, and a `Shed load instead` link that updates the estimate live.
- **Test receipt:** start, load, fuel used, result and any fault found.
- **Repair sheet:** cost, days, condition after, and the systems restored.
- **Exhaustion card:** `Backup stopped - fuel exhausted.` with the stopped-systems list and `Refuel` / `Shed load` together - never a silent blackout.
- **Grid return:** `Grid restored - automation resumed` with the list of systems that came back.
- **Empty state:** "No generator yet. A generator keeps critical systems running when the grid goes down. The auto-transfer switch is a separate automation."
- **Primary flow:** outage notice -> open the banner -> read fuel and loads -> `Refuel` or `Shed load` -> confirm -> gauge rises and nights tick up once -> grid returns -> resume receipt lists what came back.
- **Manual:** a generator table with condition, due day, kW, fuel, nights, paused automation and `Inspect` / `Repair` / `Refuel` / `Test`; the transfer automation is a separate row with a cross-link.
- **AI cockpit:** a Power resilience panel with outage start, fuel burn, loads served, paused automation ids, the model's refuel/shed decisions and the post-outage state - no drama, no anthropomorphism.

## Data and server needs

- Render `desks.infrastructure.power` (`observe-views.ts:2297-2313`): grid status, cause, outage days, fuel, load kW, reserve hours and paused automation ids.
- Project a per-load list with priority and draw from the automation asset kinds and `AUTOMATION_POWER_KW` (`power-system.ts:160-167`), including which loads are paused.
- Expose generator asset condition, due day, failed state and service factor (`power-system.ts:117-140`, `registry/infrastructure.ts:391-443`).
- Surface the low-reserve alert with `nightsRemaining` and `runsOutDay` on the power card (`power-system.ts:826-838`).
- Add catalog actions `generator-refuel`, `generator-test`, `generator-repair`, `generator-inspect`, `shed-load` with prefillable property keys and a preview from `refuel_generator` (`registry/infrastructure.ts:730-800`).
- Persist a grid-return resume record listing the automation that came back, and a NAV line for fuel spend and repair (`scoring-nav-helpers.ts:35-48`).

## Accessibility

- Fuel is a number in litres, a gauge and a word (`full`, `low`, `empty`); status is text and icon, not colour only.
- The load list is a table with headers and priorities; the outage banner is announced politely and does not steal focus.
- Keyboard path from banner to refuel and shed load; focus returns to the banner.
- Alarm sounds are optional with a visual equivalent; amounts carry units and separators.
- Reduced motion removes flicker effects while the outage state stays clear.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has powered systems (milker, cooler, wells, barn fans) and that the grid can go down.
- **Likely misconception:** the generator and the auto-transfer switch are one thing. The card must keep the machine (fuel, capacity, repair) separate from the automation that starts it.
- **First success:** refuel during an outage and watch `nights at current load` rise on the outage banner.
- **Teaching order:** read the fuel gauge, what is on backup, shed load, refuel, grid return, then the transfer-switch automation.
- **Safe practice:** a short test run before the first real outage, with the load list and fuel used in the test receipt.

## Usability risks

- **Running out of fuel mid-outage with no plan** - prevention: amber at two nights and red at one, with the stopped-systems list ready; recovery: the exhaustion card offers `Refuel` and `Shed load` together.
- **Blaming the generator for a load it cannot carry** - prevention: the load list shows priority and draw against capacity; recovery: the overload card offers shed load and restart.
- **Expecting refuel to buy more than it does** - prevention: the refuel sheet shows litres, cost and nights added at the current load; recovery: load can be shed from the same banner and the estimate updates.
- **Trust risk: the panel implying backup that is not there** - prevention: the card reads the power seam, not record text, and shows `No generator installed` honestly; recovery: a link to the generator purchase.

## Emotional experience and pacing

- **Before:** storm dread and the satisfaction of being prepared.
- **During:** a controlled emergency - watch the gauge, choose what stays on, keep the cooler running.
- **After:** relief when the grid returns and the resume receipt lists what came back.
- **Peak and ending:** the generator catching at the start of the outage is the peak; the grid-return receipt is the ending, and it should feel like a checklist closing.

## Juice and feedback moments

- **Generator catches during an outage** (level 3, milestone): the lights steady and the banner flips to `Running` with fuel nights; reduced motion: instant banner state, no flicker; sound: a short engine catch, opt-in.
- **Refuel** (level 2): the gauge climbs and the nights estimate ticks up once; reduced motion: final gauge; sound: none.
- **Low reserve** (level 1): amber at two nights, red at one, with a plain sentence; reduced motion: same; sound: one optional chime.
- **Grid return** (level 2): the banner closes and the resume list appears; reduced motion: static list; sound: none.

## Open questions

- Which loads should the generator shed first by default, and can the player reorder that list?
- Does a student learn more from a test run or from a scripted first outage?
- How much fuel uncertainty (litres vs nights) can be shown before the gauge stops feeling readable?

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

## Core dependencies (out of scope)

- The bridge between the generator infrastructure asset and power availability is engine-owned (`power-system.ts:117-140`, `power-system.ts:477-530`).
- Registered capacity, fuel burn and low-reserve calculations are engine rules (`power-system.ts:99`, `power-system.ts:826-838`).
- Grid outage events and automation pausing must be exposed in state (`observe-views.ts:2297-2313`).
- The auto-transfer automation is a separate engine asset; the UI can explain but not merge them (`automation-profiles.ts:148-158`).
- Storm damage and NAV pricing come from the engine (`scoring-nav-helpers.ts:35-48`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
  - automation asset cards
- **Still open** (this report's own Gaps):
  - The power seam is projected and unused: `desks.infrastructure.power` carries `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation` (`observe-views.ts:2297-2313`), and no astro component reads it. - _likely addressed - verify_ (wave: "power & backup card")
  - The Power & outage panel is record-driven, not seam-driven: it infers backup from machine/record fields (`power-plan.ts:209-236`) and can miss a real installed generator entirely. - _likely addressed - verify_ (wave: "power & backup card")
  - No outage banner exists, so the drama of an outage - fuel, loads on backup, paused automation - never reaches the player. - still open
  - No refuel or shed-load action: `refuel_generator` (`registry/infrastructure.ts:730-800`) is Manual-only through the tool browser, with no preview of litres, cost or nights added. - still open
  - The low-reserve alert has no card, no gauge and no amber/red line; it is one text line among many (`journal-panel.tsx:346-362`). - still open
  - The generator asset and the transfer automation are easy to conflate because registration auto-installs power (`registry/infrastructure.ts:215-220`) and `installGenerator` sets `autoTransfer: true` (`power-system.ts:477-530`); no UI explains the split. - still open
  - There is no load list with priorities, so `Shed load` has nothing to act on; only an aggregate kW figure exists (`power-system.ts:160-167`). - still open
  - A failed generator condition derates backup in the engine (`power-system.ts:117-140`) but the panel shows no condition or failed state. - still open
  - No generator deadline beyond the fuel-exhausted item (`observe-alerts.ts:860-900`), and no test-run surface with a receipt. - still open
  - `explainCode` has no `GENERATOR_LOW_RESERVE`, `POWER_UNAVAILABLE` or `FUEL_EXHAUSTED` copy (`language.ts:3-30`), and `GLOSSARY` has no `standby`, `transfer switch`, `load shedding` or `outage` term (`glossary.ts:18-430`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
