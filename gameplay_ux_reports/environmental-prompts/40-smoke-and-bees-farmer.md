# Smoke and bees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/40-smoke-and-bees-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine seeds a daily smoke index, closes work windows at 55 and curtails forage above 35, accumulates honey taint that lowers the grade, and the Weather strip now shows the index plus a "closed - smoke" cause while the Apiary desk shows taint and the smoke input, but there is no smoke card with a scale or forecast, no hive-level smoke state, no lot taint status, no wildfire link and no harvest-window preview.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/40-smoke-and-bees-farmer.e2e.ts` · 9 expected · 5 unexpected · 0 flaky · 295 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Smoke days appear with an index, a restriction level and a forecast range | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-b77b6-level-and-a-forecast-range-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-b77b6-level-and-a-forecast-range-/error-context.md) |
| Restricted days are distinguished from open days with the deciding factor | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-6764b-s-with-the-deciding-factor-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-6764b-s-with-the-deciding-factor-/error-context.md) |
| Smoke visibly reduces forage or flight where the engine applies it | gap holds | gap: the forage index folds smoke into one percentage with no before/after or smoke-attributed reduction, so the effect cannot be seen; results stage 3 confirms smoke does cut hive honey and contract fees (smokeForageFactor falls to 0 at index 100), but F40-02 leaves the in-field pollination path without smoke or drought [assertion: Error: expect(locator).toBeVisible() failed] |
| Honey taint is shown where published and honestly unavailable where not | gap holds | gap: taint is only a hive fact line (`Smoke taint N%` · `Taint grade`) and no honey lot list carries a taint status or an honest "unavailable" state; a fresh apiary has no hive at all, and F40-01 accrues taint per tick (four times a day) so one smoky day already drops grade A to B [assertion: Error: expect(locator).toBeVisible() failed] |
| Wildfire events connect to the apiary through the smoke card | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-d4428-ary-through-the-smoke-card-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-d4428-ary-through-the-smoke-card-/error-context.md) |
| The season recap accounts for smoke days and honey outcomes | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-008f3-ke-days-and-honey-outcomes-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-008f3-ke-days-and-honey-outcomes-/error-context.md) |
| No raw tool name, JSON or lot id appears on a player surface; the harvest dialog shows… | gap holds | gap: the hive card prints the raw colonyId in monospace, and the harvest dialog has no smoke window, taint risk, grade preview or receipt; F40-01 makes the taint rate unit-ambiguous and F40-05 leaves the smoke index out of the apiary readout [assertion: Error: expect(locator).toBeVisible() failed] |
| The smoke index, forecast band and taint percentage each carry a unit or scale, an… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-31e17-e-unpublished---never-zero-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-40-s-31e17-e-unpublished---never-zero-/error-context.md) |
| Harvesting during a restricted day cannot happen by default; it needs an explicit… | gap holds | gap: no harvest form reads the smoke window, so there is no default block and no "Harvest anyway" acknowledgement with the risk in words; results stage 2 has the work-window gate live for field work, but F40-05 shows the apiary readout never carries the restriction [assertion: Error: expect(locator).toBeVisible() failed] |
| The smoke card and harvest dialog have no horizontal overflow at 360 px and pass axe… | gap holds | gap: there is no harvest dialog with a smoke readout to measure; only the farm view could be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a restricted day holds outdoor orders with a reason, and a… | gap holds | gap: no order is held for smoke with a visible reason, and no harvest receipt reports grade or taint status; F40-03 also leaves the smoke-taint alert without an enabling tool, so the remedy is undiscoverable [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Smoke days appear with an index, a restriction level and a forecast range` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.
- **New truth** - `Restricted days are distinguished from open days with the deciding factor` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.
- **New truth** - `Wildfire events connect to the apiary through the smoke card` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.
- **New truth** - `The season recap accounts for smoke days and honey outcomes` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `The smoke index, forecast band and taint percentage each carry a unit or scale, an…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Weather strip') · Expected: visible · Received: hidden.



### Notes

- 4 tests time out at `getByLabel('Weather strip')` with `Expected: visible` / `Received: hidden` after 43 polls; the strip is mounted only inside the HUD's collapsed `<details>` "Run details" popover (`src/_astro/src/components/game/farm-summary.tsx`), so it never becomes visible unless that popover is opened.
- The season-recap test times out after 20 s on `getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' })`; the captured snapshot still reads `Day 1 · Year 1` with `Do it` and `End run` disabled, and no Season recap dialog is present after `advanceDay`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See smoke: smoke days, the work-window restriction and the forage restriction at each hive.
- Understand the window: why today is restricted - the smoke index, not just "bad weather".
- Protect forage: a smoke-restricted day visibly reduces bee flight or forage.
- Protect honey: smoke taint reaches honey grade or an honest taint readout, never a silent maybe.
- See wildfire events connected to the apiary, not just the grain bins.
- Avoid grain-only thinking: honey gets its own equivalent or an honest gap.
- Learn: the season recap shows smoke days, work lost and any taint.
- Screens: smoke card with index, restriction word, 7-day forecast and uncertainty; work-window strip; hive card; honey lot list with taint or unavailable; wildfire event card; harvest dialog; empty state.
- Manual: `get_apiary_quality`, the work-window form, and `manage_bees harvest` with the window shown.
- AI cockpit: the apiary job view with smoke inputs, the work-window call, the honey delta and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Smoke card: index, restriction, forecast band | partial | partial | no | The Weather strip renders `smoke index {n}` with no scale or word (`src/_astro/src/components/game/weather-strip.tsx:137-139`) from `today.smokeIndex` (`:80`); `WeatherDayView` has no smoke field (`src/_elysia/app/src/protocol.ts:3180-3200`) |
| Work-window restriction with the deciding factor | partial | partial | no | The strip maps `SMOKE_RESTRICTED` to "closed - smoke" (`weather-strip.tsx:22-35`, `:143-151`); the engine closes at 55 and flags marginal at 35 with a `smoke:<n>` reason (`src/farmbench/engine/work-windows.ts:14`, `:203-220`); the reason value is not shown |
| Forage restriction at each hive | partial | partial | no | The forage index multiplies `smokeForageFactor` above 35 (`src/farmbench/engine/apiary-quality.ts:44-76`, `:396-447`); the Forage tab shows today's smoke index among inputs (`src/_astro/src/components/game/apiary-desk.tsx:603-608`) and says per-gate breakdowns are unpublished (`:649-652`); no hive shows a smoke state |
| Honey taint to grade or an honest readout | partial | partial | partial | `smokeHoneyTaintRisk` accumulates above 55 (`apiary-quality.ts:78-91`); taint lowers the grade (`:146-163`); the hive detail shows `Smoke taint N%` and `Taint grade` (`apiary-desk.tsx:169-172`, `:193`); storage alerts name the taint grade (`src/farmbench/engine/observe-alerts.ts:2729-2775`); the lot list shows no taint (`src/_astro/src/game/lot-quality.ts:768-772`) |
| Wildfire event connected to the apiary | no | no | no | `wildfire_smoke` raises the work index to 80 (`src/farmbench/engine/work-windows.ts:20`; `src/farmbench/engine/events.ts:1004-1033`) and the catalog lists affected systems (`src/farmbench/catalog/data/events/events.json:320-327`); nothing in `src/_astro/src` mentions wildfire |
| Grain smoke damage kept separate from honey | partial | partial | no | Grain lots carry their own quality passport (`storage-desk.tsx:88-140`); honey has no equivalent status line, so the separation is by absence |
| Clean-store mitigation action | no | partial | no | `manage_bees action=clean_storage` exists with a 25% taint mitigation (`src/farmbench/tools/livestock/registry-livestock-bees.ts:263-265`; `bees.ts:107-108`; `registry-livestock-bees-actions.ts:1474-1500`) but the guided bee select omits it (`src/_astro/src/game/action-fields.ts:245-259`) |
| Harvest dialog shows the window and taint risk | no | partial | no | The harvest returns grade, capacity and taint inputs (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:414-427`); the dialog is the generic form with no window or taint-risk preview (`src/_astro/src/components/game/action-dialog.tsx:505-560`) |
| Season recap: smoke days, work lost, taint | no | no | no | No recap aggregates smoke (`src/_astro/src/game/season-recap.ts:161-167`) |
| Accessibility: number + word, restriction icon + text, taint % or "unavailable" | partial | no | no | The chip is a bare number (`weather-strip.tsx:137-139`); no restriction icon, no forecast uncertainty, no taint lot line |
| Empty state | no | n/a | n/a | No smoke surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The smoke index is a bare chip.** It has no scale description, no word level and no forecast; the wire type for today is `unknown` (`protocol.ts:3201-3204`) and the 7-day rows carry no smoke (`:3180-3200`).
- **The work window shows the cause but not the magnitude.** "closed - smoke" (`weather-strip.tsx:25`) never says 62, and the marginal band at 35 is not distinguished.
- **No hive smoke state.** Forage is one composite percent (`apiary-desk.tsx:629-647`); smoke exposure days and the forage factor are not per-hive facts.
- **Taint is a fact line, not a lot state.** `smokeTaintPct` and the grade are shown on the hive (`apiary-desk.tsx:169-172`, `:193`) but no honey lot carries a taint status, a percentage or "unavailable" (`lot-quality.ts:768-772`).
- **The wildfire is invisible.** It raises the smoke index (`events.ts:1004-1033`) but the journal event card and apiary view never mention it.
- **The clean-storage remedy is undiscoverable.** It is not in the guided bee action list (`action-fields.ts:245-259`) and no prompt names it.
- **No harvest preview.** The player cannot see that smoke may taint the lot or that the window is closed before harvesting (`action-dialog.tsx:505-560`).
- **No season recap or smoke empty state.**

## Proposed UX

- **Smoke block in the Weather strip.** Index with its scale ("smoke index 62 of 100"), a word level ("restricted"), a seven-day forecast band where the engine publishes one (otherwise "forecast not published"), and one line: "Outdoor work closes at 55; bees fly less above 35."
- **Work-window strip.** Each window as open / marginal / closed with the deciding factor and value ("smoke 62"), not a bare colour.
- **Hive smoke block on the hive detail.** Forage state ("reduced"), the smoke input, taint percent with "estimate", and the storage grade with its loss.
- **Honey lot list.** Lot, kg, grade, taint percentage where published and "unavailable" where not, with the source (smoke days, storage).
- **Wildfire event card.** The event, the expected smoke days and a link to the affected hives; the apiary copy mirrors the grain-bin copy rather than borrowing it.
- **Harvest dialog.** The window state, taint risk as an estimate, the grade preview and the kg involved before confirm; the receipt reports grade and taint status.
- **Primary flow.** (1) The smoke index rises and the work window closes. (2) The player opens the hive and reads forage, taint and the storage grade. (3) They pause the harvest, clean storage or harvest with the risk. (4) The day settles and the lot shows its taint or "unavailable". (5) The window reopens and the queued harvest runs.
- **Empty state.** "No smoke events this season. The work window is open."

## Data and server needs

- A typed smoke view in `WeatherView` (`protocol.ts:3201-3204`): today's index, word band and the 7-day forecast with uncertainty where the engine publishes it.
- Expose the work-window deciding factor and per-window status from `work-windows.ts:195-300` in the protocol.
- A typed apiary desk view (replacing `readonly apiary?: unknown`, `protocol.ts:2359`) with per-hive smoke exposure, forage factor and taint.
- Publish per-lot honey taint and grade from the apiary/storage projection (`observe-views.ts:4414-4434`; `apiary-quality.ts:128-180`) onto the saleable lot.
- Link the `wildfire_smoke` event to the apiary view (`events.json:320-327`; `events.ts:1004-1033`).
- Add the harvest window and taint risk to the `manage_bees harvest` preview (`registry-apiary-harvest.ts:414-427`).
- Map `manage_bees` to an apiary domain for the AI trace (`decision-trace.ts:6-101`).

## Accessibility

- The smoke index has a number, a word level and a scale description.
- Restriction is icon plus text, never colour or haze alone.
- Taint is a percentage with a label, or the word "unavailable".
- Forecast uncertainty is a range, not a point.
- Reduced motion: no drifting smoke animation by default; the card is static.
- Sound is opt-in; no siren-only alert.
- The smoke card and forecast are keyboard reachable, the harvest dialog returns focus to the hive card, and Escape cancels before harvest.
- At 360 px the 7-day forecast wraps into a vertical list without horizontal overflow, each day's text matching its visible band, and the card passes axe with no serious/critical violations.

## Player mental model and learnability

- **Prerequisites:** smoke comes from fires and travels far; bees and beekeepers work in windows.
- **Likely misconception:** "Smoke is fine - beekeepers use smoke." A smoker puff is a tool; a smoke day closes the work window and can taint honey - the smoke card distinguishes the two.
- **First success:** reading a restricted day and moving the harvest to the clear window.
- **Teaching order:** smoke day -> work window -> forage restriction -> honey grade or taint -> wildfire events.
- **Safe practice:** Practice mode with a short smoke episode.

## Usability risks

- **Trust risk: the taint risk looks precise** - prevention: an estimate label and the published source; recovery: the lot's grade history.
- **Harvesting during smoke by accident** - prevention: the harvest dialog shows the window and taint risk; recovery: the lot is flagged and can be held.
- **Confusing grain smoke damage with honey** - prevention: separate lot lists and labels; recovery: the honey lot shows its own status.
- **Smoke days read as a bug when work stops** - prevention: the queue names smoke and the reopening forecast.
- **An unpublished taint value reads as zero taint** - prevention: the lot shows "unavailable" with the reason, and the grade carries the risk; recovery: the lot updates when the engine publishes it.
- **A held order is mistaken for a cancelled one** - prevention: the queue chip says "held: smoke" with the reopening day; recovery: Resume re-queues it.

## Emotional experience and pacing

- **Before:** unease at the amber sky.
- **During:** patience and a little claustrophobia as days close.
- **After:** relief when the air clears; a fair accounting when honey is tainted.
- **Peak and ending:** the peak is the first clear harvest; the ending is the season smoke tally. Remove: the feeling that smoke is invisible or meaningless.

## Juice and feedback moments

- **Smoke rolls in** (level 2): the sky tint deepens one step and the smoke card rises with the index; reduced motion: card only, no tint animation; sound: a muffled wind, opt-in.
- **Work window closes** (level 1): the strip marks the day restricted and the queue holds; reduced motion: static marks; sound: none.
- **First clear day** (level 3, milestone): the smoke card clears and the window strip turns open; reduced motion: static state; sound: a light breeze, opt-in.

## Open questions

- Should smoke taint be tracked per lot or per hive-day of exposure?
- How long should a smoke episode last to be teachable rather than tedious?
- Should the player see the wildfire on the map, or only its smoke?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Smoke days appear with an index, a restriction level and a forecast range.
- [ ] Restricted days are distinguished from open days with the deciding factor.
- [ ] Smoke visibly reduces forage or flight where the engine applies it.
- [ ] Honey taint is shown where published and honestly unavailable where not.
- [ ] Wildfire events connect to the apiary through the smoke card.
- [ ] The season recap accounts for smoke days and honey outcomes.
- [ ] No raw tool name, JSON or lot id appears on a player surface; the harvest dialog shows the window, taint risk and grade preview before commitment and ends in a receipt.
- [ ] The smoke index, forecast band and taint percentage each carry a unit or scale, an estimate label where projected, and "unavailable" where unpublished - never zero.
- [ ] Harvesting on a restricted day cannot happen by default; it needs an explicit acknowledgement with the risk in words.
- [ ] The smoke card and harvest dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a restricted day holds outdoor orders with a reason, and a harvest receipt reports grade and taint status.

## Core dependencies (out of scope)

- Smoke-based work-window computation, wildfire events, forage suppression and honey taint are engine-owned (`work-windows.ts:195-300`; `events.ts:1004-1033`; `apiary-quality.ts:44-91`; `bees-winter-storage.ts:90-106`).
- A seven-day smoke forecast and a honey equivalent of grain's smoke damage readout are engine work; until they ship the UI shows an honest unavailable state.
- Per-lot honey taint status requires engine publication from the apiary/storage projection.
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-180`).
