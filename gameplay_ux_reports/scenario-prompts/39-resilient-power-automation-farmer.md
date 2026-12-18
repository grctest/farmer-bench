# Resilient-power and automation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/39-resilient-power-automation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — a strong power seam, a scattered automation story.** The Power panel publishes grid up/down with outage days, generator kW and litres, installed automation load, reserve hours, a "load exceeds generator" warning, the transfer-switch explanation, paused automation by power, and Refuel/Report-outage verbs with honest "Not published" and "Fuel reserve is an estimate" copy (`src/_astro/src/components/game/power-panel.tsx:144-145`, `166-227`, `243-279`, `336`). Automation rules and night outcomes are projected (`src/_astro/src/game/automation-plan.ts:322`, `508`, `673`) and carry-over rows/deltas exist (`src/_astro/src/game/carryover-plan.ts:168-194`). What is missing is the *single Uptime board* the prompt imagines: rule status lives in the Equipment desk and day recap (`src/_astro/src/components/game/equipment-desk.tsx:407-411`), carry-over in the Finance desk (`src/_astro/src/components/game/finance-desk.tsx:892-895`), and there is no "what if the grid drops now?" dry run, no pause/resume-with-revalidation drawer, and no NAV panel for automation residuals in the same place. The player can read the reserve; they cannot drill the failure.

## What the prompt asks for

- An Uptime board on the farmstead map with power strip, critical-load list, generator card, automation cards, carry-over drawer, infrastructure health list and a no-cost outage simulator.
- Keep power on: fuelled generator, real transfer path, bounded outage days, load coverage, low-reserve recovery.
- Automate with rules: irrigation timers and controllers with threshold bounds, power gates and actual settlement — not just saved rules.
- Survive carry-over: standing rules and assets persist, paused orders revalidate, stale orders cancel with a priced sunk cost, and operator pauses never auto-resume.
- Know capital: automation/sensor residuals, haircuts and liabilities in NAV with no double count.
- Drill failure: failed well/barn/bin blocks its seam and a repair restores exactly that seam.
- Reconcile the year: automation capital, service, fuel, protected yield and avoided shrink against a no-backup control.
- Pickers with condition/pause context; bounded litres, thresholds and outage days with units and defaults.
- In-dialog receipt with capacity/reserve after, coverage after and the Night effect; deal visible before commitment.
- Gauges with numbers and words, non-colour states, text simulator list, tabular units, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a separate desk; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Uptime board with power strip | partial | partial | no | Power panel `src/_astro/src/components/game/power-panel.tsx:97-279`; not a map-anchored board. |
| Grid / outage days / generator kW / fuel / reserve hours | yes | yes | no | Seam readout `power-panel.tsx:166-192`; `powerSeamReadout` `src/_astro/src/game/power-plan.ts:119`. |
| Load coverage ("covered 34 of 40 kW") | partial | partial | no | Installed load and "load exceeds generator" warning `power-panel.tsx:189-208`; no covered/uncovered tally. |
| Critical-load list sorted by consequence | no | no | no | No critical-load list component; power assets table is id/keyed `power-panel.tsx:97-120`. |
| Transfer switch state / explanation | yes | yes | no | "The generator makes electricity; the transfer switch moves the load" `power-panel.tsx:212-219`; `backupBadges` `src/_astro/src/game/power-plan.ts:371`. |
| Paused automation by power | yes | partial | no | Paused list `power-panel.tsx:243-255`; `PausedAutomation` `src/_astro/src/game/power-plan.ts:57`. |
| Refuel / report outage verbs | yes | partial | no | Buttons `power-panel.tsx:270-279`; tool names `152-155`. |
| "What if the grid drops now?" dry run | no | no | no | No simulator component; only the static seam readout. |
| Rule catalogue / status / night outcomes | partial | partial | no | `automationStatusSlice`, `ruleCatalogue` `src/_astro/src/game/automation-plan.ts:508`, `673`; rendered in equipment desk `src/_astro/src/components/game/equipment-desk.tsx:407-411`. |
| Automation outcomes (delivered / no-op / power / notice) | partial | partial | no | `AutomationLogOutcome` `src/_astro/src/game/automation-plan.ts:322`; `automationLogEntries` `381`. |
| Carry-over rows and priced deltas | partial | partial | no | `carryoverRows`/`carryoverDelta` `src/_astro/src/game/carryover-plan.ts:168-194`; rendered in finance desk `src/_astro/src/components/game/finance-desk.tsx:892-895`. |
| Infrastructure failure / repair seam | partial | partial | no | Repair quote and service queue `src/_astro/src/game/automation-plan.ts:283`; equipment desk repair card `src/_astro/src/components/game/equipment-desk.tsx:761-783`. |
| Automation NAV (residual, haircut, liabilities) | partial | partial | no | NAV buckets and residual `src/_astro/src/components/game/finance-desk.tsx:1432-1453`; not automation-labelled. |
| In-dialog receipt with Night effect | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no power-specific receipt. |
| AI uptime view with codes | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / units / 360 px | partial | partial | n/a | Native buttons, `PublishedValue` units, `tabular-nums`; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No Uptime board and no simulator.** Power, rules, carry-over and infrastructure health are in three different surfaces (`power-panel.tsx:97-279`, `equipment-desk.tsx:407-411`, `finance-desk.tsx:892-895`); the no-cost "what if the grid drops now?" dry run does not exist.
- **No critical-load list.** There is no per-load "what it protects / covered or not" list sorted by consequence; the asset table is keyed by id (`power-panel.tsx:97-120`).
- **Coverage is a warning, not a tally.** The panel warns when installed load exceeds generator kW (`power-panel.tsx:203-208`) but never prints "covered 34 of 40 kW" with an estimate label.
- **Carry-over has no resume/cancel drawer.** Rows and deltas are finance facts (`carryover-plan.ts:168-194`; `finance-desk.tsx:892-895`); there is no per-order pause reason, revalidation preview or priced sunk-cost cancel.
- **Rule boundaries are read-only.** `ruleCatalogue`/`ruleEditPrefill` exist (`automation-plan.ts:673`, `694`) but no board surface shows threshold bounds, power gates and last/next run together with a set-rule verb.
- **Reserve hours caveat is partial.** "Fuel reserve is an estimate" appears (`power-panel.tsx:336`) but "at current load" is not written beside the hours, so a changed load does not visibly recompute.
- **IDs on the power surface.** Asset rows use `font-mono` ids (`power-panel.tsx:100`).

## Proposed UX

Reuse the Power panel, Equipment desk automation cards, Work Orders desk and Finance NAV; combine them into a single **Uptime board** view on the farmstead map — no new desk.

- **Power strip:** grid up/outage with days remaining, generator kW, reserve hours labelled "at current load (estimate)", critical load kW and a covered/uncovered tally with words and icons.
- **Critical-load list:** each load with kW, what it protects and coverage, sorted by consequence; the "what if the grid drops now?" simulator is a no-cost dry run of the same numbers rendered as a text list of what stops, not only a diagram.
- **Generator card:** rating, fuel, transfer-switch state ("manual transfer" until the asset exists), condition, service date and low-reserve warning; Refuel and Install verbs on the card with capacity/reserve preview.
- **Automation cards:** rule name, condition with bounds, last/next run, power gate and pause reason; use `ruleCatalogue`/`ruleEditPrefill` (`automation-plan.ts:673`, `694`) so a paused rule names power/failed asset/operator/window and links to the fixing action.
- **Carry-over drawer:** reuse `carryoverRows`/`carryoverDelta` (`carryover-plan.ts:168-194`) with age, reason and conditions; a paused order offers Resume (revalidates window/resource/conditions) or Cancel with the sunk cost shown. Paused and cancelled use distinct words and icons; operator pauses never auto-resume.
- **Infrastructure list:** wells, pumps, barns and bins with condition, the blocked seam and one repair quote; a failed asset's repair button states why it cannot run ("needs $400; you have $120" or "parts arrive in 2 days").
- **NAV panel:** automation/sensor capital, residual, forced-liquidation haircut and liabilities, each bucket labelled, reusing the finance breakdown (`finance-desk.tsx:1432-1453`) but tagged so nothing double-counts.
- **Receipt:** reuse the shared receipt (`action-dialog.tsx:492-506`, `1129`) with capacity/reserve after, coverage after, cash posted and the Night effect that will follow.
- **Season report:** uptime, fuel, repairs, protected value (estimate, separate from posted cost) and a no-backup comparison line.
- **Mode fit:** Guided Farm at juice 2 (outage survived at 3); Manual at level 1; AI cockpit at 0–1 with outage notice, automation run, carry-over decision and rejection code.

## Data and server needs

- Publish per-load coverage and an estimate marker; publish reserve hours "at current load" with a recompute hook when load changes.
- Publish rule bounds, power gate and last/next run, plus a no-cost dry-run projection for the simulator.
- Publish carry-over pause reason, conditions, sunk cost and resume conditions; keep operator pauses distinct from weather/resource pauses.
- Publish automation capital, residual, haircut and liabilities as NAV buckets; publish the Night effect of each run.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; asset, rule and outage facts are safe to display.

## Accessibility

Gauges always carry numbers and words: "18 h reserve at current load", "covered 34 of 40 kW". No colour-only covered/uncovered/paused/failed — each carries an icon and a word (the panel already words grid state at `power-panel.tsx:166-176`). Units kW, kWh, hours, litres, dollars with tabular figures. The simulator is a text list of what stops. Reduced motion removes the gauge drain; values are final (`global.css:216`; `juice.ts:11-34`). At 360 px strip, load list and cards stack with no overflow, generator/card actions are 44 px targets, axe-clean on the board and an open refuel dialog, and each gauge's accessible name matches its visible text.

## Player mental model and learnability

- **Prerequisites:** electricity powers machines; outages happen; automation obeys conditions.
- **Likely misconception:** an outage only stops lights, or a saved rule keeps running forever. The critical-load list and pause reasons correct both.
- **First success:** carrying one critical load through a short outage.
- **Teaching order:** read the strip → refuel → survive an outage → install a transfer → set a timer → carry over → repair.
- **Safe practice:** practice mode with a simulated outage and the free simulator; refuels spend money only after the preview.

## Usability risks

- **Reserve assumed infinite** - prevention: hours at current load always shown with a low-reserve state; recovery: refuel or shed one click away.
- **Paused automation blamed on a bug** - prevention: every pause names its cause; recovery: card links to the fixing action.
- **Transfer switch assumed installed** - prevention: card says "manual transfer" until asset exists; recovery: buy/install on the card.
- **Trust risk: coverage treated as a guarantee** - prevention: label "estimated from nameplate kW" and show actual load; recovery: post-outage report compares planned and actual.
- **Repair action disabled with no reason** - prevention: "needs $400; you have $120" or parts delay under the button; recovery: queue shows delay and alternative.
- **Paused order read as cancelled** - prevention: distinct words/icons and a named cause; recovery: drawer offers resume with revalidation or cancel with sunk cost.
- **Reserve hours read as a promise** - prevention: "at current load" beside the hours; recovery: outage report shows burn against plan.

## Emotional experience and pacing

- **Before:** quiet vigilance — a system checked, not feared.
- **During:** controlled urgency when the grid drops, then calm as the reserve holds.
- **After:** relief when nothing stopped; a specific worry when something did.
- **Peak and ending:** an outage survived with every critical load covered is the peak; the season report is the ending. Remove helplessness: every stop has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): strip turns to outage with days and reserve; reduced motion: static strip; sound: one low tone, opt-in.
- **Transfer engages** (level 2): critical-load rows turn covered one by one; reduced motion: rows change at once; sound: single relay click, opt-in.
- **Outage ends** (level 2): grid returns, reserve settles; reduced motion: final values; sound: soft click, opt-in.
- **Repair completes** (level 2): blocked seam reopens, paused order flips to ready; reduced motion: final state; sound: warm mechanical click, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven, given the current seam only reports an active outage?
- How much electrical detail is fun before the board becomes a wiring diagram?
- Does a no-backup control season teach resilience better than a summary line in the recap?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Reserve hours and coverage are visible before an outage night.
- [ ] A missing transfer switch is shown as missing with the enabling action.
- [ ] A paused rule/order names its cause and next enabling tool.
- [ ] Carry-over preserves rules, cancels stale orders with a priced sunk cost.
- [ ] A failed well/barn/bin blocks its function and a repair restores it.
- [ ] Automation capital enters NAV once, with haircuts and liabilities labelled.
- [ ] Coverage estimates are labelled; unpublished values show "unavailable".
- [ ] No raw tool name, engine id or JSON on board/dialog; assets and orders are named.
- [ ] Litres, thresholds and outage days are bounded, unit-labelled and defaulted.
- [ ] An action ends in an in-dialog receipt; a test names it: installing a transfer switch moves critical-load rows from uncovered to covered in the simulator.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules; the UI displays their state.
- Automation assets, Night rule execution and effects are engine authority.
- Scheduler carry-over, resume conditions and stale cancellation are engine authority.
- Infrastructure failure and repair are engine rules; the UI shows the blocked seam.
- Capital residuals, haircuts, liabilities and NAV are engine/scoring authority; the UI displays both bases.
