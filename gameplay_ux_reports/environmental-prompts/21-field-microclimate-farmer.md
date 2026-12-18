# Field microclimate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/21-field-microclimate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with one real new finding: the current Field environment board already prints each field's frost-pocket offset, relative elevation, drydown rate and hail multiplier on a single line (`src/_astro/src/components/game/field-desk.tsx:1285-1295`, fed by `:1066-1188`), and the same block carries season rain against a regional normal with an explicit "estimate ... not a forecast" note (`:1270-1284`). The decisive gap is that a *partially published* profile is silently completed with neutral numbers: when one microclimate member is absent the row writes `elevation ?? 0`, `frost ?? 0`, `drydown ?? 0`, `hail ?? 1` (`field-desk.tsx:1171-1177`), so a missing value reads as a real "no frost pocket, ×1 hail". There is still no per-field compare strip, hail swath card, drydown chart or sortable harvest planner; the closest surfaces are the one-line readout, the crop desk's moisture gauge and the generic year-strip `WorkWindowStrip` (`src/_astro/src/components/game/crop-desk.tsx:2060-2152`; `src/_astro/src/components/game/work-window-strip.tsx:15-70`).

## What the prompt asks for

- Each field's frost-pocket offset, relative elevation, hail multiplier and drydown rate in plain words, with a word for what each means.
- One regional forecast resolving into different per-field values, with the offset that explains each gap.
- A frost explanation: the cold-night minimum shifts by pocket and elevation, with the stand risk attached.
- A hail swath card that shows fields hit differently by the same swath and attributes the difference to the multiplier.
- A drydown chart with per-field moisture lines, an equilibrium line and a shaded harvest-safe band.
- A harvest planner that sorts fields by moisture, frost risk or expected grade, with a frost gate that locks with a reason.
- A harvest receipt carrying field, moisture, grade, dockage and gate state, with the planner row updating from it.
- Warnings that name the field and number for frost nights, high-multiplier hail swaths and fields drying past the safe band.
- Empty/unavailable states that distinguish "no profile" from "profile not explicit" and "cannot be projected".
- Keyboard and button semantics for sorting and reordering, plus a text equivalent for the drydown chart.
- Brief Manual forms and AI-cockpit views with per-field values, called tools and rejected codes.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a compact generic row or another desk; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four microclimate traits visible | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1289-1294` one line: elevation m, frost pocket °C, drydown %/day, hail ×N; `:1048-1064` type; `:1097-1100` reads the members. |
| Trait explained in plain words | no | no | no | The line is a compact crowded readout (`field-desk.tsx:1289-1294`); `src/_astro/src/game/glossary.ts` has no frost-pocket, drydown or hail-multiplier term (it has `harvest-window` at `:103-108`). |
| Regional → per-field resolution with cause | partial | partial | partial | `field-desk.tsx:1270-1284` season rain against a regional normal with the gap and "estimate against a regional average, not a forecast"; no per-field temperature resolution. |
| Frost night / stand risk | partial | partial | partial | `field-desk.tsx:1290-1291` frost pocket °C; `src/_astro/src/game/season-plan.ts:332-336` heat/cold danger warnings; `src/_astro/src/game/suggestions.ts:82-99` frost → spray suggestion. |
| Hail swath card and multiplier attribution | partial | no | no | `field-desk.tsx:1292-1293` `hail ×N` only; no swath map. The Disaster desk carries hazard events, not per-field multiplier attribution (`src/_astro/src/components/game/disaster-desk.tsx:68-156`). |
| Drydown trajectory and safe band | partial | no | no | `src/_astro/src/components/game/crop-plan.ts:663-763,893-903` `drydownPctPerDay` estimate; `crop-desk.tsx:2086-2125` a moisture gauge with safe-storage/market/severe bands; no multi-line chart or equilibrium line. |
| Sortable harvest planner with frost gate | no | no | no | `crop-desk.tsx:2060-2152` is a readiness list (`Ready`/`Not ready` at `:2077-2079`), not a keyboard-sortable order; `src/_astro/src/components/game/work-window-strip.tsx:15-70` is a crop-year strip, mounted at `src/_astro/src/components/game/perennial-desk.tsx:480`. |
| Harvest receipt with moisture, grade, dockage, gate | partial | partial | partial | Generic action dialog receipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1095`) and settlement lines (`src/_astro/src/game/settlement-preview.ts:88-118`); no field/moisture/gate row. |
| Missing profile vs explicit profile | partial | partial | partial | `field-desk.tsx:1285-1287` "Microclimate profile not published." only when the whole block is absent; `:1289` prints "(explicit)" when set; partial members become `0`/`1` at `:1171-1177`. |
| Spray/drift stop on the field | partial | partial | partial | `field-desk.tsx:1301-1317` prints `workWindowStatus (workWindowCode) · drift CODE risk N / tolerance N` — raw codes on a player surface. |
| Truncation and empty states | partial | n/a | n/a | `field-desk.tsx:1200` slices to six fields with "Showing 6 of N" at `:1321-1323`; `:1697-1701` "No field actions are available right now." |
| Named fields, not ids | no | partial | partial | `field-desk.tsx:1219,1215` and `:1514-1524` use `fieldId`/`Copy id`; `field-stand-card.tsx:461` similarly. Engine fields carry only an id. |
| 360 px, aria, reduced motion | partial | n/a | n/a | `field-desk.tsx:759-797` caption/scope, `:902-905` `role="img"` strip label, `:1236-1250` `MetricGauge` label; reduced motion `global.css:216-236`; buttons `src/_astro/src/components/ui/button.tsx:21-31` are 24–36 px. |
| Season recap field comparison | no | no | no | Recap weather is rain, gap, regime, heat dome (`src/_astro/src/game/season-recap.ts:393-452`), no field table. |

## Gaps

- **A partial profile is laundered into neutral numbers.** `fieldEnvironmentRows` checks only whether *any* of the four members exists, then defaults the rest (`field-desk.tsx:1165-1177`). A field with a frost pocket but no published hail multiplier displays `hail ×1`, indistinguishable from a genuine 1× rating. This is exactly the "missing value read as zero" risk the prompt calls out, and it is stronger than the old report's claim that only the whole block was handled honestly.
- **Not a field forecast.** The board shows a regional-normal rain comparison (`field-desk.tsx:1270-1284`) but never resolves one dawn forecast into two thermometers with the pocket/elevation offset named. Manual `WeatherCard` shows today's wind and humidity (`src/_astro/src/components/play/weather-card.tsx:102-109`), but Guided `WeatherStrip` shows neither (`weather-strip.tsx:43-67`).
- **No hail swath story.** `hail ×N` is a naked multiplier (`field-desk.tsx:1292-1293`); there is no swath outline, no field-by-field damage table and no attribution sentence. The Disaster desk's event card shows severity, affected systems and a compound factor (`disaster-desk.tsx:86-90`), not a per-field multiplier.
- **Drydown is a projection with no chart.** `crop-plan.ts:893-903` emits a drydown estimate, and the crop desk has a single moisture gauge with bands (`crop-desk.tsx:2086-2125`), but nothing draws one line per field toward an equilibrium line or marks the harvest-safe band over time. `observation.ts:5931-5934` publishes `drydownPctPerDay` only when non-null, which the client should surface as "cannot be projected" rather than a slow rate.
- **Harvest sequencing is absent.** The crop desk readiness list has no sort control and no reorder (`crop-desk.tsx:2060-2152`); `plan-tray.tsx:72-90` has move-up/down buttons for the plan, but no field order with announced positions. A frost-gated field therefore cannot block a numbered confirm order.
- **Raw codes on the player surface.** `field-desk.tsx:1301-1317` renders `workWindowCode` and `driftCode` verbatim with `driftRisk` and `driftTolerance`, so a student reads a code instead of "closed — ground too wet" or "drift near tolerance".
- **Fields are ids.** `field-desk.tsx:1219,1215`, `:1514-1524` and `field-stand-card.tsx:461` show raw ids; the engine field has no name field, so a canonical label has to be projected.
- **Six of N fields are shown.** `field-desk.tsx:1200,1321-1323` truncates the board; the most frost-prone field may be outside the first six, and there is no "show all" path from the board.
- **No glossary support.** `glossary.ts` lacks frost pocket, elevation, hail multiplier and drydown; only `harvest-window` (`glossary.ts:103-108`) is present.
- **Target sizes.** The board's action button is `size="sm"` (`field-desk.tsx:418-430`) → 28 px (`button.tsx:21-31`), below 44 px.

## Proposed UX

- **Add a Microclimate tab to the existing Field desk**, reusing `WorkspaceTabs` (`src/_astro/src/components/common/workspace-tabs.tsx:15-90`), not a new desk. Move the existing one-line readout into a profile card with four labelled rows and first-use sentences: `Frost pocket — 1.8 °C colder on still nights (estimate)`, `Elevation — +12 m`, `Hail risk — 1.4× the regional swath (estimate)`, `Drydown — 1.1 %/day faster than the county (estimate)`. When a member is missing show that row as `not published`, never `0` or `×1` (`field-desk.tsx:1171-1177` is the bug to fix).
- **Morning compare strip.** Under the profile, show two or three field thermometers for the same dawn with the regional forecast as a reference line and the pocket/elevation offset printed beside each gap. Feed it from projected `field.dawnMinC` and `regionalMinC`; never recompute the offset on the client.
- **Hail swath card.** Draw the swath path over the existing farm map (`src/_astro/src/components/game/farm-board.tsx`) and show a per-field damage table with the multiplier and the same swath id in words. Rows use icons + names; the multiplier carries an `estimate` tag.
- **Drydown chart with a text twin.** One line per field, days on x, moisture % on y, an equilibrium line and a shaded harvest-safe band. Provide a `<table>` equivalent with field/day/moisture/band, as the prompt requires, and snap to final lines under reduced motion.
- **Harvest planner in the Crop desk.** A keyboard-sortable list by moisture, frost risk or expected grade using move up/down buttons that announce the new position (`aria-live="polite"`). The confirm dialog lists numbered rows with moisture, gate state and expected grade plus a machine picker; a locked row carries `Riverbend — 2 °C below the harvest threshold; next safe window day 118`.
- **Receipt from the plan.** The harvest order ends in the existing `ActionDialog` receipt stage (`action-dialog.tsx:1043-1095`) with field, moisture, grade, dockage and gate state; the planner row updates from that receipt, not from a toast.
- **Warnings with numbers.** Reuse `NotPublished` (`game-ui.tsx:213-226`) and the journal inbox for `Frost night: Riverbend pocket −2 °C, below the 4 °C threshold; next safe window day 118` and `Hail swath crossed East 40 at ×1.4; 12% damage posted`.
- **Names.** Show `Field F-001 · 40 ac · Corn` using a projected label; keep ids in records and "Copy id" only in technical detail.
- **Primary flow:** Field desk → Microclimate tab → read profile rows → compare this morning → check hail/drydown → open harvest planner → sort → confirm → read receipt → find the row in the recap.

## Data and server needs

- Project a typed `microclimate` block with each member optional and an `explicit` flag; keep `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier` as separate optional numbers so the UI can distinguish absent from neutral (`src/_astro/src/components/game/field-desk.tsx:1048-1064` currently defaults at `:1171-1177`).
- Project per-field dawn min, regional min and the published offset; label the basis settled/estimate. `WeatherDayView` already carries wind/humidity/solar (`src/_elysia/app/src/protocol.ts:3685-3707`) but no per-field resolution.
- Project hail swath id, path and per-field damage with the multiplier; keep it inside the record cap (`src/_elysia/app/src/sessions/records.ts:167,216-232`) or give it a typed desk view.
- Project a drydown series per field with `basis` and an explicit `cannotBeProjected` reason; today `observation.ts:5931-5934` only passes a non-null rate.
- Project harvest gate state with `fieldTempC`, `thresholdC` and `nextSafeDay` as engine values; never compute a threshold in the client.
- Add a canonical field label to the observation, since `src/farmbench/engine/state/field-state.ts` has only an id.
- Translate `workWindowCode` and `driftCode` into cause/band words at the projection boundary, reusing the cause map in `weather-strip.tsx:25-41` and `language.ts` codes; keep raw codes in a technical detail only.
- Privacy: field names and maps are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:26-45` and do not expose operator identity in student receipts.

## Accessibility

- Keyboard path: Field desk → Microclimate tab → profile rows → compare → planner → confirm. `WorkspaceTabs` already provides roving tabindex and Arrow/Home/End (`workspace-tabs.tsx:34-90`).
- Names match visible content: a profile row's accessible name must be its full sentence, `Frost pocket: 1.8 C colder on still nights`; the drydown chart needs a caption and a sibling table.
- Colour is never the only carrier: temperature differences use sign and the word "colder"; the frost gate uses a lock icon plus text; the hail swath uses an outline and a label.
- Tabular figures with units: °C, m, %/day, ×N and % moisture (`field-desk.tsx:1289-1294`); extend `aria-valuetext` on the moisture gauge (`game-ui.tsx:190-198`) with the safe band and gate state.
- Reduced motion: drydown lines appear in full and the hail swath does not shake; `global.css:216-236` already disables keyframe classes.
- 360 px: the tab, compare strip and planner reflow to one column with no horizontal overflow; give sort, reorder, gate and confirm controls 44 px min-height (current buttons are 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check the new tablist, the chart's text twin, the numbered order list and the confirm dialog for duplicate ids and unlabelled controls.
- Plain copy: add glossary terms for frost pocket, elevation, hail multiplier and drydown (`glossary.ts` currently lacks all four).

## Player mental model and learnability

- **Prerequisites:** fields differ in position and soil; frost and hail hit unevenly; grain loses moisture after rain at different rates.
- **Likely misconception:** the regional forecast is the field forecast. The compare strip shows one forecast with two thermometers and names the offset; the profile card never defaults a missing trait to zero.
- **First success:** predicting which field frosts first and seeing the compare strip confirm it with the offset printed.
- **Teaching order:** profile → morning difference → frost → hail → drydown → harvest sequencing → recap.
- **Safe practice:** Practice mode; a harvest can be previewed across fields and a frost-blocked order is never forced.

## Usability risks

- **A missing trait reads as a neutral trait** - prevention: render each absent member as `not published`, never `0`/`1` (fix `field-desk.tsx:1171-1177`); recovery: the row names the last measured day and its source.
- **Regional number taken as the field number** - prevention: every per-field value carries the offset that produced it (`field-desk.tsx:1270-1284` is the existing honest pattern); recovery: the compare strip lists the regional reference beside it.
- **Hail damage seems random** - prevention: the swath card shows path and multiplier; recovery: the field history keeps each swath and its multiplier.
- **Harvest order chosen by habit** - prevention: the planner sorts by moisture and frost risk and shows the grade difference; recovery: the recap compares the order taken with the best possible.
- **Trust risk — codes and estimates look settled** - prevention: translate codes to words and tag model values `estimate` (`field-desk.tsx:1301-1317` currently leaks raw codes); recovery: the receipt reconciles settled moisture and grade.
- **A frost gate shows a lock with no reason** - prevention: the lock carries field temperature, threshold and next safe window; recovery: the planner suggests a field that is safe now.
- **A missing drydown rate reads "will not dry"** - prevention: `cannot be projected` renders distinctly from a slow rate and keeps measured points; recovery: the chart keeps the last measured days.

## Emotional experience and pacing

- **Before:** familiarity — these fields have personalities, and the player is about to act on that knowledge.
- **During:** alertness on a frost night or before a hail forecast, then calm while sorting the harvest order.
- **After:** the satisfaction of a field-specific call, or an honest lesson from a wrong one.
- **Peak and ending:** the dawn compare after a cold night is the peak; the recap's field table is the ending. Remove the feeling that weather is unfair — every difference has a named cause and a number.

## Juice and feedback moments

- **Dawn compare resolves** (level 2): the two thermometers settle at their values and offset labels appear; reduced motion: final heights; sound: quiet morning birdsong, opt-in.
- **Hail swath crosses** (level 2): the path draws and each hit field's damage stamp lands; reduced motion: stamps only; sound: a muffled hail burst, opt-in.
- **Drydown crosses the safe band** (level 3, earned): the field line enters the band and the planner row unlocks; reduced motion: final line and row; sound: a soft grain rustle, opt-in.
- **Frost gate refuses a harvest** (level 1): the lock nudges once and the reason expands; reduced motion: reason auto-expands and takes focus; sound: none.

## Open questions

- Is a multiplier (`1.4x`) the clearest hail language, or is a risk word plus the last damage figure better for students?
- Should the morning compare be a strip of thermometers or a small table with a regional reference column?
- How much of the drydown physics can be shown before it stops being farm intuition and becomes a spreadsheet?
- Does a named field label improve learnability enough to justify a new projected field field?

## Acceptance criteria

- [ ] A student can complete a field-specific harvest decision without reading JSON, a tool name or a field id.
- [ ] Every expensive or irreversible harvest has a preview and a confirmation, and ends in an in-dialog receipt.
- [ ] The result is visible in the journal/inbox and the planner row updates from the receipt.
- [ ] Each field's four traits are visible in plain words, and a partial profile shows `not published` rather than 0 or ×1.
- [ ] A regional forecast visibly resolves into different per-field values with the offset named.
- [ ] The same hail swath damages fields differently and the card attributes the difference.
- [ ] The drydown chart shows per-field trajectories, an equilibrium line, a harvest-safe band and a text table.
- [ ] The planner is keyboard-sortable with announced positions; the confirm dialog lists numbered rows, moisture, gate and grade plus a machine picker.
- [ ] A frost-gated lock carries temperature, threshold and next safe window; a missing drydown rate reads `cannot be projected`.
- [ ] No raw work-window or drift code appears on the player surface; fields carry readable labels.
- [ ] At 360 px the Field desk and planner have no horizontal overflow, controls are 44 px targets, and axe reports no serious/critical violations.
- [ ] A test names the behaviour: a partial microclimate profile never renders a neutral default, and reordering by frost risk changes the numbered confirm order.

## Core dependencies (out of scope)

- Per-field weather resolution, frost offsets, elevation, hail damage and drydown are engine systems; the UI displays their output (`src/farmbench/engine/weather.ts:740-812,953-986`).
- Field locations and identity come from the engine; a canonical label needs a projected name.
- Harvest moisture, grade, yield and gate settlement remain engine authority; the UI attributes them, it does not calculate them.
