# Storm outage and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/44-storm-outage-automation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree has a genuine Power panel: grid up/down with cause and outage days remaining, generator fuel in L and capacity in kW, automation load in kW, reserve hours, transfer-switch state, an estimated "nights of backup" gauge, a paused-automation list, and Refuel / Report outage buttons (`src/_astro/src/components/game/power-panel.tsx:130-285`). The server publishes all of it in `InfrastructurePowerView` (`src/_elysia/app/src/protocol.ts:2209-2228`), and a "Last night automation" recap shows whether each rule ran and the engine's reason (`src/_astro/src/components/game/day-recap-dialog.tsx:88-130`). Missing are the refuel deal (litres, price, total, reserve after), a bounded cause select for the outage report, a per-night fuel/loads ledger, a recovery receipt, compound-campaign steps, and plain-language skip chips on the automation rows themselves.

## What the prompt asks for

- One power card: grid state, cause, outage day count against its maximum, generator kW vs load, fuel in litres and reserve hours.
- An honest outage report bounded by the engine maximum; reporting again must not silently extend it.
- Fuel that burns each night and visibly carries the critical loads.
- Standing automation rules that skip with a plain reason and resume in order after recovery.
- Compound storms that add real outage steps to the queue.
- A morning receipt accounting for every litre and the rules that ran or skipped.
- A night ledger table of fuel burned, completed tasks and skipped tasks with entity links.
- Build-free controls: a bounded litres stepper with price, total and live reserve after; a cause select plus optional note for outage reports.
- Pickers and chips: rule state as running / skipped / paused with a sentence, never a code or bare icon.
- Accessibility: keyboard path banner → generator → automation → ledger, focus-trapped refuel dialog, Escape and focus return, 44 px chips, 360 px no overflow, axe-clean.
- Empty state: grid up, all rules running, generator on standby.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid state + cause + days remaining | yes | partial | partial | `Grid up/DOWN`, cause badge and `${n} day(s) remaining` (`power-panel.tsx:162-177`) |
| Generator kW vs automation load | yes | partial | partial | kW, load kW and an overload warning when load exceeds generator (`power-panel.tsx:179-210`) |
| Fuel in litres + reserve hours | yes | partial | partial | Generator fuel L and `PublishedValue` reserve hours (`power-panel.tsx:180-193`) |
| Estimated nights of backup | yes | no | no | `MetricGauge` labelled "Backup reserve" with `estimate` and a low-reserve target (`power-panel.tsx:216-241`) |
| Paused automation with reason | partial | partial | partial | Badges list paused assets and kW; a sentence explains a skipped load, not a rule (`power-panel.tsx:242-261`) |
| Last-night rule executions with reason | partial | no | partial | "Last night automation" shows ran / did not run plus reason (`day-recap-dialog.tsx:88-130`) |
| Nightly farm log of notices | partial | no | partial | Equipment desk lists up to 12 automation/power/generator notices (`equipment-desk.tsx:2587-2643`) |
| Refuel deal (litres, price, total, reserve after) | no | partial | no | Generic `refuel` form bounds litres with quick values; no price or reserve-after (`action-fields.ts:1069-1080`) |
| Outage report cause select + bounded window | no | no | no | Button opens a generic form; no cause select or explicit max-day note (`power-panel.tsx:273-281`) |
| Per-night fuel / loads ledger | no | no | no | No per-night table exists; notices are generic (`day-recap-dialog.tsx:54-69`) |
| Recovery receipt | no | no | no | No grid-return receipt; generic receipt stage only (`action-dialog.tsx:1043-1082`) |
| Compound campaign step in queue | no | no | no | Disaster desk shows campaign ids on events, not outage steps (`disaster-desk.tsx:67-86`) |
| Critical load tags | partial | partial | partial | Installed power and automation load shown; no pump/ventilation/milking/cold-store list (`power-panel.tsx:351-368`) |
| Empty state | yes | no | no | "No power, fuel, generator, backup or outage records reported." (`power-panel.tsx:339-342`) |

## Gaps

- **No refuel deal.** The button opens a tool whose generic form bounds litres but shows no price, total cost or reserve-hours-after, and the form is configured as `refuel`, not the generator-specific verb the panel looks for (`power-panel.tsx:151-153`; `action-fields.ts:1069-1080`).
- **No outage report bounds.** The panel offers "Report outage" but nothing states the engine maximum, shows remaining days, or explains that reporting again does not extend it (`power-panel.tsx:273-281`).
- **No per-night ledger.** The day recap shows finance close only, and the equipment desk shows notices, not fuel burned, loads carried and tasks skipped per night (`day-recap-dialog.tsx:54-69`; `equipment-desk.tsx:2587-2643`).
- **No recovery receipt.** There is no grid-return moment with fuel used, rules resumed and anything lost; the action dialog's generic receipt has no outage lines (`action-dialog.tsx:1043-1082`).
- **Skip reasons live in a different view.** The power panel's paused list names assets and kW, while the plain "did not run - reason" line is in the day recap, not on the automation rows where the player decides (`power-panel.tsx:242-261`; `day-recap-dialog.tsx:110-130`).
- **No critical-load list.** The four systems the prompt names (pumps, ventilation, milking, cold store) are not projected as a carried/not-carried list.
- **No campaign steps.** Disaster events carry `campaignId`, but no outage step appears in the plan queue (`disaster-desk.tsx:86`; `work-orders-desk.tsx:23`).
- **Raw ids leak.** Asset rows and paused badges print ids in monospace (`power-panel.tsx:100-101`, `:253`).
- **Weekend-trap risk:** the refuel action is offered only when available, but no disabled reason is shown for an unavailable generator refuel (`power-panel.tsx:151-153`).

## Proposed UX

- **Power panel as the single outage card.** Keep the grid banner, cause badge, days remaining, kW vs load, fuel, reserve-hours gauge and paused list exactly where they are (`power-panel.tsx:130-285`). Add a one-line "critical loads carried: N of M" using a new load list only if the engine publishes one; otherwise say it is not published.
- **Automation list on the same panel.** Reuse the **automation status** rows so each rule shows a state chip - running / skipped / paused - that expands to a sentence ("skipped: no grid power, resumes when power returns"). The reason text already exists in `AutomationDeskView.lastNight.executions` and the day recap (`day-recap-dialog.tsx:110-130`); surface it here and link to the power card.
- **Refuel flow through the action dialog.** Reuse the **action dialog** with a litres stepper (tank capacity as max, safe default, quick values), price per litre and total on one row, and reserve hours after shown live as an estimate. The receipt stage keeps litres posted, reserve recalculated and the cost line (`action-dialog.tsx:115`, `:1043-1082`).
- **Outage report through the action dialog.** A short select of known causes plus an optional note; the Review block states the bounded window, remaining days, and that reporting again does not extend it. The receipt shows the day count unchanged with that reason.
- **Night ledger as a table in the Power panel.** One row per night: fuel burned (L), loads carried, rules completed, rules skipped, with links to affected entities. Mark reserve hours as an estimate; an unpublished fuel reading is "Fuel unavailable", not zero (`game-ui.tsx:213`).
- **Recovery receipt.** A stage on the Power panel: grid return time, fuel used, rules resumed in order and anything lost, with Done returning to the card.
- **Campaign steps in the plan queue.** If a compound campaign publishes outage steps, show each as a queued step with the storm that triggered it; otherwise show "No campaign steps published."
- **Empty state.** Existing copy is already correct; extend it to "every rule is running" when the automation slice supports it (`power-panel.tsx:339-342`).

## Data and server needs

- A per-night ledger: fuel burned in L, loads carried with critical tags, rules completed and rules skipped with reasons; currently only generic notices and a last-night execution list are published (`day-recap-dialog.tsx:88-130`).
- A bounded outage state with maximum length and a cause vocabulary; `outageDaysRemaining` is published but the maximum and cause options are not (`protocol.ts:2209-2228`).
- Refuel quote: price per litre, total cost and reserve-hours-after as an estimate.
- Grid-return receipt rows and rule-resume order.
- Critical-load definitions and carried/not-carried state, if the engine models them.
- Redaction/privacy: worker and asset identities stay behind the desk; show asset kind and load, not raw ids (`power-panel.tsx:100-101`).

## Accessibility

- Keyboard path: Power panel → generator → automation rows → night ledger, with a focus-trapped refuel dialog; Escape closes before the cost posts and focus returns to the generator card (`action-dialog.tsx:264-285`).
- Outage state is icon + text + pattern, never a red banner alone; no flashing during a storm.
- Fuel in litres and reserve in hours, both labelled; estimates tagged and visually distinct from posted fuel (`game-ui.tsx:233`).
- Reduced motion: the reserve gauge steps between values instead of animating a drain; rule chips update without motion.
- Plain copy for grid, reserve, load and skip on first use; chip accessible names match visible words ("skipped: no grid power").
- At 360 px the load list and automation rows stack with no horizontal overflow, each chip at least 44 px tall, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** some farm systems need electricity; a generator burns fuel to make it.
- **Likely misconception:** "An outage only means the lights." The load list shows that pumps, ventilation, milking and the cold store share the wire.
- **First success:** surviving one night with critical loads carried and a ledger explaining the fuel.
- **Teaching order:** grid state → load list → generator → fuel/reserve → automation skip → recovery.
- **Safe practice:** a short practice outage with the reserve shown and rules resumable.

## Usability risks

- **Reserve assumed infinite** - prevention: hours at current load always visible; recovery: refuel is one action away.
- **Reporting again thought to help** - prevention: banner states the outage is bounded and shows remaining days; recovery: day count never moves backwards.
- **Paused rule blamed on a bug** - prevention: chip says "skipped: no grid power"; recovery: card links to the power panel.
- **Litres confused with hours** - prevention: both unit-labelled with their relationship; recovery: night ledger shows litres burned against hours carried.
- **Missing fuel reading read as empty** - prevention: "Fuel unavailable" and an unknown reserve state; recovery: generator check order fills it.
- **Trust risk: reserve hours read as exact** - prevention: tag it an estimate at the current load; recovery: morning ledger states the load actually used.
- **Refuel dialog traps the player mid-storm** - prevention: Escape and Cancel close before cost posts with focus returned; recovery: ledger records anything that did post.

## Emotional experience and pacing

- **Before:** quiet confidence in the system and generator.
- **During:** alertness as reserve drains and rules drop away in order.
- **After:** relief when the grid returns with critical loads intact, or urgency when something was lost.
- **Peak and ending:** dawn with the cold store still running; the recovery receipt. Remove vague dread — every night has a ledger.

## Juice and feedback moments

- **The grid drops** (level 2): banner turns to outage with cause and day count, generator card wakes; reduced motion: static state change; sound: one low tone, opt-in.
- **Generator carries the night** (level 2): reserve gauge steps down calmly and carried loads keep their check; reduced motion: static values; sound: quiet hum, opt-in.
- **Power returns** (level 3): banner clears, rules resume in order, reserve settles; reduced motion: final states; sound: one soft click, opt-in.

## Open questions

- Should outages be random, seasonal or story-driven, and how much warning is fair?
- How much electrical detail is fun before the load list becomes a spreadsheet?
- Can the player choose which loads are critical, or is that an engine policy?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Power card shows grid state, generator kW, fuel in litres and reserve hours.
- [ ] An outage is bounded and reporting again leaves the day count unchanged.
- [ ] A skipped automation names the outage as its reason.
- [ ] Recovery accounts for every litre and resumes rules in order.
- [ ] A compound campaign outage step is visible in the queue.
- [ ] Refuel and report show cost/reserve/bounded window before commitment and end in receipts.
- [ ] Litres and hours are bounded, unit-labelled and defaulted; missing fuel is "unavailable", never zero.
- [ ] Automation rows explain a skip in plain words; resuming is one keyboard-reachable action.
- [ ] Power panel and refuel dialog have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: refuel raises reserve by the posted litres, re-reporting leaves days unchanged, and a rule resumes after recovery.

## Core dependencies (out of scope)

- Outage model, maximum length, fuel burn, generator capacity and power availability are engine-owned; the UI displays them.
- Automation execution and skip behaviour are engine rules; the UI explains them and never claims a rule ran when it did not.
- Compound-disaster campaigns and incident playbooks are engine content; the UI shows only the steps produced.
- Publishing a night ledger, refuel quote, cause vocabulary and critical-load state is engine/observation work.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
