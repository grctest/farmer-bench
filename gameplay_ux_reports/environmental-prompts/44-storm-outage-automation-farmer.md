# Storm outage and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/44-storm-outage-automation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The power seam already shows grid state, cause, remaining days, generator fuel and kW, reserve hours and paused automation assets, but the load list, the per-night ledger, the recovery receipt, the skip-reason cards and the refuel deal are missing or thin.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/44-storm-outage-automation-farmer.e2e.ts` · 10 expected · 3 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The power card shows grid state, generator kW, fuel in litres and reserve hours | gap holds | gap: the power seam is not published for this run, so no grid state is shown [assertion: Error: expect(locator).toBeVisible() failed] |
| An outage is bounded, and reporting again during it does not extend it | gap holds | gap: the outage day count is a read-only "day(s) remaining" line; nothing states the maximum, and reporting again is not shown to leave it unchanged - results stage 2 confirms a repeat report is refused unless extend, and SOA-07 shows extend can keep the grid down all year [assertion: Error: expect(locator).toBeVisible() failed] |
| A skipped automation names the outage as its reason | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Automation paused by power') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-44-s-55d7c-s-the-outage-as-its-reason-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-44-s-55d7c-s-the-outage-as-its-reason-/error-context.md) |
| Recovery accounts for every litre and resumes the rules in order | gap holds | gap: there is no recovery receipt reconciling litres burned with reserve and listing rules resumed in order; results stage 6 finds no GRID_RESTORED notice, and SOA-02 prices power from a terminal snapshot rather than the season history [assertion: Error: expect(locator).toBeVisible() failed] |
| A compound campaign outage step is visible in the queue | gap holds | gap: no campaign outage step is surfaced in the work queue with the storm step that triggered it - SOA-04 ignores the step declared duration (and collides with a same-day derecho as ALREADY_OUT), while SOA-05 has the power_outage playbook start_generator change no power state [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or rule id appears on a player surface; refuel and outage… | gap holds | gap: automation and machine rows print raw record ids in monospace, and the refuel/outage forms show no cost or reserve-after preview with a receipt; SOA-03 also burns fuel regardless of the load carried [assertion: Error: expect(locator).toBeVisible() failed] |
| Litres and hours are bounded, unit-labelled and defaulted (a safe refuel amount), and… | gap holds | gap: the power seam is not published for this run, so no fuel litres are shown at all [assertion: Error: expect(locator).toBeVisible() failed] |
| Automation rows explain a skip in plain words, and resuming a rule is one… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Automation paused by power') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-44-s-55d7a-on-with-its-result-visible-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-44-s-55d7a-on-with-its-result-visible-/error-context.md) |
| The power panel and refuel dialog have no horizontal overflow at 360 px and pass axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-44-s-d7a8d-erious-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-44-s-d7a8d-erious-critical-violations-/error-context.md) |
| A test names the behaviour: a refuel raises reserve hours by the posted litres,… | gap holds | gap: refuel cannot be posted from the panel without a dialog, the outage day count is not re-readable after a second report, and no rule resume action exists; SOA-03 and SOA-07 mean the reserve and the extension are not what the panel implies, and SOA-01 shows no 365-day continuity comparison exists [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A skipped automation names the outage as its reason` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Automation paused by power') · Expected: visible · Timeout: 20000ms.
- **New truth** - `Automation rows explain a skip in plain words, and resuming a rule is one…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Automation paused by power') · Expected: visible · Timeout: 20000ms.
- **New truth** - `The power panel and refuel dialog have no horizontal overflow at 360 px and pass axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.

<!-- test-run-evidence:end -->

## What the prompt asks for

- One power card: grid up or down, cause, outage day count against its maximum, generator kW against load, fuel in litres and reserve hours.
- An honest outage report, bounded by the engine maximum, with no silent extension from reporting again.
- Fuel that matters: the generator burns fuel each night and keeps the critical load on.
- Automation that yields safely: rules skip when the grid is down and say why in plain words.
- Compound storms that add real outage steps, not a notice.
- A clean recovery: power returns, rules resume in order, every litre accounted.
- A morning receipt per night - fuel burned, loads carried, rules skipped and completed.
- Learn continuity: the season recap prices protected value against fuel and losses.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid state, cause and remaining days | yes | yes | partial | The power card prints `Grid up` / `Grid DOWN`, the cause badge and `N day(s) remaining` (`power-panel.tsx:159-172`); the seam is projected at `observe-views.ts:2916-2934` |
| Generator kW against load | yes | yes | partial | Generator capacity, automation load and an over-load warning are in the card (`power-panel.tsx:173-202`); values come from `protocol.ts:2039-2065` |
| Fuel in litres and reserve hours | yes | yes | partial | `Generator fuel (engine)` and `Reserve at this load` with the estimate-tagged gauge (`power-panel.tsx:173-229`; `power-plan.ts:130-152`) |
| Outage bounded and not extendable by re-reporting | partial | yes | partial | The engine takes `min(MAX_OUTAGE_DAYS, max(priorRemaining, days))` (`power-system.ts:296-306`, max 30 at `:115`); the banner never states the bound, though `report_grid_outage` describes it (`operations.ts:901-965`) |
| Load list with critical tags | no | no | no | Only automation assets appear (`power-panel.tsx:230-249`); pumps, ventilation, milking and cold store are not listed as loads |
| Automation skip with a plain reason | partial | partial | partial | Skip reasons are written to notices as `power_unavailable` sentences (`automation.ts:586-607,713-724,767-778`); asset rows show `did not run · <reason>` (`equipment-desk.tsx:2231-2233`) |
| Night ledger | partial | partial | partial | `lastNight` executions are projected (`observe-views.ts:2779-2791`) and notices listed (`equipment-desk.tsx:367`), with no per-night fuel table or entity links |
| Recovery receipt | no | no | no | No surface reconciles litres burned, rules resumed and losses after grid return |
| Compound campaign step in the queue | partial | partial | partial | Campaign events reach the Disaster desk (`disaster-desk.tsx:66-155`); the outage step does not reach the power card |
| Season continuity summary | no | no | no | The recap weather block has rain, regime and heat dome only (`season-recap.ts:355-415`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- No load list. The seam publishes only `installedAutomationLoadKw` and paused automation assets (`observe-views.ts:2928-2933`); the cold store, pumps and milking have no critical tag or carried/not-carried state.
- No bounded-window statement before reporting. The banner shows days remaining but never `maximum 30 days`; a player can think reporting again buys more time. The engine explicitly refuses to extend without `extend=true` (`power-system.ts:296-306`).
- No refuel deal. `refuel_generator` opens the generic form; it has no dry run (`infrastructure.ts:759-846`), so `action-dialog.tsx:467-473` shows "no preview". Litres are not bounded by tank capacity in the schema (`infrastructure.ts:764-775`), there is no stepper default, and the reserve after is not shown beside the price.
- No price line in the card: refuel cost is posted by `fuelDeliveryCostCents` (`infrastructure.ts:790`) but the card's Refuel button carries no amount (`power-panel.tsx:250-263`).
- No morning receipt. `lastAutomationNight` carries executions (`observe-views.ts:2779-2791`) but no fuel burned per night, no carried-load summary and no per-entity links.
- No recovery view. Rules are not disabled by a skip, so they simply run again when power returns (`automation.ts:713-724`); nothing tells the player that, or in what order they resume.
- The skip reason is a notice sentence or a lowercase token (`equipment-desk.tsx:2233`), not a state chip that expands into plain words; `language.ts` has no code for the skip path.
- Fuel reserve on the card is estimated from machine records (`power-panel.tsx:354-360`) while the authoritative generator figure is in the seam - two fuel numbers on one screen.
- The empty state is `No power, fuel, generator, backup or outage records reported` (`power-panel.tsx:319-322`), not the prompt's standby sentence with reserve.
- Outages from storms never appear in the Weather strip (`weather-strip.tsx:95-159`), so the cause is only visible inside the Equipment desk.

## Proposed UX

- Promote the power card to the **top of the Equipment desk**, titled `Power`, with one status line and three blocks - `Grid`, `Generator`, `Tonight's loads` - and a single `Storm standby` chip when an outage is open.
- **Grid block:** `Grid DOWN · caused by derecho · day 2 of 30` with a small progress meter, plus the sentence `Reporting again does not extend this outage` and a `Report outage` verb. When up: `Grid up · no outage`.
- **Generator block:** a two-column readout `Generator 20 kW · Load 11 kW` (load bar with an over-capacity warning), `Fuel 74 L`, `Reserve 36 h (~1.5 nights)` tagged `estimate`, and `Refuel` with `~ $182` beside it. The refuel dialog shows a bounded stepper (tank capacity as max, default to a safe top-up), price per litre, total cost and `reserve after`, then a receipt `+40 L posted · reserve 36 h -> 72 h`.
- **Tonight's loads:** one compact row per system - `Cold store · critical · carried`, `Milking · critical · carried`, `Irrigation pump · critical · NOT carried - 4 kW over generator`. Carried is a check, not-carried is a warning with the deficit; this is the list the prompt's fantasy hangs on.
- **Automation rows:** each rule row gets a chip `running`, `skipped`, or `paused`; expanding a skipped chip prints `Skipped: no grid power. It will run again when power returns.` with a link to the power card - never a code.
- **Night ledger** in the card, one line per night: `Night 42 · fuel 6.4 L · 4 rules ran · 2 skipped · 1 load shed`, expandable to the skipped rules and the affected orders.
- **Recovery receipt** on grid return: `Power back day 44 · 19.2 L burned · 6 rules resumed · cold store kept · milking lost 1 night`, with losses attributed and every litre summed against the fuel gauge.
- **Empty state:** `The grid is up and every rule is running. The generator waits on standby with its reserve shown.`
- **Progressive disclosure:** grid and generator first; loads after the first outage; ledger and receipt after the first carried night; continuity in the recap later.

## Data and server needs

- Publish a load list with a critical tag and a carried flag per system, derived from the same power gate the automation uses (`automation.ts:713-724`); today the seam carries only automation kW (`protocol.ts:2043-2056`).
- Publish `maxOutageDays` with `outageDaysRemaining` so `day N of 30` is server truth, not a client constant.
- Publish per-night fuel burn, carried loads, skipped rules and shed loads - `lastAutomationNight` holds executions only (`observe-views.ts:2779-2791`).
- Publish a recovery record: grid-return day, litres burned, rules resumed, losses by entity.
- Give `refuel_generator` a dry-run branch returning cost, tank capacity and reserve after, or add structured fields to its result (`infrastructure.ts:759-846`); bound `litres` by tank capacity in the schema.
- Expose the outage in the Weather strip's hazard chips so the cause is legible outside the desk.

## Accessibility

- Keyboard path: outage banner -> generator block -> loads -> automation rows -> night ledger; the refuel dialog traps focus, stepper takes arrow keys, Enter does not submit, Escape returns focus to the generator block.
- Outage state is icon, text and pattern (`Grid DOWN`), never a red banner alone; no flashing during a storm.
- Litres and hours are always unit-labelled with tabular figures; reserve hours carry an `estimate` tag and are visually distinct from posted fuel.
- Plain copy on first use: `grid`, `reserve`, `load`, `shed`, `skip`.
- At 360 px load rows and automation chips stack with no horizontal overflow, and each chip is at least 44 px tall with an accessible name matching its words; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** some farm systems need electricity, and a generator burns fuel to make it.
- **Likely misconception:** "An outage only means the lights." The load list exists to show that pumps, ventilation, milking and the cold store share one wire and one kW budget.
- **First success:** surviving one night with the critical loads carried and the ledger explaining the fuel.
- **Teaching order:** grid state -> loads -> generator -> fuel and reserve -> automation skip -> recovery.
- **Safe practice:** a practice outage on a short night, with the reserve shown and rules resumable.

## Usability risks

- **The reserve is assumed infinite** - prevention: hours at the current load sit on the generator block; recovery: refuel is one action away with its price.
- **Reporting again is thought to help** - prevention: `day N of 30` plus the no-extension sentence; recovery: the day count never moves backwards.
- **A skipped rule is blamed on a bug** - prevention: the chip says `skipped: no grid power`; recovery: the chip links to the power card.
- **Litres and hours are confused** - prevention: both are labelled with their units and their relationship; recovery: the night ledger shows litres burned against hours carried.
- **A missing fuel reading reads as empty** - prevention: `Fuel unavailable` with a reason and an unknown reserve gauge rather than zero; recovery: the generator check fills the reading.
- **The refuel dialog traps the player mid-storm** - prevention: Escape and Cancel close it before the cost posts, focus returns; recovery: the ledger records anything that did post.

## Emotional experience and pacing

- **Before:** quiet confidence in the system and the generator.
- **During:** alertness as the reserve drains and rules drop away one by one.
- **After:** relief when the grid returns with the critical loads intact, or urgency when something was lost.
- **Peak and ending:** the peak is dawn with the cold store still running; the ending is the recovery receipt. Remove vague dread - every night has a ledger.

## Juice and feedback moments

- **The grid drops** (level 2): the card turns to outage with cause and day count and the generator block wakes; reduced motion: static state change; sound: one low tone, opt-in.
- **The generator carries the night** (level 2): the reserve gauge steps down calmly and each carried load keeps its check; reduced motion: static values; sound: a quiet hum, opt-in.
- **Power returns** (level 3): the banner clears, rules resume in order and the reserve settles; reduced motion: final states; sound: one soft click, opt-in.

## Open questions

- Should outages be random, seasonal or story-driven, and how much warning should the player get?
- How much electrical detail is fun before the load list becomes a spreadsheet?
- Can the player choose which loads are critical, or is that an engine policy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The power card shows grid state, generator kW, fuel in litres and reserve hours.
- [ ] An outage is bounded on screen, and reporting again during it does not extend it.
- [ ] A skipped automation names the outage as its reason in plain words.
- [ ] Recovery accounts for every litre and lists the rules that resumed.
- [ ] A compound campaign outage step is visible on the power card.
- [ ] No raw tool name, JSON or rule id appears on a player surface; refuel and outage reports show the deal - cost, reserve after, bounded window - before commitment and each ends in a receipt.
- [ ] Litres and hours are bounded, unit-labelled and defaulted (a safe refuel amount), and an unpublished fuel reading is "unavailable", never zero.
- [ ] Resuming or re-running a rule is one keyboard-reachable action whose result is visible.
- [ ] The power card and refuel dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a refuel raises reserve hours by the posted litres, reporting again during an outage leaves the day count unchanged, and a skipped rule runs again after recovery.

## Core dependencies (out of scope)

- The outage model, its maximum length, fuel burn, generator capacity and power availability are engine-owned; the UI displays them.
- Automation execution and skip behaviour are engine rules; the UI explains them and never claims a rule ran when it did not.
- Compound-disaster campaigns and incident playbooks are engine content; the UI shows the steps the campaign actually produces.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
