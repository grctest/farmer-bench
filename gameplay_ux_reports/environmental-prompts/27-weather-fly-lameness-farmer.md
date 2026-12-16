# Weather fly lameness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/27-weather-fly-lameness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine runs real fly, lameness and hygiene penalties with paid relief and publishes a per-herd fly band, but the band appears only in a sheep-oriented panel, the lameness pressure is never published, and the footbath and fly-control verbs have no guided entry or membership dialog.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/27-weather-fly-lameness-farmer.e2e.ts` · 12 expected · 2 unexpected · 0 flaky · 70 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Fly pressure and lameness pressure appear as separate named lines with their drivers | UNEXPECTED FAIL | Error: the herd read carries the fly band and condition trend · expect(received).toMatch(expected) · Expected pattern: /flyRiskBand\|bcsTrend/ · Received string: "{\"turnId\":\"87783a2e-e075-4a23-b220-97ed7091aa40\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-27-w-2fb6a-d-lines-with-their-drivers-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-27-w-2fb6a-d-lines-with-their-drivers-/error-context.md) |
| Shearing shows its heat and fly relief and how long it lasts before confirmation | gap holds | gap: shearing has no relief countdown even though the engine gates relief on days since shear - daysSinceShear is shown but not what it buys, and no heat-recovery share is previewed (FL-07: relief is a flat 120 days ignoring the published relief months; FL-05: the published heat-recovery constant is dead) [assertion: Error: expect(locator).toBeVisible() failed] |
| The footbath dialog lists every herd that will be opted into the programme before it is… | gap holds | gap: footbath is only a manage_livestock action enum - there is no guided verb and no membership list, so no herd list is shown before a dip (FL-01: a footbath-only programme silently suppresses the fly-strike and lice/mange hazards) [assertion: Error: expect(locator).toBeVisible() failed] |
| Barn hygiene shows its band and the effect of cleaning | gap holds | gap: barn hygiene (bedding condition, pest count, overdue days) is engine state in the predation seam and the Animals desk shows no hygiene band or cleaning effect (FL-02: hygiene never reaches lameness or husbandry penalties) [assertion: Error: expect(locator).toBeVisible() failed] |
| A penalty event names its pressure, its size and the herd | gap holds | gap: herd alerts and welfare components exist, but no event names a fly-strike or lameness penalty with its size and herd (FL-01: a footbath-only programme removes the fly-strike penalty entirely) [assertion: Error: expect(locator).toBeVisible() failed] |
| Condition drift is attributed to managed or unmanaged pressure | UNEXPECTED FAIL | Error: the condition trend is published · expect(received).toContain(expected) // indexOf · Expected substring: "bcsTrend" · Received string: "{\"turnId\":\"ff7bb759-266b-4885-b7e3-78e6d3e1152b\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-27-w-77a00-aged-or-unmanaged-pressure-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-27-w-77a00-aged-or-unmanaged-pressure-/error-context.md) |
| Herd, crew, solution and day are pickers; the footbath herd membership is a… | gap holds | gap: no footbath form exists with a solution select and a herd membership multi-select defaulting to none - the programme state is invisible [assertion: Error: expect(locator).toBeVisible() failed] |
| Shearing shows relief duration in days and its cost on the preview, and the receipt… | gap holds | gap: the shearing preview shows no relief duration in days and no relief cost, and no receipt records an expiry day (FL-07: the relief window ignores the published relief months) [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled footbath or shearing option states its reason and links to the enabling… | gap holds | gap: no footbath option exists, and the shearing dialog states no ineligibility reason with a link to the enabling action [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the health card and dialogs have no horizontal overflow, and the pressure… | gap holds | gap: there is no health card and no pressure meter, so neither the 360 px fit nor a name with value and threshold can be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the footbath dialog open | gap holds | gap: there is no footbath dialog to open, so axe cannot be run against it [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Fly pressure and lameness pressure appear as separate named lines with their drivers` fails before its gap marker: Error: the herd read carries the fly band and condition trend · expect(received).toMatch(expected) · Expected pattern: /flyRiskBand|bcsTrend/ · Received string: "{\"turnId\":\"87783a2e-e075-4a23-b220-97ed7091aa40\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".
- **New truth** - `Condition drift is attributed to managed or unmanaged pressure` fails before its gap marker: Error: the condition trend is published · expect(received).toContain(expected) // indexOf · Expected substring: "bcsTrend" · Received string: "{\"turnId\":\"ff7bb759-266b-4885-b7e3-78e6d3e1152b\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".



### Notes
- 2 tests share one cause: `get_herd_status` returns no `details` - `/flyRiskBand|bcsTrend/` and `"bcsTrend"` are absent from results `[{"ok":true,"name":"get_herd_status"}]`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The month's heat and wet profile and the fly and lameness pressure on the herd card before penalties land.
- Fly-strike and lameness as separate, named penalty lines, never one mystery health drop.
- Shearing, footbath and barn hygiene each showing relief, cost and duration, and each changing herd state.
- The heat-recovery share of shearing, so the player sees what shearing buys in a hot month.
- Body-condition drift attributed to managed or unmanaged pressure, with a visible trend.
- A season recap comparing a managed and an unmanaged stretch.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Month heat/wet signal | partial | partial | no | `weather-strip.tsx:37-64` shows tMax/tMin/precip per day; no wet-month or fly-season word on the herd card |
| Fly pressure meter | partial | partial | no | `animals-desk.tsx:1205-1211` shows `flyRiskBand` as a one-line badge inside the wool panel; `observe-views.ts:4331-4343` computes off/managed/high from the 27 °C season and a 90-day control window |
| Lameness pressure | no | no | no | `livestock-husbandry.ts:547-561` scores lameness and applies a health penalty; nothing in `observe-views`/`protocol` publishes it |
| Shearing with relief | partial | partial | no | `action-catalog.ts:612-620` shear verb; `animals-desk.tsx:1156-1237` shows fleece age and clip taken; no relief days or heat-recovery share |
| Footbath with membership | no | partial | no | `manage_livestock` action enum includes `footbath` (`tools/livestock/registry-livestock.ts:238-239, 3546-3563`); no guided verb and no programme membership UI |
| Barn hygiene band | no | partial | no | Hygiene is part of the predation/care seam (`engine/predation.ts:789-820`); the Animals desk shows housing capacity only (`animals-desk.tsx:3070-3105`) |
| Condition with attribution | partial | partial | no | `animals-desk.tsx:565-594` condition gauge from `herd-plan.ts:597-644` reads health/welfare; no 30-day trend or driver |
| Separate penalty attribution | partial | partial | no | Herd alerts (`animals-desk.tsx:1723-1743`) and welfare components; no fly versus lameness lines |
| Season health recap | no | no | no | `season-recap.tsx:119-159` has weather, inputs and money only |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- `flyRiskBand` is rendered only in `WoolPanel` (`animals-desk.tsx:1205-1211`), which is a fleece tab; a cattle feedlot or dairy herd in a hot month never sees it. The health tab (`1968-1979`) shows treatments, minerals and alerts but no fly line.
- Lameness is computed and penalised (`livestock-husbandry.ts:547-561`) but not exposed; there is no score, no stale-footbath age and no "wet month" line.
- The footbath programme state (`parasiteProgramme`, last footbath ordinal at `livestock-husbandry.ts:129-139`) is invisible; the footbath action, if present in the tool browser, opens a generic form with no membership list.
- Shearing has no relief countdown even though the engine gates relief on days since shear (`livestock-husbandry.ts:217-262, 389-396`); `daysSinceShear` is shown but not what it buys.
- Barn hygiene (bedding condition, pest count, overdue days) is engine state (`predation.ts:789-820, 1078-1140`) with no Animals-desk row.
- Fly control and footbath are missing from the guided catalog while shear, deworm and vaccinate are present (`action-catalog.ts:592-640`); `language.ts` has no plain-words entry for fly-strike or footbath, and `glossary.ts` has none either.
- No season comparison of managed versus unmanaged pressure.

## Proposed UX

- Add a **Health season** card above the herd board, only in a hot or wet month: `February · hot and wet` with two meters, `Flies · near threshold` and `Lameness · high`, each with a threshold tick and a one-line driver ("27 °C days, control 40 days old" / "wet 6 days, footbath 24 days old").
- The husbandry panel lists Shear, Footbath, Clean barn and Fly control as rows with "now" status, last done, relief left in days, and the button that starts it; a row never hides behind a generic tool list.
- **Shearing dialog:** herd and crew pickers, cost and hours, and a plain line "relief for the hot months, not a permanent cure" with the heat-recovery share and its expiry day. The receipt records the expiry day.
- **Footbath dialog:** solution select with cost per dip, and a herd multi-select that defaults to none and marks herds already in the programme; the confirm repeats the full list and the warning that opting in starts the whole programme. A herd already in is disabled with "already opted in - another dip adds no relief" and a review link.
- **Barn hygiene row:** current band, what moved it, cleaning cost, and the before → after band in the receipt.
- **Condition strip:** score, a 30-day trend arrow, and the driver named as managed or unmanaged pressure.
- Scheduling takes the action and a day picker bounded to 30 days; relief is shown as days remaining, never a bare date.
- Empty state: "No seasonal pressure yet. The health card lights up when the first hot or wet month arrives."
- Season recap: a Health block comparing managed and unmanaged weeks, dips done and lame-free days.

## Data and server needs

- Publish lameness score, footbath age and wet-month flag on the herd observation (the engine already computes them in `livestock-husbandry.ts:547-561`).
- Type `flyRiskBand` in `HerdView`/`HerdDetailView` (`protocol.ts:3426-3458`) and add relief expiry, fly-window id and `flyControlDay` (`livestock-husbandry.ts:685-697`).
- Expose the parasite programme membership list and the last footbath stamp (`livestock-husbandry.ts:129-139, 390-410`) to a membership dialog.
- Publish barn hygiene band, bedding condition and pest count from the predation seam (`predation.ts:789-820`).
- Add guided catalog entries for `manage_livestock` actions `footbath` and `fly_control`, plus a joint `manage_predation action=hygiene` hygiene verb if the pen is the hygiene surface.
- Penalty attribution needs the engine's named lines (fly-strike health penalty, lameness health penalty, hygiene penalty) in the herd detail; today they are summed into health.

## Accessibility

- Keyboard path: health card → husbandry panel → action dialog → confirm; focus returns to the meter.
- Pressure and condition use words and icons, not colour; each meter's accessible name includes its pressure word, value and threshold.
- Body condition score, cost and hours in tabular figures; estimates are labelled.
- Reduced motion: meters snap to their values; fly and dust particles are decorative and can be off.
- Plain words: "fly-strike", "footbath", "hygiene band" and "body condition" are explained once and added to the glossary.
- At 360 px the husbandry rows and dialogs stack in one column with no horizontal overflow; Shear, Footbath and Clean are 44 px targets.
- Axe clean on the health card with the footbath dialog open.

## Player mental model and learnability

- **Prerequisites:** hot weather brings flies, wet ground is hard on feet, and clean dry shelter helps.
- **Likely misconception:** that a footbath is a one-herd treatment, or that shearing relief is permanent; students will underestimate both the programme scope and the decay of relief.
- **First success:** shearing in a hot month and watching the fly meter ease with the relief days shown.
- **Teaching order:** month signal → pressure meters → shearing → footbath → hygiene → condition, through one season.
- **Safe practice:** Practice mode with a small herd; actions are previewed and programme membership can be reviewed before more herds are added.

## Usability risks

- **Dipping opts more herds into the programme than intended** - prevention: the dialog lists every herd that will be opted in and defaults to none; recovery: the membership panel allows review before the next dip.
- **The penalty is blamed on the wrong pressure** - prevention: separate fly and lameness lines with their sources; recovery: the event card shows each and links to the herd record.
- **Relief expiry is missed** - prevention: a countdown and a warning three days before; recovery: the schedule action sits on the card.
- **A condition drop reads as random** - prevention: the condition strip names its driver; recovery: history shows managed versus unmanaged periods.
- **A herd already in the programme is offered again with no explanation** - prevention: disabled with "already opted in - another dip adds no relief"; recovery: the dialog offers to review membership.
- **Scheduled maintenance looks done** - prevention: the plan chip says "queued" and the husbandry row keeps its "now" status until the work order runs; recovery: the queue shows the day and a cancel.

## Emotional experience and pacing

- **Before:** seasonal awareness - the calendar says what is coming.
- **During:** purposeful maintenance, with a spike of decision when a penalty is near.
- **After:** quiet satisfaction when condition holds, and an honest reckoning when a month was missed.
- **Peak and ending:** the peak is the hot month survived with the herd in good condition; the ending is the year's health recap. Remove guilt-tripping: show the cost of a miss as a lesson, not a scolding.

## Juice and feedback moments

- **Pressure meter crosses a threshold** (level 1): the meter steps and the threshold label turns to "near", with the driver named; reduced motion: label changes in place; sound: none.
- **Shearing completes** (level 2): the fleece badge clears and the fly meter eases; reduced motion: badges and final values; sound: soft clippers, opt-in.
- **Wet month ends** (level 3, milestone): the recap counts the lame-free days and the dips done, once; reduced motion: static recap; sound: a low steady tone, opt-in.

## Open questions

- Should the pressure meters be one combined herd-health score or always two?
- How long should shearing relief last before it feels like a chore rather than a strategy?
- Is the footbath better taught as a herd action or a farm-wide programme?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Fly pressure and lameness pressure appear as separate named lines with their drivers.
- [ ] Shearing shows its heat and fly relief and how long it lasts before confirmation.
- [ ] The footbath dialog lists every herd that will be opted into the programme before it is confirmed.
- [ ] Barn hygiene shows its band and the effect of cleaning.
- [ ] A penalty event names its pressure, its size and the herd.
- [ ] Condition drift is attributed to managed or unmanaged pressure.
- [ ] Herd, crew, solution and day are pickers; the footbath membership is a multi-select that lists every herd it will opt in before confirm.
- [ ] Shearing shows relief duration in days and its cost on the preview, and the receipt records the expiry day.
- [ ] A disabled footbath or shearing option states its reason and links to the enabling action.
- [ ] At 360 px the health card and dialogs have no horizontal overflow, and the pressure meters' names include their values and thresholds.
- [ ] Axe reports no serious or critical violations with the footbath dialog open.

## Core dependencies (out of scope)

- The husbandry penalties, shearing relief, heat-recovery share, hygiene effects and condition drift are engine calibration; the UI displays them.
- The nightly herd pass owns pressure, penalties and condition; the UI previews and reports.
- Weather decides the hot and wet months; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
