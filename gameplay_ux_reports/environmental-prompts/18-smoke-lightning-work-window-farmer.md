# Smoke, lightning and the work window - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Today's three work-window verdicts, the smoke index and the lightning flag render as text chips in the Weather strip, and smoke/lightning alerts and a resume-window state exist, but there is no Morning Window card, no cause rows with thresholds, no future-day window and no queue that replans around a block.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/18-smoke-lightning-work-window-farmer.e2e.ts` · 7 expected · 7 unexpected · 0 flaky · 119 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The window verdict names both causes before any job is dispatched | UNEXPECTED FAIL | Error: all three operation classes are assessed · expect(received).toMatch(expected) · Expected pattern: /spray\|harvest\|outdoor/ · Received string: "{\"turnId\":\"b3533931-787e-45c6-bb3c-fddb5365f56e\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"manage_work_windows\",\"details\":{\"day\":1}}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-5c3cb-fore-any-job-is-dispatched-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-5c3cb-fore-any-job-is-dispatched-/error-context.md) |
| A blocked order shows its reason and the next open window | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-0e5bf-n-and-the-next-open-window-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-0e5bf-n-and-the-next-open-window-/error-context.md) |
| A rescheduled order settles when the window reopens | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-d62b4-es-when-the-window-reopens-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-d62b4-es-when-the-window-reopens-/error-context.md) |
| Night advance updates the window and its alerts | UNEXPECTED FAIL | TimeoutError: apiRequestContext.delete: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-4cef2--the-window-and-its-alerts-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-4cef2--the-window-and-its-alerts-/error-context.md) |
| Tomorrow's window is shown as an estimate with uncertainty, never a fixed verdict | gap holds | gap: the 7-day outlook is a seeded estimate with an 80% band, but there is no tomorrow's work-window verdict or band - the cached window state holds today only [assertion: Error: expect(locator).toBeVisible() failed] |
| A dispatched job ends in an in-dialog receipt with the window used, the hours consumed… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-75ca9-d-any-block-with-its-cause-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-75ca9-d-any-block-with-its-cause-/error-context.md) |
| Queue > Add uses job, field and crew pickers with readable labels and shows the chosen… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-23023-w-read-only-no-id-is-typed-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-23023-w-read-only-no-id-is-typed-/error-context.md) |
| A busy or off-shift crew member is a disabled option grouped with its reason, and the… | gap holds | gap: no crew picker groups available, busy and off-shift workers with a reason under each; the crew panel is a read-only roster [assertion: Error: expect(locator).toBeVisible() failed] |
| The window's closing time carries an estimate tag everywhere it is shown | gap holds | gap: no work-window closing time is shown anywhere, so none carries an estimate tag (the work-window cache publishes no closing time at all) [assertion: Error: expect(locator).toBeVisible() failed] |
| The Morning Window card at 360 px has no horizontal overflow, the schedule dialog is… | gap holds | gap: there is no Morning Window card, no schedule dialog and no verdict pill with an accessible name combining both cause states [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a rescheduled order settles when the window reopens | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet\|Unlocks on day/) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-d816b-es-when-the-window-reopens-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-18-s-d816b-es-when-the-window-reopens-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The window verdict names both causes before any job is dispatched` fails before its gap marker: Error: all three operation classes are assessed · expect(received).toMatch(expected) · Expected pattern: /spray|harvest|outdoor/ · Received string: "{\"turnId\":\"b3533931-787e-45c6-bb3c-fddb5365f56e\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"manage_work_windows\",\"details\":{\"day\":1}}]}".
- **New truth** - `A blocked order shows its reason and the next open window` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) resolved to 2 elements:.
- **New truth** - `A rescheduled order settles when the window reopens` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) resolved to 2 elements:.
- **New truth** - `Night advance updates the window and its alerts` fails before its gap marker: TimeoutError: apiRequestContext.delete: Timeout 20000ms exceeded..
- **New truth** - `A dispatched job ends in an in-dialog receipt with the window used, the hours consumed…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..
- **New truth** - `Queue > Add uses job, field and crew pickers with readable labels and shows the chosen…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) resolved to 2 elements:.
- **New truth** - `A test names the behaviour: a rescheduled order settles when the window reopens` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) · Expected: visible · Error: strict mode violation: getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/) resolved to 2 elements:.



### Notes
- 4 tests (`A blocked order shows its reason and the next open window`, `A rescheduled order settles when the window reopens`, `Queue > Add uses job, field and crew pickers...`, `A test names the behaviour: a rescheduled order settles when the window reopens`) share one cause: `getByRole('tabpanel').getByText(/Plan is not open yet|Unlocks on day/)` is ambiguous and resolved to 2 elements - `Plan is not open yet` and `Unlocks on day 3 or after 3 chores. One chore at ...`.
- 1 test (`A dispatched job ends in an in-dialog receipt...`) times out clicking `getByRole('dialog').getByRole('button', { name: 'Review' })`: the button is disabled while the `Apply lime` dialog has the required `Tons per acre` field empty and the implement still on `Choose...` (page snapshot).
- `Night advance updates the window and its alerts` fails in session cleanup, not in the UI: `apiRequestContext.delete: Timeout 20000ms exceeded` on `DELETE http://127.0.0.1:4316/api/sessions/db874d78-1220-4750-8515-c2510b12c7b1` (`stopSession`, support/flows.ts:271).
<!-- test-run-evidence:end -->

## What the prompt asks for

- One consolidated verdict per day - open, restricted or closed - with smoke and lightning named as separate causes.
- Allowable tasks listed plainly for spray, harvest and outdoor crew work.
- Real gates: smoke blocks spray and outdoor work, lightning closes harvest and crew safety.
- Tomorrow's window and its alerts updated each night so restrictions track the season.
- Blocked work orders that can be rescheduled and settle when the window reopens.
- Crew safety as a first-class consequence, not a footnote to crop loss.
- A season ledger of open, restricted and closed hours with what they cost.
- A verdict pill, two cause rows, task chips, an alert inbox and a plan queue with blocked chips and reasons.
- A queue-add dialog with job, field and crew pickers, the chosen window read-only, and grouped busy/off-shift crew with reasons.
- An in-dialog dispatch receipt with the window used, hours consumed and any block with its cause; tomorrow's window labelled an estimate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Consolidated verdict for the day | partial | partial | partial | Three separate chips (`spray:`, `harvest:`, `outdoor:`) with no single verdict pill (`weather-strip.tsx:143-158`) |
| Smoke and lightning causes named | partial | partial | partial | `smoke index n` and `lightning window` chips (`weather-strip.tsx:137-140`); cause words per window (`weather-strip.tsx:22-35`) |
| Cause rows with thresholds | no | no | no | `SMOKE_RESTRICT_INDEX = 55` lives in `work-windows.ts:12` and never reaches the UI; lightning is a boolean with no probability (`work-windows.ts:14,106-119`) |
| Allowed task chips | partial | partial | partial | Text chips only for spray/harvest/outdoor (`weather-strip.tsx:144-151`); no icon plus text task chips |
| Tomorrow's window | no | no | no | The cached state holds `today` only (`work-windows.ts:64-68`); the night pass replaces it (`work-windows.ts:139-187`); the strip says `Today only - the engine publishes no future-day verdict` (`weather-strip.tsx:155-158`) |
| Blocked orders with reasons | partial | partial | no | Work orders show `resume window open/closed` and an auto-cancel meter (`work-orders-desk.tsx:22,51,416-430`); no blocking cause named |
| Replan and settle on reopen | no | partial | no | The queue is a list (`work-orders-desk.tsx:400-440`); no replan verb in the Guided catalog |
| Crew safety consequence | partial | partial | no | Outdoor is one of the three windows (`weather-strip.tsx:144-151`); crew cards exist (`workforce-panel.tsx`) but do not carry the window |
| Smoke/lightning alerts | partial | partial | no | `workWindowAlerts` raises high-severity smoke and lightning messages (`work-windows.ts:374-408`) merged into the alert stream (`observe-views.ts:5090`) |
| Season hours ledger | no | no | no | No open/restricted/closed hour tally exists in the recap (`season-recap.ts`) |
| Reading the window via a tool | partial | yes | partial | `manage_work_windows action=read` returns the windows and alert ids (`work-windows.ts:22-60`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- There is no Morning Window card: the verdict is three chips inside the Weather strip, which itself sits in the "Run details" popover (`farm-summary.tsx:265-368`; `weather-strip.tsx:143-158`).
- The smoke threshold is invisible; a player sees `smoke index 48` with no idea whether that restricts work, and `SMOKE_RESTRICT_INDEX` is only in the engine (`work-windows.ts:12`).
- Lightning has no probability or uncertainty - only `lightningWindow: true|false` (`work-windows.ts:106-119`; `weather-strip.tsx:140`), so the prompt's "lightning probability" cause row cannot be built honestly from today's payload.
- Tomorrow's window is not projected even though the night pass computes and caches it (`work-windows.ts:139-187`); the UI explicitly says it does not exist (`weather-strip.tsx:155-158`).
- The work-window chip says `closed - smoke` but not which tasks that closes or what the next open window is (`weather-strip.tsx:22-35`).
- Work orders show a resume-window boolean (`work-orders-desk.tsx:416-430`) without the blocking cause or the next window, so a player cannot tell smoke from lightning from trafficability.
- No queue-add dialog gathers job, field, crew and window; scheduling is spread across separate action forms (`action-catalog.ts`).
- No season hours ledger, so the recap cannot price lost hours against yield or safety (`season-recap.ts`).
- The lightning alert text is a sentence (`work-windows.ts:399-407`); there is no affected-job list or next window in the alert.
- The `manage_work_windows` tool is enable/read only (`work-windows.ts:30-60`); there is no player-facing replan action.

## Proposed UX

- **Morning Window card** at the top of the Crop desk: a verdict pill `Restricted` with the date, two cause rows and three task chips (Spray, Harvest, Crew) - allowed, restricted or closed - each with icon plus text.
- **Cause rows:** `Smoke · index 48 of 55 to restrict · closes spray and outdoor` and `Lightning · 12% today (band) · closes harvest and crew`. Each opens a one-line "what this closes" and the source.
- **Task chips:** a restricted chip says which cause holds it (`Harvest - lightning`), and a closed chip links to the next open window.
- **Plan queue:** each order shows its window state, the blocking cause and `next window: tomorrow, smoke forecast lower`. Blocked chips keep their reason, never disappear.
- **Replan** verb on the queue: moves blocked orders into the next open window in one confirmed batch, with the hours each order has already lost shown.
- **Queue > Add dialog:** job picker with task type, field picker with name and acres, crew picker grouping available, busy and off-shift with a reason under each, and the chosen window read-only with its closing estimate tagged an estimate.
- **Dispatch receipt** inside the dialog: the job, the window used, hours consumed and any block with its cause, plus `Schedule another` and `Done`; a blocked order keeps its line in the queue.
- **Alert inbox:** overnight window changes, a closing window and a reopened window for waiting orders, each opening the affected jobs.
- **Season hours ledger:** open, restricted and closed hours with their cost in the recap.
- **Empty state:** `No restrictions today. Both causes are below their thresholds - spend the window on the work that waits longest.`
- **Primary flow:** Crop desk -> Morning Window -> cause row -> task chip -> queue -> Replan or Add -> confirm -> receipt -> night advance -> tomorrow's window.
- **Progressive disclosure:** one task type and one cause first, both causes at once mid game, multi-day planning and the ledger later.

## Data and server needs

- Publish the consolidated verdict and both cause states with their thresholds, not only per-window codes (`observe-views.ts:2302-2314`).
- Publish the smoke restriction threshold and the lightning probability with its band; today only a boolean is cached (`work-windows.ts:64-68,106-119`).
- Publish tomorrow's window as an estimate with uncertainty from the night pass (`work-windows.ts:139-187`), clearly separated from today's settled verdict.
- Publish the blocking cause and next open window per paused work order, beside the existing `windowOpen` flag (`work-orders-desk.tsx:22,51`).
- Publish hours lost per blocked order and an open/restricted/closed hour tally for the season ledger.
- Attach affected job ids and the next window to each smoke/lightning alert (`work-windows.ts:374-408`).
- Keep the work-window computation, the gated operation set and the alerts in the engine; the UI displays the verdict and never widens a gate.

## Accessibility

- Keyboard path: Morning Window -> cause row -> task chip -> queue -> replan, with focus order matching the visual order.
- The verdict is icon, shape and text; smoke and lightning rows are never distinguished by colour alone.
- Units are always shown: the smoke index as a plain index against its threshold, lightning as a probability with its band.
- Reduced motion: the verdict changes with a static swap and a brief highlight instead of a flip.
- At 360 px the card, cause rows and queue fit in one column with no horizontal overflow, and task chips stay 44 px targets.
- Axe serious/critical clean on the Crop desk with the schedule dialog open; the verdict pill's accessible name is its visible word plus both cause states, and queue chips announce their block reason in text.
- Plain copy: "work window", "smoke index" and "lightning probability" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** smoke and lightning are different hazards - one hurts air quality and spray, the other hurts people and equipment.
- **Likely misconception:** "if it is not raining we can work"; the window card exists to show that a dry day can still be closed, and exactly which cause closed it.
- **First success:** a blocked job rescheduled into the next open window and settled there.
- **Teaching order:** verdict -> causes -> allowed tasks -> night advance -> replan.
- **Safe practice:** a practice day with a mild restriction, so the student sees a block without losing a real harvest.

## Usability risks

- **The verdict is read as permanent** - prevention: show the closing estimate and tomorrow's band; recovery: an alert when the window changes.
- **Smoke is confused with dust or fog** - prevention: the cause row names the smoke index and its threshold; recovery: the tooltip explains the source.
- **A lost day is blamed on the game** - prevention: the block card names the cause and the hours lost; recovery: the season ledger shows the pattern.
- **Tomorrow's estimate is trusted as certain** - prevention: estimate styling and a "may change" note; recovery: the morning verdict is the settled one.
- **A crew option is disabled with no visible reason** - prevention: busy and off-shift crew stay grouped with the reason and the default skips them; recovery: the next window's crew is offered.
- **A closing-time estimate is dressed as settled** - prevention: the closing time carries an estimate tag and the band; recovery: the alert at the real close and the block card's next window.

## Emotional experience and pacing

- **Before:** a morning ritual - curiosity about what the day allows.
- **During:** the tension of a short window and a harvest that may not finish.
- **After:** satisfaction when the work lands before the window closes, or calm acceptance when the cause is clear.
- **Peak and ending:** the peak is the harvest settling as lightning closes in; the ending is the season ledger of hours. Remove helplessness - a closed window always has a next step.

## Juice and feedback moments

- **Dawn verdict flips** (level 2): the pill changes with a short settle and the cause rows update; reduced motion: static swap; sound: a soft morning chime, opt-in.
- **A job settles inside the window** (level 3): the order chip completes and the queue advances before the closing countdown; reduced motion: final chip state; sound: one satisfying completion, opt-in.
- **Lightning alert** (level 2): a calm amber card with the cause and the affected jobs; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How far ahead should the window forecast go before it stops being trustworthy?
- Should smoke and lightning stay one verdict or become two separate gates the player reconciles?
- How much crew-safety detail do students need before the window feels real rather than abstract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The window verdict names both causes before any job is dispatched.
- [ ] A blocked order shows its reason and the next open window.
- [ ] A rescheduled order settles when the window reopens.
- [ ] Night advance updates the window and its alerts.
- [ ] Tomorrow's window is shown as an estimate with uncertainty, never a fixed verdict.
- [ ] A dispatched job ends in an in-dialog receipt with the window used, hours consumed and any block with its cause.
- [ ] Queue > Add uses job, field and crew pickers with readable labels and shows the chosen window read-only; no id is typed.
- [ ] A busy or off-shift crew member is a disabled option grouped with its reason, and the default skips them.
- [ ] The window's closing time carries an estimate tag everywhere it is shown.
- [ ] The Morning Window card at 360 px has no horizontal overflow, the schedule dialog is axe serious/critical clean, and the verdict pill's accessible name includes both cause states.
- [ ] A test names the behaviour: a rescheduled order settles when the window reopens.

## Core dependencies (out of scope)

- Work-window computation from weather flags, the smoke and lightning drivers, and the per-day cache are engine-owned; the UI displays the verdict.
- Work-order gating and the set of operations a window can close are engine rules; the UI names them and never widens them.
- Alerts and the night advance come from the engine's window state; the UI does not invent a forecast.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
