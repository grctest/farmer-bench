# Smoke and bees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/40-smoke-and-bees-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine seeds a daily smoke index, closes work windows above 55, curtails forage and accumulates honey taint that lowers the grade, and the weather projection even carries the smoke index, but the Weather card never shows it and no hive card, lot list or harvest dialog explains what smoke did.

## What the prompt asks for

- Smoke days, the work-window restriction and the forage restriction at each hive.
- Why today is restricted: the smoke index, not just "bad weather".
- Forage visibly reduced on a smoke-restricted day.
- Honey protected: smoke taint reaching grade or an honest taint readout, never a silent maybe.
- Wildfire events connected to the apiary, not just the grain bins.
- Grain-only thinking avoided: honey gets its own equivalent or an honest gap.
- A season recap of smoke days, work lost and any taint.
- Screens: smoke card with index, restriction word, 7-day forecast and uncertainty; work-window strip; hive card; honey lot list with taint or unavailable; wildfire event card; harvest dialog; empty state.
- Manual: `get_apiary_quality`, the work-window form, and `manage_bees harvest` with the window shown.
- AI cockpit: the apiary job view with smoke inputs, the work-window call, the honey delta and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Smoke card: index, restriction, forecast band | no | partial | no | `projectWeatherView` emits `smokeIndex` when the work window exists (`src/farmbench/engine/observe-views.ts:1829-1834`); `WeatherCard` reads only temperature, rain, wind, humidity, the band and work-window status (`src/_astro/src/components/play/weather-card.tsx:71-150`) |
| Work-window restriction with the deciding factor | partial | partial | no | The status chips show spray/harvest/outdoor (`weather-card.tsx:137-150`); the smoke reason is engine-side (`src/farmbench/engine/work-windows.ts:203-266`) and not shown |
| Forage restriction at each hive | no | partial | no | `smokeForageFactor` cuts forage above index 35 (`src/farmbench/engine/apiary-quality.ts:48,62-76`); the forage index is projected per colony (`observe-views.ts:3795-3808`); no hive card renders it |
| Honey taint to grade or an honest readout | partial | partial | partial | `smokeHoneyTaintRisk` accumulates above 55 (`apiary-quality.ts:51,78-91`); the taint lowers the grade (`apiary-quality.ts:146-163`); it is projected (`observe-views.ts:3754-3756`) and alerted (`src/farmbench/engine/observe-alerts.ts:2517-2540`); the lot list shows no taint (`src/_astro/src/game/lot-quality.ts:389-420`) |
| Wildfire event connected to the apiary | partial | partial | no | `wildfire_smoke` is a catalog event with apiary among its affected systems (`src/farmbench/catalog/data/events/events.json:320-327`); it raises the smoke index (`src/farmbench/engine/events.ts:1004-1033`); it appears only as a market event (`marketEventViews`, `sessions/observation.ts:655-695`) |
| Grain smoke damage kept separate from honey | partial | partial | no | Grain lots show their own quality passport (`storage-desk.tsx:88-140`); honey has no equivalent status line, so the separation is by absence |
| Clean-store mitigation action | no | partial | no | `manage_bees action=clean_storage` removes 25% of taint per action (`src/farmbench/tools/livestock/registry-livestock-bees.ts:263-265`; `src/farmbench/engine/bees.ts:107-108`; `registry-livestock-bees-actions.ts:1474-1490`) |
| Harvest dialog shows the window and taint risk | no | partial | no | Harvest is a specialist `manage_bees` action (`registry-livestock-bees.ts:272`); the preview is the generic form, with no taint risk or window |
| Season recap: smoke days, work lost, taint | no | no | no | No recap aggregates smoke (`src/_astro/src/game/season-recap.ts:146-150`) |
| Accessibility: index number + word, restriction icon + text, taint % or "unavailable" | no | no | no | Nothing renders the index or taint; the forecast uncertainty is not shown either |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The smoke index is projected but not rendered.** `weather.today.smokeIndex` exists in the projection (`observe-views.ts:1829-1834`), the wire type is `today: unknown` (`protocol.ts:1163-1166`), and the Weather card never reads it (`weather-card.tsx:71-150`).
- **The work window shows a status without the cause.** The card prints status chips (`weather-card.tsx:137-150`); the smoke band that decided them (`work-windows.ts:214-220`) is invisible.
- **No hive card.** Apiary colonies are not a desk, and hive records get no live metrics (`record-context.ts:17-34`), so forage state, smoke exposure and taint risk have nowhere to live.
- **Taint is published but not legible.** `smokeTaintPct` is in the apiary projection (`observe-views.ts:3754-3756`), and the grade effect is real (`apiary-quality.ts:146-163`), yet no lot line shows a percentage, a grade delta or "unavailable".
- **The wildfire is a market event only.** It carries the apiary in `affectedSystems` (`events.json:320-327`) but the apiary has no event card, and the Market desk event list is the only place it appears (`market-desk.tsx:712`).
- **No harvest preview.** The player cannot see, before harvesting, that smoke may taint the lot or that the window is closed.
- **The clean-storage remedy is undiscoverable.** It exists as `manage_bees action=clean_storage` (`registry-livestock-bees.ts:263-265`) with a 25% mitigation (`bees.ts:107-108`) but no Guided prompt ever mentions it.
- **The AI trace maps bees to `other`.** `domainOfTool` has no `manage_bees` mapping (`decision-trace.ts:24-93`).
- **No season recap or empty state.**

## Proposed UX

- **Smoke card in the Weather strip.** Index with its scale, a restriction word ("open", "caution", "restricted"), a seven-day forecast with an uncertainty hatch, and one line: "Outdoor work restricted above 55; bees fly less above 35."
- **Work-window strip.** Each day as open / restricted / closed with the deciding factor named ("smoke 62"), not a bare colour.
- **Hive card.** Forage state ("reduced", with the factor), smoke exposure days and a taint-risk note as an estimate.
- **Honey lot list.** Lot, kg, grade, taint percentage where published and "unavailable" where not, with the source (smoke days, storage).
- **Wildfire event card.** The event, the expected smoke days, and a link to the affected hives; the apiary copy mirrors the grain-bin copy instead of borrowing it.
- **Harvest dialog.** Taint risk as an estimate, the grade preview and the window state before confirm.
- **Primary flow.** (1) The smoke card darkens and the work-window strip closes. (2) The player opens the hive card and reads forage and taint risk. (3) They choose to pause the harvest, clean storage or harvest with the risk. (4) The day settles and the lot shows its taint or "unavailable". (5) The window reopens and the queued harvest runs.
- **Empty state**: "No smoke events this season. The work window is open."

## Data and server needs

- A typed smoke view in `WeatherView` (`protocol.ts:1163-1166`): today's index, band, seven-day forecast with uncertainty, and the restriction reason.
- Expose the work-window deciding factor and per-window status from `work-windows.ts:189-300` in the protocol.
- A typed apiary desk view (replacing `protocol.ts:936`) with per-hive forage factor, smoke exposure days and taint.
- Per-lot honey taint and grade: publish `smokeTaintPct`, the stored grade and the loss from the apiary/storage projection (`observe-views.ts:3754-3774`) onto the saleable lot.
- Link the `wildfire_smoke` event to the apiary view (`events.json:320-327`, `events.ts:1004-1033`).
- Add the harvest window and taint risk to the `manage_bees harvest` preview (`registry-apiary-harvest.ts:62-190`).
- Map `manage_bees` to an apiary domain for the AI trace (`decision-trace.ts:24-93`).

## Accessibility

- The smoke index has a number, a word level and a scale description.
- Restriction is icon plus text, never colour or haze alone.
- Taint is a percentage with a label, or the word "unavailable".
- Forecast uncertainty is a range, not a point.
- Reduced motion: no drifting smoke animation by default; the card is static.
- Sound is opt-in; no siren-only alert.

## Player mental model and learnability

- **Prerequisites:** smoke comes from fires and can travel far; bees and beekeepers work in windows.
- **Likely misconception:** "Smoke is fine - beekeepers use smoke." A smoker puff is a tool; a smoke day closes the work window and can taint honey - the smoke card distinguishes the two.
- **First success:** reading a restricted day and moving the harvest to the clear window.
- **Teaching order:** smoke day -> work window -> forage restriction -> honey grade or taint -> wildfire events.
- **Safe practice:** Practice mode with a short smoke episode.

## Usability risks

- **Trust risk: the taint risk looks precise** - prevention: an estimate label and the published source; recovery: the lot's grade history.
- **Harvesting during smoke by accident** - prevention: the harvest dialog shows the window and taint risk; recovery: the lot is flagged and can be held.
- **Confusing grain smoke damage with honey** - prevention: separate lot lists and labels; recovery: the honey lot shows its own status.
- **Smoke days read as a bug when work stops** - prevention: the queue names smoke and the reopening forecast.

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

## Core dependencies (out of scope)

- Smoke-based work-window computation, wildfire events, forage suppression and honey taint are engine-owned (`work-windows.ts:14,94-300`, `events.ts:1004-1033`, `apiary-quality.ts:62-91`, `bees-winter-storage.ts:90-112`).
- Honey taint exposure in the apiary quality readout, and a honey equivalent of grain's smoke damage, are engine work; until they ship the UI shows an unavailable state (`observe-views.ts:3754-3756`).
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-396`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The smoke index is projected but not rendered.** `weather.today.smokeIndex` exists in the projection (`observe-views.ts:1829-1834`), the wire type is `today: unknown` (`protocol.ts:1163-1166`), and the Weather card never reads it (`weather-card.tsx:71-150`).
  - **The work window shows a status without the cause.** The card prints status chips (`weather-card.tsx:137-150`); the smoke band that decided them (`work-windows.ts:214-220`) is invisible.
  - **No hive card.** Apiary colonies are not a desk, and hive records get no live metrics (`record-context.ts:17-34`), so forage state, smoke exposure and taint risk have nowhere to live.
  - **Taint is published but not legible.** `smokeTaintPct` is in the apiary projection (`observe-views.ts:3754-3756`), and the grade effect is real (`apiary-quality.ts:146-163`), yet no lot line shows a percentage, a grade delta or "unavailable".
  - **The wildfire is a market event only.** It carries the apiary in `affectedSystems` (`events.json:320-327`) but the apiary has no event card, and the Market desk event list is the only place it appears (`market-desk.tsx:712`).
  - **No harvest preview.** The player cannot see, before harvesting, that smoke may taint the lot or that the window is closed.
  - **The clean-storage remedy is undiscoverable.** It exists as `manage_bees action=clean_storage` (`registry-livestock-bees.ts:263-265`) with a 25% mitigation (`bees.ts:107-108`) but no Guided prompt ever mentions it.
  - **The AI trace maps bees to `other`.** `domainOfTool` has no `manage_bees` mapping (`decision-trace.ts:24-93`).
  - **No season recap or empty state.**
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
