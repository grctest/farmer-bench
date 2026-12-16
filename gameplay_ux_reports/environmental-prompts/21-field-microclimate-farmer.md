# Field microclimate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/21-field-microclimate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field environment board prints each field's frost-pocket offset, elevation, drydown and hail multiplier in one line, and the engine publishes a per-field weather profile with local-versus-regional comparison tools, but there is no Microclimate tab, morning compare, hail swath card, drydown chart or sortable harvest planner.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/21-field-microclimate-farmer.e2e.ts` · 10 expected · 5 unexpected · 0 flaky · 84 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each field's frost offset, elevation, hail multiplier and drydown rate are visible in… | UNEXPECTED FAIL | Error: POST /sessions/26b1cd20-913c-49f9-bd77-45a808571d98/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_5708aacf-bbf2-4a88-877a-c85591aa10a2","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_microclimate","message":"Unknown argument fieldId"}]}} · expect(received).toBe(exp… (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-301b8-are-visible-in-plain-words-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-301b8-are-visible-in-plain-words-/error-context.md) |
| A regional forecast visibly resolves into different per-field values with the cause… | UNEXPECTED FAIL | Error: POST /sessions/0cc7b615-3f4f-4907-8a4d-369332f493c1/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_cb9c8882-046e-4f93-b3c6-e7999d7b8d04","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_microclimate","message":"Unknown argument fieldId"}]}} · expect(received).toBe(exp… (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-71dd5-alues-with-the-cause-named-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-71dd5-alues-with-the-cause-named-/error-context.md) |
| The same hail swath damages fields differently and the card attributes it | gap holds | gap: the multiplier is engine-applied and printed as `hail ×1.4`, but no swath record, hit list or per-field damage table reaches the UI, so hail reads as bad luck (FMC-07: the background branch ignores the multiplier, and FMC-05 splits the profile identity from the swath geometry) [assertion: Error: expect(locator).toBeVisible() failed] |
| The drydown chart shows per-field moisture trajectories toward equilibrium | UNEXPECTED FAIL | Error: POST /sessions/83a44eef-ad4d-4cc5-aa1d-35b10fc1a652/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_332fc798-fb93-474b-aaf1-9326ebb1199b","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_harvest_outlook","message":"Unknown argument fieldId"}]}} · expect(received).toBe(… (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-82b59-ctories-toward-equilibrium-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-82b59-ctories-toward-equilibrium-/error-context.md) |
| The harvest planner sequences fields by moisture and frost risk, and the frost gate… | gap holds | gap: harvest readiness is one active field with reasons - there is no sortable multi-field list by moisture or frost risk, no frost gate column and no reorder control (FMC-01: the harvest frost gate is regional and ignores the field profile) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any profile value the engine does not publish shows an honest unavailable state | UNEXPECTED FAIL | Error: POST /sessions/1912e054-0068-4a14-a48a-2c7ecbc6ced1/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_2014049e-e447-41ad-9edc-34ea95b6b3c9","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_microclimate","message":"Unknown argument fieldId"}]}} · expect(received).toBe(exp… (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-56fd3-n-honest-unavailable-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-56fd3-n-honest-unavailable-state-/error-context.md) |
| The harvest order ends in an in-dialog receipt with the field, moisture, grade, dockage… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-3244e-lanner-row-updates-from-it-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-21-f-3244e-lanner-row-updates-from-it-/error-context.md) |
| The planner is keyboard-sortable and reorderable with announced positions, and the… | gap holds | gap: no harvest planner exists, so no sort or move control announces a position, and no confirm dialog lists numbered fields with moisture, gate and grade plus a machine picker [assertion: Error: expect(locator).toBeVisible() failed] |
| A frost-gated field's lock carries its temperature, threshold and next safe estimate | gap holds | gap: the frost-pocket offset is a bare number and the only frost gate is on the Nursery card - no field lock carries the field's temperature, the threshold or the next safe estimate (FMC-01: the field-level frost gate delegate has no production caller) [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing drydown rate reads "cannot be projected", distinct from a slow rate, with… | gap holds | gap: the missing drydown rate has no "cannot be projected" state, and no measured moisture points are kept beside the projection (a zero rate silently falls back to the calibrated default) [assertion: Error: expect(locator).toBeVisible() failed] |
| The Field desk at 360 px has no horizontal overflow, the planner is axe… | gap holds | gap: there is no harvest planner and no drydown chart, so neither the planner axe run nor a chart text-table equivalent can be checked [assertion: Error: no serious or critical axe violations] |
| A test names the behaviour: reordering by frost risk changes the numbered confirm order | gap holds | gap: there is no sortable harvest planner and no numbered confirm order, so reordering by frost risk cannot change it [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Each field's frost offset, elevation, hail multiplier and drydown rate are visible in…` fails before its gap marker: Error: POST /sessions/26b1cd20-913c-49f9-bd77-45a808571d98/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_5708aacf-bbf2-4a88-877a-c85591aa10a2","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_microclimate","message":"Unknown argument fieldId"}]}} · expect(received).toBe(exp….
- **New truth** - `A regional forecast visibly resolves into different per-field values with the cause…` fails before its gap marker: Error: POST /sessions/0cc7b615-3f4f-4907-8a4d-369332f493c1/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_cb9c8882-046e-4f93-b3c6-e7999d7b8d04","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_microclimate","message":"Unknown argument fieldId"}]}} · expect(received).toBe(exp….
- **New truth** - `The drydown chart shows per-field moisture trajectories toward equilibrium` fails before its gap marker: Error: POST /sessions/83a44eef-ad4d-4cc5-aa1d-35b10fc1a652/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_332fc798-fb93-474b-aaf1-9326ebb1199b","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_harvest_outlook","message":"Unknown argument fieldId"}]}} · expect(received).toBe(….
- **New truth** - `Any profile value the engine does not publish shows an honest unavailable state` fails before its gap marker: Error: POST /sessions/1912e054-0068-4a14-a48a-2c7ecbc6ced1/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_2014049e-e447-41ad-9edc-34ea95b6b3c9","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_field_microclimate","message":"Unknown argument fieldId"}]}} · expect(received).toBe(exp….
- **New truth** - `The harvest order ends in an in-dialog receipt with the field, moisture, grade, dockage…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..



### Notes
- 4 tests share one cause: the turn API rejects the `fieldId` argument the specs pass (`args: { fieldId: 'F-001' }`) - `TURN_INVALID` `"Unknown argument fieldId"` on `get_field_microclimate` (3 tests) and `get_field_harvest_outlook` (1 test).
- 1 test (`The harvest order ends in an in-dialog receipt...`) times out clicking `getByRole('dialog').getByRole('button', { name: 'Review' })`: the button is disabled while the `Apply lime` dialog has the required `Tons per acre` field empty and the implement still on `Choose...` (page snapshot).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Show the profile: each field's frost-pocket offset, relative elevation, hail multiplier and drydown rate in plain terms.
- Resolve the forecast: one regional forecast becomes per-field weather, and the player sees where it diverged.
- Explain frost: a cold night changes a field's minimum by its pocket offset and elevation, with the stand risk attached.
- Explain hail: the same swath damages fields differently by their multiplier, and the card attributes the difference.
- Explain drydown: grain moisture after rain falls at each field's rate, so the harvest window differs.
- Sequence the harvest: order fields by moisture and frost risk and see yield and moisture settle accordingly.
- Three modes: a Guided Farm Microclimate tab, brief Manual forms with field pickers, and a cockpit of the calls made and per-field values returned.
- Honest states: an implicit profile is called implicit, an unavailable drydown says it cannot be projected, and an unpublished hail multiplier is marked unavailable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field microclimate profile | partial | partial | partial | One text line per field in the capped environment board (`src/_astro/src/components/game/field-desk.tsx:1197-1324`, micro line `1284-1294`, six-field cap `1199,1321`), mapped from the observation (`field-desk.tsx:1088-1098,1166-1178`; `src/farmbench/engine/observe-views.ts:3790-3804`); `set_field_microclimate` exists only as a specialist form (`src/farmbench/tools/registry/quotes.ts:1004-1080`; `src/_astro/src/game/action-catalog.ts:2657-2680`) |
| Regional forecast resolving per field | partial | partial | partial | `get_field_microclimate` returns local rain/temperature/wind versus the regional signal (`src/farmbench/tools/registry/observability.ts:2379-2476`) and the engine composes it (`src/farmbench/engine/weather.ts:943-961`); no Guided surface shows both side by side, and `WeatherDayView` is farm-wide only (`src/_elysia/app/src/protocol.ts:3177-3204`) |
| Frost explained with stand risk | no | partial | no | The only frost gate is on the Nursery card (`src/_astro/src/components/game/nursery-card.tsx:192-213`); the frost-pocket offset is a bare number (`field-desk.tsx:1289-1290`); the field plant action has no gate |
| Hail attributed per field | no | no | no | The multiplier is applied in engine hail kill (`src/farmbench/engine/crop-kill-gates.ts:37`; `src/farmbench/engine/spatial/grid-tick.ts:929`) and printed as `hail ×1.4` (`field-desk.tsx:1291-1292`); no swath record, hit list or per-field damage table reaches the UI |
| Drydown trajectory per field | partial | no | no | The board prints `drydown 1.1%/day` (`field-desk.tsx:1291`); harvest readiness turns a crop-level rate into "about N more day(s) to the market band (estimate)" for one field (`src/_astro/src/game/crop-plan.ts:871-883`; `src/_astro/src/components/game/crop-desk.tsx:1576-1578`); no chart and no equilibrium |
| Harvest sequencing by moisture and frost risk | no | partial | no | Harvest readiness is one active field with reasons (`crop-desk.tsx:1576-1578`; `crop-plan.ts:758-900`); there is no sortable multi-field list, frost gate column or reorder control |
| Profile values labelled estimate vs explicit | partial | partial | no | The line marks `(explicit)` when the profile was set (`field-desk.tsx:1288`; `weather.ts:920-941`) but tags no value as an estimate, and an implicit profile prints engine defaults as if measured (`observe-views.ts:3790-3804`) |
| Empty state | no | n/a | n/a | No microclimate surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The profile is a sentence in a crowded board.** Six fields at a time, all microclimate values on one line (`field-desk.tsx:1199,1284-1294`); "Frost pocket: 1.8 °C colder on still nights" is never spelled out, and nothing says what a frost pocket is.
- **Defaults masquerade as readings.** `publishedFieldWeatherForField` fills `0`, `0`, `1` when the profile is implicit (`weather.ts:932-940`); the board prints those numbers without an "implicit profile" label beyond the missing `(explicit)` suffix.
- **No compare strip.** `get_field_microclimate` already returns local versus regional weather per field (`observability.ts:2400-2460`) but Guided Farm never shows the two thermometers of the same dawn.
- **No hail attribution.** The multiplier is engine-applied, yet the player sees no swath, no hit list and no per-field damage, so hail reads as bad luck.
- **No drydown chart.** The harvest planner cannot show lines toward equilibrium or the harvest-safe band; only one text estimate exists for the active field.
- **No harvest sequencing.** The planner is a single field's readiness, not a sortable list by moisture, frost risk or grade, and the frost gate with its reason is absent.
- **No confirm order.** The generic ActionDialog shows a preview but not a numbered field order with moisture, gate and grade rows plus a machine picker.
- **No in-dialog receipt for a harvest order.** The generic receipt exists (`src/_astro/src/components/game/action-dialog.tsx:86,443-460`) but the planner row is not updated from it.

## Proposed UX

- **Microclimate tab on the Field desk** with four cards, opened only for the selected field so the desk never becomes a wall: Profile, Morning compare, Hail swath, Drydown.
- **Profile card:** four rows in plain words with an icon each - `Frost pocket: 1.8 °C colder on still nights`, `Elevation: +12 m`, `Hail risk: 1.4x the regional swath`, `Drydown: 1.1%/day faster than the county` - and an `estimate` tag on each model value; an implicit profile reads `Not explicitly set - showing the engine default` instead of a bare number.
- **Morning compare strip:** two or three field thermometers for the same dawn, the regional forecast as a reference line, and one offset label per gap (`-1.8 °C frost pocket`). Fields beyond the strip stay reachable by a field picker.
- **Hail swath card:** the swath outline over field chips, the fields it crossed, and a damage table `field · damage · multiplier` where an unpublished multiplier reads `unavailable` while the damage stays.
- **Drydown chart:** moisture on Y, days on X, one line per field, the equilibrium line dashed, the harvest-safe band shaded, plus a text table equivalent. A field with no rate says `cannot be projected` and keeps its measured moisture points.
- **Harvest planner:** a sortable list (moisture, frost risk, expected grade) with move up/down buttons that announce the new position; each row shows moisture, a frost gate lock with `2 °C below threshold · next safe window day 141`, and expected grade. Confirm opens numbered rows plus a machine picker.
- **In-dialog receipt:** field, moisture at harvest, grade, dockage and gate state, with `Harvest another field` and `Done`; the planner row updates from the receipt, not a toast.
- **Empty state:** `No field has a distinct microclimate yet. Profiles appear once fields are placed.` with a link to the field map.
- **Primary flow:** Field desk -> Microclimate tab -> profile -> morning compare -> harvest planner -> sort -> confirm -> receipt -> recap comparison.
- **Progressive disclosure:** profile and simple harvest on one field; compare strip with the second field; hail and drydown after the first uneven storm; sequencing and recap once two microclimates exist.

## Data and server needs

- The published profile already exists per field (`observe-views.ts:3790-3804`); expose it in a typed `TurnContext.fields` slice with `explicit` and a basis, so implicit values are labelled, not printed as measured.
- Per-field resolved weather (tMin/tMax/rain/wind) versus the regional signal is already computed in `get_field_microclimate` (`observability.ts:2400-2460`); project it for the compare strip.
- Hail swath records: swath id, fields crossed, per-field damage and the multiplier used, with an unavailable marker when the engine withholds it.
- Per-field moisture and drydown trajectory inputs (current moisture, equilibrium, rate, source) for the chart; keep "cannot be projected" as an explicit state.
- Frost gate inputs per field: field minimum, crop threshold and next safe window estimate.
- Harvest grade and dockage preview per field, engine-settled, so the confirm rows are not UI arithmetic.
- The `set_field_microclimate` bounds are already engine-side (`quotes.ts:1018-1060`; `weather.ts:770`); the form should show them as helper text and defaults, not invent ranges.

## Accessibility

- Keyboard path: Field desk -> Microclimate tab -> profile row -> compare -> harvest planner -> sort/reorder -> confirm; focus returns to the planner row after the receipt.
- Temperature differences use sign and words ("colder"), the frost gate uses a lock icon plus text; colour is never the only carrier.
- Temperatures in °C, moisture in %, hail as `×` with tabular figures.
- The drydown chart has a text-table equivalent and each line an accessible name (`Riverbend, 18.2% now, 1.1%/day, safe band day 9`).
- Reduced motion: drydown lines appear in full; the hail swath does not shake.
- At 360 px the tab, compare strip and planner reflow to one column with no horizontal overflow; sort and reorder controls are 44 px targets.
- First-use plain copy: "frost pocket = low ground where cold air settles", "drydown = how fast grain loses moisture after rain".
- Axe serious/critical clean with the planner open; each profile row's accessible name is its visible sentence.

## Player mental model and learnability

- **Prerequisites:** fields differ by position and soil, and frost and hail hit unevenly.
- **Likely misconception:** the regional forecast is the field forecast. The morning compare shows one forecast with two thermometers and names the offset that explains the gap.
- **First success:** predicting which field frosts first and seeing the compare strip confirm it.
- **Teaching order:** profile -> morning difference -> frost -> hail -> drydown -> harvest sequencing -> recap.
- **Safe practice:** Practice mode; a harvest can be previewed across fields, and a frost-blocked order is never forced.

## Usability risks

- **The regional number is taken as the field number** - prevention: every per-field figure shows the offset that produced it; recovery: the compare strip lists the regional reference.
- **Hail damage seems random** - prevention: the swath card shows the multiplier and the path; recovery: the field history keeps each swath.
- **Harvest order is chosen by habit** - prevention: the planner sorts by moisture and frost risk and shows the grade difference; recovery: the recap compares the order taken with the best possible.
- **Trust risk: profiles are model values** - prevention: each is tagged estimate with its source and implicit defaults are labelled; unavailable multipliers are stated.
- **A frost-gated field's lock has no reason** - prevention: the lock carries temperature, threshold and the next safe estimate; recovery: the planner suggests the field that is safe now.
- **A missing drydown rate reads as "will not dry"** - prevention: "cannot be projected" renders distinctly from a slow rate, with measured moisture kept; recovery: the chart keeps the last measured points.

## Emotional experience and pacing

- **Before:** familiarity - these fields have personalities.
- **During:** alertness on a frost night or before a hail forecast.
- **After:** the satisfaction of a field-specific call, or an honest lesson from a wrong one.
- **Peak and ending:** the peak is the dawn compare after a cold night; the ending is the recap's field table. Remove the feeling that weather is unfair: every difference has a named cause.

## Juice and feedback moments

- **Dawn compare resolves** (level 2): thermometers settle at different heights and offset labels appear; reduced motion: final heights; sound: quiet birdsong, opt-in.
- **Hail swath crosses** (level 2): the path draws across fields and each hit field's damage stamp lands; reduced motion: stamps only; sound: a muffled hail burst, opt-in.
- **Drydown crosses the safe band** (level 3, milestone - first field per season): the line enters the harvest band and the planner row unlocks; reduced motion: final line and row; sound: a soft grain rustle, opt-in.
- **Decision surfaces stay level 1:** sorting and the confirm dialog never animate while a choice is open.

## Open questions

- Is a multiplier ("1.4x") the clearest hail language, or a risk word plus the last damage?
- Should the morning compare be a strip of thermometers or a small table?
- How much of the drydown physics should be visible before it stops being farm intuition?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's frost offset, elevation, hail multiplier and drydown rate are visible in plain words.
- [ ] A regional forecast visibly resolves into different per-field values with the cause named.
- [ ] The same hail swath damages fields differently and the card attributes it.
- [ ] The drydown chart shows per-field moisture trajectories toward equilibrium.
- [ ] The harvest planner sequences fields by moisture and frost risk, and the frost gate blocks with a reason.
- [ ] Any profile value the engine does not publish shows an honest unavailable state.
- [ ] The harvest order ends in an in-dialog receipt with the field, moisture, grade, dockage and gate state, and the planner row updates from it.
- [ ] The planner is keyboard-sortable and reorderable with announced positions, and the confirm dialog lists the numbered field order with moisture, gate and grade plus a machine picker.
- [ ] A frost-gated field's lock carries its temperature, threshold and next safe estimate.
- [ ] A missing drydown rate reads "cannot be projected", distinct from a slow rate, with measured moisture kept.
- [ ] The Field desk at 360 px has no horizontal overflow, the planner is axe serious/critical clean, and the drydown chart has a text table equivalent.
- [ ] A test names the behaviour: reordering by frost risk changes the numbered confirm order.

## Core dependencies (out of scope)

- Per-field weather resolution, frost offsets, elevation, hail damage and drydown are engine systems (`weather.ts:943-961`; `crop-kill-gates.ts:37`); the UI displays their output.
- Field locations and identity come from the engine.
- Harvest moisture, grade and yield settlement remain engine authority.
