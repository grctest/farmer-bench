# Mud trafficability and machine wear - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Field fit is published with its reason, the work window refuses untrafficable ground, and the engine prices mud wear and fuel, but the reading's age, the job preview, the wear attribution and the stuck-risk band have no surface.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/47-mud-trafficability-machine-wear-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Trafficability shows moisture, frozen state and a reason, with the reading's age | gap holds | gap: the field card has no frozen flag with a temperature and stamps no age for the reading; frozen only appears inside the reason string when it happens to be the cause - MT-03 has several trafficability authorities and rejection vocabularies, and MT-01 lets the scheduler read a cached verdict [assertion: Error: expect(locator).toBeVisible() failed] |
| A blocked job names the block and the next step instead of silently waiting | gap holds | gap: no work-order queue chip names a field-fit block or points at the next fit window; a blocked order is simply not shown - MT-02 has saturated ground taxed (2.5x wear, +15% fuel) rather than paused, and MT-01 lets the cached verdict differ from live soil [assertion: Error: expect(locator).toBeVisible() failed] |
| The job receipt shows wear and fuel for muddy or frozen work | gap holds | gap: there is no per-job receipt with wear added and litres burned; machine wear and fuel live on a separate desk with no link to a pass - MT-04 books 1x weather wear in cash while condition wears 2.5x, and MT-08 publishes no per-order multipliers [assertion: Error: expect(locator).toBeVisible() failed] |
| The work window closes when the field is unfit | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-47-m-40372-es-when-the-field-is-unfit-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-47-m-40372-es-when-the-field-is-unfit-/error-context.md) |
| The next fit window is labeled as an estimate | gap holds | gap: no next fit window is shown anywhere, so it is neither estimated nor dated; results stage 1 notes there is no projected trafficability from the forecast, and MT-01 makes any estimate less reliable than live soil [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field/machine id appears on a player surface; the preview… | gap holds | gap: field rows print raw field ids in monospace, and there is no job preview showing estimated wear, litres and stuck risk before commitment; MT-08 also keeps mud hours and weather wear delta off the machine row [assertion: Error: expect(locator).toBeVisible() failed] |
| Moisture, wear and fuel are unit-labelled, the reading's age is stamped, and an unknown… | gap holds | gap: no reading age is stamped, and an absent moisture or wear value is omitted rather than shown as "unavailable" - MT-08 keeps mud hours and applied multipliers unpublished, and MT-03 splits one physical condition across several codes [assertion: Error: expect(locator).toBeVisible() failed] |
| A blocked field or machine is a disabled option with a visible reason, and no default… | gap holds | gap: there is no field or machine picker for a job, so nothing is listed disabled with a fit reason; MT-03 means the same field can answer differently by entry point [assertion: Error: expect(locator).toBeVisible() failed] |
| The trafficability card and preview have no horizontal overflow at 360 px and pass axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-47-m-6d085-erious-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-47-m-6d085-erious-critical-violations-/error-context.md) |
| A test names the behaviour: a saturated field blocks scheduling with its reason, and a… | gap holds | gap: no scheduling action reads field fit, so a saturated field cannot block a job, and no forced-job receipt posts wear or fuel - MT-02 taxes saturated ground instead of pausing it, and MT-04 posts cash wear on a different basis from condition wear [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The work window closes when the field is unfit` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.
- **New truth** - `The trafficability card and preview have no horizontal overflow at 360 px and pass axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.

<!-- test-run-evidence:end -->

## What the prompt asks for

- The field's answer: soil moisture, frozen state, trafficability and the specific reason when blocked.
- The block made real: saturated or frozen ground actually stops fieldwork rather than warning about it.
- The work window reflecting field fitness, not just weather.
- An honest scheduler that refuses or reschedules blocked work instead of pretending it ran.
- The risk priced: muddy or frozen work adds wear and fuel, and the preview shows both.
- A felt consequence: pushing through causes breakdowns, delays and repair costs.
- Patience learned: the season summary compares waiting with forcing.
- Trafficability with a unit, a frozen flag, a verdict and the age of the reading.
- A map with a text summary, and pickers that list blocked fields with their reason instead of omitting them.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field fit with moisture and reason | partial | partial | partial | The field board shows a `trafficable` / `not trafficable` badge, the reason, and a soil-water gauge against field capacity (`field-desk.tsx:1197-1326`); the engine verdict is `soilTrafficabilityReason` (`soil.ts:463-473`) |
| Frozen state as its own flag | partial | partial | partial | The reason string can be `frozen` (`soil.ts:465`), rendered as free text (`field-desk.tsx:1295-1299`); there is no separate frozen chip or temperature |
| Reading age stamped | no | no | no | Nothing publishes or prints when the moisture reading was taken |
| Block stops fieldwork | yes | yes | partial | The work window gates on trafficability (`field-work.ts:185-230`); `trafficOverride:true` is the deliberate escape hatch (`field-work.ts:295,650`) |
| Work window reflects field fit | yes | yes | partial | The Weather strip prints `harvest: closed - ground too wet` for the `TRAFFICABILITY` code (`weather-strip.tsx:22-35,143-158`) |
| Scheduler refuses or reschedules | partial | partial | partial | Orders pause with `field not trafficable` (`observe-views.ts:2476`); the Work Orders desk prints `order.pausedReason` raw (`work-orders-desk.tsx:137`) with an auto-cancel countdown (`:384-437`) |
| Estimated wear, fuel and stuck risk before a job | no | no | no | The action dialog previews only when the tool supports a dry run (`action-dialog.tsx:467-473`); plant and harvest do not (`field-work.ts:295,650` schemas) |
| Machine wear and fuel visible | partial | partial | partial | The machine dossier shows condition and fuel (`equipment-desk.tsx:1232-1297`); `mudWorkHours` is published (`observe-views.ts:2827`) and never read |
| Breakdown attributed to mud | partial | partial | partial | Repair quotes are listed (`equipment-desk.tsx:721-737`); no receipt names mud or forced work as the cause |
| Season wait-versus-force comparison | no | no | no | The recap has no machinery or traffic section (`season-recap.ts:761-773`) |
| Map with text equivalent | partial | partial | partial | The farm board draws field blocks without a wet overlay (`farm-board.tsx:479-556`); the field board is already a text equivalent (`field-desk.tsx:1210-1319`) |
| Blocked field listed in the picker, not omitted | partial | partial | partial | Field pickers come from context fields (`entity-options.ts`); disabled reasons ride `action.reason` (`equipment-desk.tsx:228-230`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The field-fit block is text-heavy and indistinguishable from a generic weather line: no frozen/temperature chip, no reading timestamp and no next-fit hint (`field-desk.tsx:1197-1326`).
- `trafficOverride` is hidden in tool prose (`field-work.ts:295,650`); the dialog never explains the priced consequence of forcing, so the escape hatch reads as a free bypass.
- No job preview. Wear and fuel multipliers (`machinery.ts:197-263`) are applied inside the Night settlement, and nothing on screen estimates them before the order is placed.
- `mudWorkHours` accumulates per machine (`machinery.ts:333-336`) and is published (`observe-views.ts:2827`) but never shown; a machine "looks" the same after ten muddy hours.
- A paused order shows an engine phrase, not a sentence plus a next step; the work-orders row has the countdown but no `next fit window` or link to the field.
- No stuck-risk band and no breakdown card: a breakdown appears as a repair quote, not a named consequence of a wet pass.
- No season comparison; the recap has no patience line (`season-recap.ts:761-773`).
- No `wear unavailable` state: a machine with no wear reading would render as a missing gauge rather than an explicit reason.
- No preview of the next fit window; the weather strip only gives today's verdict (`weather-strip.tsx:155-158`).

## Proposed UX

- Extend the **trafficability block** on the field card to one compact row: `Soil 78 mm / 102 mm · WFPS 0.79`, a chip `Frozen` or `Saturated` or `Fit`, the verdict sentence, and `Reading day 141 · Re-check` so age is visible and fresh check is one verb.
- **Field-fit dialog** opened from a queue order or a field: `Elm field - saturated`, the reason in plain words, `Working now would rut the soil and wear the machine`, and the next fit window as `Estimate: dry by day 143 (band 2 days)` or `Next fit window unavailable - no dry-day estimate`.
- **Job preview** before Schedule: a bounded block with `Wear +3.1%` (bar), `Fuel +4.2 L`, `Stuck risk: moderate` and `Next window: day 143`, each tagged `estimate`; when the field is blocked the Schedule button stays visible but disabled with the reason on it, and `Force this pass` is a second, separate destructive-styled verb with its own preview `Wear x2.5 · fuel +15% · forced x1.5`.
- **Queue chips:** `ready`, `blocked - field fit`, `blocked - machine`, `waiting for window`, each expanding to the reason and the next step; a blocked order stays in the queue with a link to its field.
- **Machine card:** add `Mud hours 14.2 · last job +2.4% wear` under the condition bar, sourced from `mudWorkHours`, and a `wear unavailable - no reading` state.
- **Breakdown card** when a machine goes down on a muddy pass: `Tractor 1 broke down · 14.2 mud hours · repair quote $1,180 · 2 orders blocked`, with `Repair` and the unblocked list.
- **Season line** in the recap: `Waiting: 6 jobs held, 1 day average. Forcing: 4 passes, 2 breakdowns, $2,340 repairs.`
- **Empty state:** `Every field is fit and every machine is ready. Push the queue while the ground is good.`

## Data and server needs

- Publish the trafficability reading with its timestamp (`asOfDay`), the frozen flag and temperature, WFPS and plant-available fraction - `trafficable` and `trafficabilityReason` reach the desk today (`field-desk.tsx:1178-1183`) but no age.
- Publish a next-fit estimate with a band and its basis from the weather engine, or an explicit unavailable reason.
- Publish a job preview for field work: estimated wear points, litres, stuck-risk band and the multipliers in force - the multipliers exist in `machinery.ts:197-263` but only settle at Night.
- Expose `mudWorkHours` and the last job's wear contribution on the machine card; they are already in the infrastructure slice (`observe-views.ts:2827`).
- Give the queue order a structured block (`field fit`, `machine state`, `next window`) rather than a prose `pausedReason` (`observe-views.ts:2476`).
- Publish breakdown attribution (cause, mud hours, blocked orders) for the receipt, and season wait/force counters for the recap.

## Accessibility

- Keyboard path: field card -> machine card -> Preview -> Schedule, with focus restored to the order on close.
- Wet, frozen and fit are icon, text and pattern, never colour alone; the farm map has the field board as its text equivalent.
- Moisture, wear, fuel and time carry units and tabular figures; estimates are tagged; the reading's age is always in the same line as the value.
- Reduced motion: the wear bar snaps to its new value with a short highlight.
- Plain copy on first use: `trafficability`, `wear`, `stuck risk`, `WFPS`.
- Escape returns to the queue with focus on the order, the Confirm names the field and machine, and a blocked Confirm announces its reason.
- At 360 px the trafficability card and preview stack with no horizontal overflow, and the map's text summary matches the shaded areas; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** wet soil is weak, heavy machines sink, and working wet ground damages both soil and equipment.
- **Likely misconception:** "A big machine can always get through." The preview exists to show the wear and stuck risk behind that assumption - and frozen ground is not automatically good either, since tillage can be blocked.
- **First success:** postponing one job and seeing the machine stay healthy and the field stay clean.
- **Teaching order:** field fit -> work window -> scheduling -> wear and fuel -> consequence.
- **Safe practice:** a practice field that dries in a day, with the preview and no permanent fleet damage.

## Usability risks

- **A stale reading is treated as current** - prevention: the age is stamped and re-check is one action; recovery: the receipt shows the conditions actually used.
- **Wear creeps up unnoticed** - prevention: the machine card shows mud hours and the last job's contribution; recovery: the repair quote shows what is left.
- **A breakdown is blamed on bad luck** - prevention: the receipt names the wear and the mud; recovery: the history shows the pattern.
- **The next fit window is trusted as certain** - prevention: estimate styling and a band; recovery: the morning check is the settled answer.
- **A machine with no wear reading reads as pristine** - prevention: `wear unavailable` with its reason and a degraded `unknown` stuck risk; recovery: a machine check fills it.
- **A blocked order looks like a lost order** - prevention: the chip says `blocked by field fit` with the next window; recovery: it stays in the queue and resumes.

## Emotional experience and pacing

- **Before:** eagerness to get into the field and clear the queue.
- **During:** the friction of waiting - and the temptation to force it.
- **After:** satisfaction after a clean job, or a wince at a rut and a repair bill.
- **Peak and ending:** the peak is the field turning fit and the queue moving without a breakdown; the ending is the fleet's condition at season close. Remove fiddly anger - a block always explains itself.

## Juice and feedback moments

- **Field fit flips to workable** (level 2): the trafficability card turns to fit and the queue chips wake; reduced motion: static change; sound: one soft ground-release tone, opt-in.
- **Wear posts after a job** (level 1): the machine bar ticks to the new value with the receipt line; reduced motion: final value; sound: none.
- **A machine breaks down** (level 2): the tile gets a down badge and the blocked order is named; reduced motion: static badge; sound: one low mechanical note, opt-in.

## Open questions

- How long will a player wait before patience feels like nothing to do?
- Should forcing a wet job be allowed at all, or only previewed and refused?
- How much wear should be visible before it becomes a breakdown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Trafficability shows moisture, frozen state and a reason, with the reading's age.
- [ ] A blocked job names the block and the next step instead of silently waiting.
- [ ] The job receipt shows wear and fuel for muddy or frozen work.
- [ ] The work window closes when the field is unfit.
- [ ] The next fit window is labelled as an estimate.
- [ ] No raw tool name, JSON or field/machine id appears on a player surface; the preview shows wear, fuel and stuck risk before commitment and the receipt reports them after.
- [ ] Moisture, wear and fuel are unit-labelled, the reading's age is stamped, and an unknown value is "unavailable", never zero wear or zero moisture.
- [ ] A blocked field or machine is a disabled option with a visible reason, and no default selection is blocked.
- [ ] The trafficability card and preview have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a saturated field blocks scheduling with its reason, and a forced job posts wear and fuel on the receipt.

## Core dependencies (out of scope)

- Soil moisture, frozen state, trafficability and the reason are engine-owned; the UI displays them and never recomputes the verdict.
- Machine wear, fuel burn and breakdown settlement are engine authority; the UI shows the receipt.
- Scheduler gating and work-window rules are engine behaviour; the UI explains each decision and never overrides it.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
