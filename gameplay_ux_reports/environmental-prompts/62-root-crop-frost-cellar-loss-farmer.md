# Root-crop frost cellar loss - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Night pass really does shrink, regrade and notice unprotected root lots on a sub-zero night, and the Storage desk shows clamp condition, temperature and storability, but no frost alert, exposure estimate, protection dialog or grade history exists in Guided Farm.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.e2e.ts` · 10 expected · 3 unexpected · 0 flaky · 179 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The cellar card shows each lot's temperature, protection condition, quantity and grade… | UNEXPECTED FAIL | Error: root lots are published as their own rows · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-62-r-81309--grade-before-a-cold-night-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-62-r-81309--grade-before-a-cold-night-/error-context.md) |
| The frost night is shown with a forecast band and an estimated loss per lot | UNEXPECTED FAIL | Error: POST /sessions/a13407e5-493d-4f9a-a08e-771911d05d30/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_64a766ba-ac5f-47cc-9d41-ab0d300bc9fb","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_weather_forecast","message":"Unknown argument days"}]}} · expect(received).toBe(expected… (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-62-r-4f461--an-estimated-loss-per-lot-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-62-r-4f461--an-estimated-loss-per-lot-/error-context.md) |
| Protection changes the persisted condition and measurably reduces the settled loss | gap holds | gap: there is no protection action wired on the lot, so neither the persisted clamp condition nor a reduced settled loss can be observed (storage-desk.tsx:611-625; storage.ts:273-362); protection is a label that skips the frost write regardless of the recorded cellar temperature, and the readings are free caller claims (RC-4, RC-5) [assertion: Error: expect(locator).toBeVisible() failed] |
| The night applies the loss once and regrades the lot, with the cause in the lot history… | gap holds | gap: there is no grade history with cause and no applied-once loss line - the lot carries only its current grade and the notice has no before/after or lot link (crop-quality.ts:480-534); the writer is real, but one capped 5% night cannot reach the 10% grade step (RC-8) and the lot write has no once-key (RC-7) [assertion: Error: expect(locator).toBeVisible() failed] |
| The regraded lot prices at the lower grade on the sale ticket, and any… | gap holds | gap: no sale ticket attributes a frost regrade, and no protected-versus-exposed comparison states whether the engine ran it (market-depth.tsx:107-213); the only paired lenses are standing-crop proxies, so no root-storage counterfactual exists (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| The protection dialog uses a lot picker and a cover-type select; the heat target is… | gap holds | gap: there is no protection dialog with a lot picker, cover-type select or a bounded heat target in °C - the paid cover cost is fixed at 1,200 cents and only appears after the call (storage.ts:275) [assertion: Error: expect(locator).toBeVisible() failed] |
| The night's loss estimate is visibly distinct from the morning's settled tonnes and… | gap holds | gap: no estimate-versus-settled distinction exists, and an unread lot temperature is simply omitted, which reads as safe rather than unknown (lot-quality.ts:449-459) [assertion: Error: expect(locator).toBeVisible() failed] |
| The protection receipt stays in the dialog after confirm, and the deal - loss avoided… | gap holds | gap: no protection receipt exists, and the loss-avoided-versus-cost deal is never shown before Confirm [assertion: Error: expect(locator).toBeVisible() failed] |
| The lot rows at 360 px do not overflow horizontally, the Protect button is 44 px, and… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-62-r-327d4-clean-with-the-dialog-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-62-r-327d4-clean-with-the-dialog-open-/error-context.md) |
| A test names the behaviour: covering a clamp before a cold night changes the persisted… | gap holds | gap: clamp covering does not exist on the lot, so the persisted condition change and the lower settled loss cannot be demonstrated; a protected label does skip the frost write in the engine (stage 4), but the label is free by default and unlinked to temperature [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The cellar card shows each lot's temperature, protection condition, quantity and grade…` fails before its gap marker: Error: root lots are published as their own rows · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false.
- **New truth** - `The frost night is shown with a forecast band and an estimated loss per lot` fails before its gap marker: Error: POST /sessions/a13407e5-493d-4f9a-a08e-771911d05d30/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_64a766ba-ac5f-47cc-9d41-ab0d300bc9fb","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_weather_forecast","message":"Unknown argument days"}]}} · expect(received).toBe(expected….
- **New truth** - `The lot rows at 360 px do not overflow horizontally, the Protect button is 44 px, and…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- `get_storage_status` is the tool behind `root lots are published as their own rows`: `rootLots` is not an array (`Array.isArray` is `false`), while the Storage desk renders `Storage status`.
- The forecast failure is a rejected tool argument: `get_weather_forecast` does not accept `days` (`Unknown argument days`), so the seven-day band cannot be read, and the internal tool name and argument are exposed in the API error text.
- Axe's blocking list holds one entry inside the Farm office Storage dialog: `label-content-name-mismatch: Elements must have their visible text as part of their accessible name`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A cellar readout per lot: temperature, clamp/store condition, quantity and grade, with the frost exposure threshold shown before a cold night.
- An exposure estimate from the night minimum and the lot's protection - estimate before the night, settled tonnes and grade after.
- Protection that changes the persisted condition: a clamp cover or heated store that measurably avoids loss, with its cost.
- One honest writer: the night applies the loss once and regrades the lot, never a bare notice with unchanged bushels.
- Honest pricing of the regraded lot at every outlet, and a protected-versus-exposed season comparison only if the engine can run it.
- A protection dialog with a lot picker, cover-type select, cover count stepper, and a heat target bounded in °C and defaulted to the frost-safe setting.
- A receipt in the dialog after confirm and the deal (loss avoided versus cost) visible before Confirm.
- An honest unavailable state when a lot temperature was not read, never a zero.
- Accessibility: °C with a band, tabular tonnes and grades, icon-plus-text badges, no shivering animation, 360 px wrapping row, 44 px Protect target.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cellar readout per lot | partial | partial | partial | Root lots publish storability, curing days, loss, holding temp/RH, ventilation and clamp condition (`observe-views-slices.ts:205-216`); the passport prints the ones it receives (`lot-quality.ts:375-540`), but `clampCondition` is not in the passport input type (`lot-quality.ts:380-412`) and only appears as a hint row (`storage-desk.tsx:263`) |
| Threshold before a cold night | no | no | no | No root-store threshold is shown; the weather strip prints `tMinC` and its band per day (`weather-strip.tsx:40-55`) |
| Exposure estimate (before/settled after) | no | no | no | `rootFrostExposureLossPct` exists (`crop-quality.ts:469-477`) but no projection reads it; the settled notice is the only trace (`crop-quality.ts:500-520`) |
| Protection changes persisted condition | partial | yes | no | `protect_clamp` is a `manage_storage` sub-action (`action-fields.ts:191,715-730`) priced in `protectClampPaid` (`storage.ts:273-362`); the Guided structure detail only wires actions whose tool name matches `/protect/` (`storage-desk.tsx:611-625,770-775`) |
| Loss applied once and regraded | yes | yes | partial | One Night writer in `advanceStoredCropQuality` (`crop-quality.ts:1470-1530`) and `applyRootFrostExposure` (`crop-quality.ts:480-534`), called at Night when a frost event is active (`agronomy.ts:2213-2220`) |
| Grade history with cause | no | no | no | No `gradeHistory` exists anywhere in engine or client; the lot carries only its current grade |
| Sale ticket attributes the regrade | partial | partial | partial | The market depth ticket and quality detail show grade and discount (`market-depth.tsx:107-213,468+`); no line names the frost night |
| Frost night alert | no | no | no | `ROOT_FROST_EXPOSURE` maps to `configure_root_store` (`observe-alerts.ts:4454`), but the notice is only visible as an inbox line (`journal-panel.tsx:692-712`) |
| Honest unavailable temperature | no | no | no | A lot without `holdingTempC` simply omits the row (`lot-quality.ts:449-459`) |
| Protection cost preview | no | partial | no | The paid cost is fixed at 1,200 cents (`storage.ts:275`) and only appears after the call |
| Heat the store | no | partial | no | `configure_root_store` records temperature/RH/ventilation (`storage.ts:3201-3260`); no Guided dialog exists |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The Storage desk has no root-cellar card: root lots appear inside a generic structure list and lot passport (`storage-desk.tsx:680-800`), with no per-lot frost badge, threshold or exposure line.
- The 4-10 °C root band is only prose in the lot hints (`lot-quality.ts:574-580,833-880`); it is never a gauge, and no night minimum is compared with it.
- `applyRootFrostExposure` settles a real tonnes and grade loss (`crop-quality.ts:480-534`) yet the player only meets it as an inbox notice with no before/after and no lot link.
- The clamp condition multiplier - 1.8 warm, 2.4 wet, 3.0 frozen (`crop-quality.ts:266-273`) - is invisible, so protection's value cannot be weighed.
- `protect_clamp` is buried in the Manual `manage_storage` form (`action-fields.ts:191,715-730`); the Guided desk's Protect button is keyed to structure tools, not the lot action (`storage-desk.tsx:611-625`).
- No protection dialog, no cover-type picker, no cover count, no bounded heat target, no cost preview and no receipt.
- The frost event gate is engine-side (`agronomy.ts:2213-2220`): the UI neither warns before it nor says the exposure only settles during a frost event.
- No grade history or cause line, so a regrade can only be blamed on the market.
- The notice's enabling tool (`configure_root_store`) is shown as a raw tool name in the inbox (`journal-panel.tsx:703-718`).
- No season comparison of protected versus exposed lots, even as a labelled summary.
- A missing temperature read renders as an absent row, which reads as safe rather than unknown.

## Proposed UX

- **Root cellar card** on the Storage desk, one row per root lot: `Potatoes 42 t · grade B · 3 °C · clamp open · storability 0.68`, a frost badge `Tonight -6 °C - exposed` when the forecast minimum is below the threshold, and a single action `Protect` per row.
- **Frost night strip** above the rows: `Tonight -6 °C (band -9 to -3) · 2 lots exposed · estimated loss 8% and 5%` with the band always shown and the estimate labelled; it says `No frost event is forecast - exposure is not settled tonight` when the event is inactive.
- **Protection dialog**: lot picker showing crop, tonnes, grade and temperature; a cover-type select (straw, tarp, heated store) with the cover count stepper; a heat target number input bounded between the store floor and ceiling and chipped in °C, defaulting to the frost-safe setting; a live cost line.
- **Deal block above Confirm**: `Tonnes at risk 42 t · grade B`, `Estimated loss avoided 8% -> 2% (estimate)`, `Cost $12`, plus `What this does not protect against: prolonged -10 °C`.
- **Receipt in the dialog**: `Clamp 3 covered · $12 · exposure after 2% (estimate)` with `Protect another lot` before Done.
- **Lot detail**: quantity, grade, value, temperature, clamp condition and a grade-history list - `12 Nov: regraded A to B after -6 °C night, clamp open` - fed by a new engine projection.
- **Sale ticket**: the grade line names the cause when the grade was regraded, and the net shows the lower grade once.
- **Empty state**: `No root lots in storage. Harvest potatoes or beets to fill the cellar.`

## Data and server needs

- A per-lot frost exposure projection for tonight: forecast minimum band, lot temperature (or an explicit unread state), clamp condition, protection and the estimated loss percentage from `rootFrostExposureLossPct` (`crop-quality.ts:469-477`).
- A grade-history projection from persisted regrades (none exists today), with day, from/to grade, cause and lot id.
- `clampCondition`, protection and storability in the lot passport payload (`_elysia/app/src/sessions/observation.ts:460-490` already forwards `clampCondition`; the client pass-through is missing, `lot-quality.ts:380-412`).
- The frost-safe store floor and ceiling per structure, and the protection cost, so the heat input can be bounded and priced.
- The Night minimum band from the weather engine, not a single low, and an `event active` flag so the UI can say whether exposure will settle.
- The post-regrade lot value and grade on the notice, so the inbox line can show `42 t -> 40.2 t, grade B -> C`.

## Accessibility

- Keyboard path: Storage desk -> lot row -> Protect -> dialog fields -> Confirm -> receipt, with focus returning to the same lot row.
- Temperatures carry °C and the band; tonnes, grades and money use tabular figures; the frost badge is icon plus text.
- Reduced motion: the morning lot settles in place with no shivering or shake animation.
- Plain copy on first use: `clamp` (a covered heap of roots), `regrade` (the buyer's grade drops) and `exposure` (time spent below the frost line).
- At 360 px each lot row wraps to two lines (crop and tonnes; temperature, clamp word and grade) with no horizontal overflow, and Protect stays 44 px.
- The frost badge and grade chips have accessible names that match their visible words; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** harvested crops can still spoil, and cold damages living tissue.
- **Likely misconception:** "Once harvested, the crop is safe" - the cellar card and the frost strip show storage as a living risk.
- **First success:** covering a clamp before a cold night and keeping the grade.
- **Teaching order:** cellar readout -> threshold -> exposure -> protection -> regrade -> sale ticket.
- **Safe practice:** practice mode with a guaranteed cold night and a free cover.

## Usability risks

- **The store is assumed safe because it is indoors** - prevention: temperature and exposure shown every cold night; recovery: the alert and the morning lot.
- **Protection is assumed complete** - prevention: `reduces exposure` with a residual estimate; recovery: the morning lot.
- **The regrade is blamed on the market** - prevention: grade history names the frost night; recovery: the sale ticket attribution.
- **The loss is read as double-counted** - prevention: one settled loss line per night with an `applied once` note; recovery: the lot history.
- **Heating is disabled with no reason** - prevention: the Heat option stays listed, disabled, with `no power to this store` and a generator link; recovery: the journal keeps the refusal with its enabling action.
- **A missing temperature read is treated as warm and safe** - prevention: `temperature not read` with exposure `unavailable`, never 0%; recovery: the protection dialog refuses to price a loss it cannot estimate.

## Emotional experience and pacing

- **Before:** watchful - the cellar is a second harvest to protect.
- **During:** a cold-night scramble with a clear deadline and two verbs.
- **After:** relief when the lots hold, and a fair, quiet loss when they do not.
- **Peak and ending:** the peak is the morning lot readout; the ending is the sale ticket. Remove panic: no alarm, just a deadline.

## Juice and feedback moments

- **Frost alert for the cellar** (level 1): the badge appears on each lot row with the band; reduced motion: static; sound: none.
- **Morning lot settles** (level 2): tonnes and grade settle in row order with the loss line; reduced motion: all at once; sound: none.
- **Protection holds** (level 3, milestone): the badge clears with one soft fade; reduced motion: final state; sound: one quiet cellar-door thud, opt-in.
- **Sale ticket** (level 2): the net counts to its value, skippable, ending on the settled number.

## Open questions

- Is the loss best felt as tonnes, as grade, or as money on the lot row?
- Should the threshold read as a temperature or as a "risk tonight" word?
- How much must a heated store cost before the choice is interesting?
- Is a season comparison meaningful if the engine cannot run a protected counterfactual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The cellar card shows each lot's temperature, protection condition, quantity and grade before a cold night.
- [ ] The frost night is shown with a forecast band and an estimated loss per lot.
- [ ] Protection changes the persisted condition and measurably reduces the settled loss.
- [ ] The night applies the loss once and regrades the lot with the cause in the lot history - never a notice alone.
- [ ] The regraded lot prices at the lower grade on the sale ticket, and any protected-versus-exposed comparison says honestly whether the engine ran it.
- [ ] The protection dialog uses a lot picker and cover-type select; the heat target is bounded in °C, unit-labelled and defaulted to the frost-safe setting.
- [ ] The night's estimate is visibly distinct from the morning's settled tonnes and grade, and a missing temperature read shows unavailable, not zero.
- [ ] The protection receipt stays in the dialog after Confirm, and loss avoided versus cost is visible before Confirm.
- [ ] At 360 px the lot rows do not overflow horizontally, Protect is 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: covering a clamp before a cold night changes the persisted condition and the settled loss is lower than the unprotected estimate.

## Core dependencies (out of scope)

- Frost exposure loss, the cellar condition multiplier and regrading are engine computation (`crop-quality.ts`); the UI displays them and never recomputes.
- Whether the Night tick applies the loss and regrades the lot is engine behaviour gated on an active frost event (`agronomy.ts:2213-2220`); the UI reports the settled lot.
- Market pricing by grade is a market system (`market-sale-paths.ts`); the UI shows the ticket it settles.
- Night minimum temperatures come from the weather engine; the UI always shows the band, never a false precise low.
