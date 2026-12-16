# Heat milk cold chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Milk room already shows tank temperature against the engine's own marks, dump share, cooler status and a milk sale gate, with paid cool and service verbs, but there is no trend, no hours-in-danger reading, no dump dialog with reason and receipt, and no milk quality ticket before the sale.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/26-heat-milk-cold-chain-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 69 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The dairy card shows tank temperature, its trend and ambient heat before the tank… | UNEXPECTED FAIL | Error: POST /sessions/8679d2d5-97fc-4ea9-9479-4968189a8518/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_8bc1d3f6-55ce-4bb1-8bd4-3802d97a28ba","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_dairy_status","message":"Unknown tool"}]}} · expect(received).toBe(expected) // Object.i… (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-26-h-55f79--tank-passes-the-safe-band-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-26-h-55f79--tank-passes-the-safe-band-/error-context.md) |
| A cooling action previews its temperature effect and power cost and visibly changes the… | gap holds | gap: the cool and service verbs open the generic action dialog - no expected temperature drop against the safe band and no kWh cost is stated, and no tank state is shown to change (MC-07: no action ends an active cooler-failure event) [assertion: Error: expect(locator).toBeVisible() failed] |
| Every dump names its reason and volume and leaves a receipt | gap holds | gap: dumpShare is a bare percentage and the engine dumps automatically - there is no player dump action with volume, reason and receipt, and the dump notice exists only in the engine (MC-01: a partial dump removes no held milk; MC-10: the night-emergency path fabricates and multiplies the dump loss) [assertion: Error: expect(locator).toBeVisible() failed] |
| The quality discount appears on the preview ticket before the sale is confirmed | gap holds | gap: the milk sale gate exists but no preview ticket shows a quality band or discount rows - milk discounts are settled at the outlet, so the player first meets the haircut on the sale response (MC-06: the binary milking gate bypasses the graded dump discount) [assertion: Error: expect(locator).toBeVisible() failed] |
| A cooling failure is stated plainly when no action can end it | gap holds | gap: no cooling failure state renders (no herd has a cooler yet), and no plain sentence replaces a cooling toggle when no action can end the failure (MC-07: service cannot stop the failure rise because the event stays active) [assertion: Error: expect(locator).toBeVisible() failed] |
| Tank, cooling setting and pickup slot are pickers; no tank id or raw time is typed | gap holds | gap: there is no tank picker, no cooling-setting picker and no pickup-slot picker (pickup only exists as an RNG stream and a COLLECTION_MISSED language entry) [assertion: Error: expect(locator).toBeVisible() failed] |
| Dump volume is bounded by the saleable litres, defaults to the at-risk volume and… | gap holds | gap: there is no dump dialog, so no volume is bounded by saleable litres or defaulted to the at-risk volume, no reason is required and no receipt keeps volume, reason and lost value [assertion: Error: expect(locator).toBeVisible() failed] |
| The cooling preview shows the temperature effect and kWh cost as estimates, and the… | gap holds | gap: no cooling preview labels a temperature effect or kWh cost as an estimate, and no receipt shows the settled tank temperature [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the dairy card and dump dialog have no horizontal overflow and the actions… | gap holds | gap: there is no dump dialog and no dump action, so their 360 px fit and 44 px targets cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the dump dialog open | gap holds | gap: there is no dump dialog to open, so axe cannot be run against it [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The dairy card shows tank temperature, its trend and ambient heat before the tank…` fails before its gap marker: Error: POST /sessions/8679d2d5-97fc-4ea9-9479-4968189a8518/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_8bc1d3f6-55ce-4bb1-8bd4-3802d97a28ba","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_dairy_status","message":"Unknown tool"}]}} · expect(received).toBe(expected) // Object.i….



### Notes
- `get_dairy_status` is rejected as an unknown tool (`TURN_INVALID` `"Unknown tool"`), so the dairy card test has no engine data source at all.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Cold-chain risk early: ambient heat, tank temperature and cooling capacity on one card, with a trend rather than a single reading.
- The day's warming attributed to ambient heat and to cooling, so the player learns what drives it.
- Dump or save deliberately: a dump is a real loss with a reason and a receipt, never a silent disappearance.
- Quality in plain terms: warmed and dumped milk scored, and the quality discount visible in the sale.
- Cooling on purpose: the action shows its effect on the tank before it runs and changes the tank state.
- A summer recap totalling milk lost, discounts paid and cooling spent.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank temperature with safe marks | yes | partial | no | `dairy-desk.tsx:154-176` gauge with `tankBandLabel` and engine marks; `animals-desk.tsx:978-1030, 1140-1147` thermometer with target/safe max/full dump |
| Trend and hours in the danger zone | no | no | no | `dairy-plan.ts:19-42` derives a band from one reading; no history or duration is projected anywhere |
| Ambient heat joined to the tank | partial | no | no | `weather-strip.tsx:97-141` shows heat dome and spike chips; `dairy-desk.tsx` never imports weather |
| Cooling capacity and cooler status | partial | partial | no | `dairy-desk.tsx:83-86, 124-134` cooler badge; `observe-views.ts:4268-4313` publishes `coolerCapacityCPerTick` but `protocol.ts:3485-3497` does not carry it |
| Cooling action with preview | partial | partial | no | `action-catalog.ts:552-570` cool/service verbs; the only preview is the generic dry run at `action-dialog.tsx:86-116, 435-506`, not a temperature/kWh deal block |
| Dump decision with reason and receipt | partial | partial | no | `dairy-desk.tsx:57-62, 178-182` shows dump share text; engine dump is automatic (`dairy-operations.ts:641-686`); a player-initiated dump exists only as a lifecycle verb (`tools/livestock/lifecycle-verbs.ts:96`) |
| Milk sale ticket with quality discounts | partial | partial | no | `dairy-desk.tsx:147-152` sale gate; `dairy-plan.ts:398-499` gate rows; the generic `grain-sale-wizard.tsx` uses `sale-estimate.ts:35-140`, which has no SCC, grade or component rows for milk |
| Season recap for dairy losses | no | no | no | `season-recap.tsx:119-159` has weather, inputs and money; `season-recap.ts:351-410` projects weather only |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- `dairy-desk.tsx:154-176` gives one reading and a teaching-band paragraph; there is no sparkline, no hours in the danger zone, no volume in the tank and no next decision point.
- Two tank gauges disagree in scale: the dairy desk uses a 0-20 °C display (`dairy-desk.tsx:163`), while the herd-page thermometer sizes its ceiling from the dump mark (`animals-desk.tsx:989-991`). The same herd can read "warm" on one and a shorter bar on the other.
- `dumpShare` is a bare percentage; no surface says which litres were dumped, why, or what they were worth. The dump notice exists only in the engine (`observe-alerts.ts:1827-1834`, `dairy-operations.ts:688-720`).
- Cooling buttons in `dairy-desk.tsx:277-299` open the generic action dialog; the deal block never states the expected temperature drop against the safe band or the kWh cost as an estimate.
- The tank alert (`observe-alerts.ts:1779-1786`) names `manage_dairy action=cool_tank`, but the dairy card does not carry the alert or its action together.
- Milk sale discounts are settled at the outlet (`dairy-desk.tsx:257-262` says the component price is not published), so the player first meets the haircut on the sale response, not on a preview ticket.
- No collection timing control: `dairy.pickup` exists in the RNG streams (`core/rng.ts:27`) and `COLLECTION_MISSED` is in the language table (`language.ts:255-257`), but no pickup slot is shown.

## Proposed UX

- Rebuild the Milk room header as a **cold-chain card**: tank temperature with an hour-by-hour sparkline, the safe band shaded, ambient heat in °C, and cooling on/off with its capacity. Each element is labelled `engine` or `estimate`.
- Under it, a **decision line**: `Warmest at 15:00 · collection at 17:00 · 3 h above safe band` when the engine publishes the pieces, otherwise "hours above the band: not published".
- **Cool** opens a dialog with a tank picker (herd and litres, never a tank id), a cooling-setting select, and a duration bounded in hours, with the expected drop and kWh shown as estimates. The confirm block repeats temperature before → after, the kWh and the hours in danger.
- **Dump** opens a dialog with volume bounded by saleable litres and defaulted to the at-risk volume, a required reason (too warm, failed cooling, forced by the engine), the lost value and the receipt line it will create. A forced dump is announced before it settles and the receipt links to tank history.
- The **milk sale ticket** previews litres, quality band, base price, each discount row with its cause (SCC, grade, components, warm tank) and the net, before confirm; the settled ticket keeps the same rows.
- The tank panel gets a **collection picker** of pickup slots, each labelled with its heat band and forecast risk, instead of a typed time.
- A cooler failure reads as a plain sentence when no action can end it, rather than a toggle that does nothing.
- Empty state: "The tank is empty. Milk appears here after the morning milking."
- Season recap gains a Dairy block: litres saved, litres dumped, discounts paid, cooling spent.

## Data and server needs

- Carry `coolerCapacityCPerTick`, the dump reason and the next collection slot through `ParlourCrewView`/`HerdView` (`protocol.ts:3485-3497, 3426-3458`); today only `tankTempC` is typed.
- Publish a short tank history (per tick or per phase) or the engine's hours-above-safe-band figure; the UI must not integrate a curve itself from one reading.
- Expose dump provenance on milk lots (reason, tank, day, value) so the dump receipt and ticket can reconcile.
- Publish the milk settlement breakdown the outlet applies (grade, SCC, component multipliers) or keep the honest "settled at the outlet" state and say so on the preview.
- The cooling dry-run must return the expected temperature effect and power cost from the engine, not the UI (`engine/dairy-operations.ts:204-249` has the next-temperature math).

## Accessibility

- Keyboard path: dairy card → tank panel → cool or dump dialog → confirm; focus returns to the tank card.
- Temperature status uses text and an icon ("above safe band"), never red alone.
- °C, L, kWh and currency in tabular figures; estimates are marked as estimates.
- Reduced motion: the sparkline and temperature snap to the latest reading; steam and shimmer are decorative and can be off.
- Plain words: "safe band", "quality discount" and "dump" are explained once.
- At 360 px the tank panel and dump dialog fit one column with no horizontal overflow; Cool, Dump and Collection are 44 px targets.
- Axe clean on the dairy card with the dump dialog open; the "Dump milk" name includes the volume it will dump and matches the visible label.

## Player mental model and learnability

- **Prerequisites:** milk spoils when warm, cooling costs power, and a colder tank protects value.
- **Likely misconception:** that the tank is either cold or broken; students will miss that ambient heat steadily warms it and that a full tank warms faster.
- **First success:** cooling the tank before collection and seeing the quality band hold on the ticket.
- **Teaching order:** tank reading → ambient heat → cooling → collection timing → dump → quality discount, through one warm afternoon.
- **Safe practice:** Practice mode with a small tank; a dump is previewed and can be cancelled before it settles.

## Usability risks

- **A dump happens with no explanation** - prevention: the dump dialog names reason and volume before it settles and forced dumps are announced first; recovery: the receipt and tank history show what led to it.
- **The quality discount is discovered after the sale** - prevention: discount rows appear on the preview ticket; recovery: the receipt keeps the same rows.
- **A cooling action looks like it worked when it did not** - prevention: the tank trend is re-read after the action and a failure is stated; recovery: the card offers service or a second unit.
- **The tank figure disagrees between screens** - prevention: one published tank figure with a source label and one display scale; recovery: the detail explains any difference from a herd-level estimate.
- **Dump is unavailable during a forced dump with no visible reason** - prevention: the control reads "Dumped at the evening check - 4 h above the safe band" and links to the history; recovery: the receipt and history show the timeline.
- **A predicted tank temperature is read as measured** - prevention: the projection is labelled "estimate" with its horizon; recovery: the settled reading replaces it and the difference is shown.

## Emotional experience and pacing

- **Before:** vigilance - a hot day and a full tank.
- **During:** focused pressure as the temperature climbs and the choice narrows.
- **After:** relief when the milk is saved, and a clean, unsentimental accounting when it is dumped.
- **Peak and ending:** the peak is the save - cooling just in time before collection; the ending is the monthly recap. Remove shame from an honest dump: it should read as a cost, not a failure of character.

## Juice and feedback moments

- **Tank temperature falls** (level 2): the gauge descends to the settled value and the safe-band marker holds; reduced motion: final value; sound: a soft cooling hum, opt-in.
- **Collection saves the milk** (level 2): the ticket posts with the quality band intact and the litres leave the tank; reduced motion: static ticket; sound: a light chime, opt-in.
- **Dump settles** (level 2): the volume leaves the tank with a quiet receipt line, no celebration; reduced motion: static receipt; sound: none.
- **Heat wave ends** (level 3, milestone): the recap counts the litres saved and lost, once; reduced motion: static recap; sound: a short warm tone, opt-in.

## Open questions

- Should the player see a predicted tank temperature for the next hours, and with what uncertainty?
- Is the dump decision better placed on the tank or on the milk sale screen?
- How much of the quality scoring should be explained before the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dairy card shows tank temperature, its trend and ambient heat before the tank passes the safe band.
- [ ] A cooling action previews its temperature effect and power cost and visibly changes the tank state.
- [ ] Every dump names its reason and volume and leaves a receipt.
- [ ] The quality discount appears on the preview ticket before the sale is confirmed.
- [ ] A cooling failure is stated plainly when no action can end it.
- [ ] Tank, cooling setting and pickup slot are pickers; no tank id or raw time is typed.
- [ ] Dump volume is bounded by the saleable litres, defaults to the at-risk volume and requires a reason; the receipt keeps volume, reason and lost value.
- [ ] The cooling preview shows the temperature effect and kWh cost as estimates, and the receipt shows the settled temperature.
- [ ] At 360 px the dairy card and dump dialog have no horizontal overflow and the actions are 44 px targets.
- [ ] Axe reports no serious or critical violations with the dump dialog open.

## Core dependencies (out of scope)

- The dairy tank tick, ambient-heat wiring, dump rules, quality scoring and milk settlement are engine behavior; the UI displays them.
- The nightly herd pass owns tank temperature and milk movement; the UI previews and reports.
- Weather generation decides the hot days; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
