# Grain header (20 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-31-grain-header-20ft.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with one clear positive change since the older audit: the `IMPLEMENT_INCOMPATIBLE` code now has plain-language copy (`language.ts:646-647`), so a wrong-header refusal no longer falls back to bare words. The header is a real catalog machine with six-crop scope, three labelled prices and a 7-day lead; the engine accepts `headerId`, `mismatchOverride` and five settings with published bounds (`registry/field-work.ts:651,659`). But the guided `harvest` action exposes only machine/operator (`action-catalog.ts:264-272`), the dossier shows a static "Header & loss" readout (`machine-dossier.ts:1204-1236`), and there is no coverage strip, mismatch confirm or loss preview before the pass.

## What the prompt asks for

- Shop card: 20 ft (6.1 m), combine-mounted, crop chips for soybean, winter wheat, oats, barley, canola and dry bean, three labelled prices, 7-day delivery and starting-condition note.
- Combine/header bay showing the pair, the 1-hour switch and the crops the pair can cut.
- Harvest dialog with field status (moisture, lodging, stones, weather), settings with safe ranges, loss preview in bu and %, tank space and a destination.
- Settings panel: one slider per setting with the published window, a "why it matters" hint and current estimated loss.
- Mismatch banner naming the ~18% loss before an explicit confirm, with the loss booked into the lot afterwards.
- Pass card (acres, bushels, loss, tank fill, unload prompt), storage handoff (capacity, moisture, too-wet state, dryer shortcut) and lot card (crop, bushels, moisture, grade, attributed loss, value).
- Receipt with the loss breakdown and "Cut another field" / "Store or dry".
- Wet grain and full bins blocked with a next step; wear, repair and lay-up reachable and settled once.
- AI cockpit replays mount/switch, settings, booked loss and storage destination.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: 20 ft, crop scope, three prices, 7-day lead | partial | yes | no | `shop-dialog.tsx:139-179,455-541`; raw crop ids at `180-184`; `equipment.json:776-808` |
| Combine/header bay with 1-hour switch | partial | partial | no | `equipment-desk.tsx:1486-1525` power check; `registry/machinery-configure.ts:153` engine switch |
| Harvest dialog with field status + settings | partial | yes | partial | `action-catalog.ts:264-272` only machine/operator; settings in `registry/field-work.ts:651` |
| Settings with windows, hints, loss preview | partial | partial | no | `machine-dossier.ts:1204-1236` static `headerLoss`; `action-dialog.tsx:675-692` "More arguments" |
| Crop coverage + mismatch warning | partial | partial | no | `shop-dialog.tsx:180-184` raw scope; `language.ts:646-647` plain refusal copy; `registry-work-order-harvest.ts:404-428` gate |
| Mismatch priced in bu/$ before commit | no | partial | no | Engine gate `registry-work-order-harvest.ts:786-830`; no pre-pass estimate |
| Wet grain / full bin gates | yes | yes | partial | `crop-desk.tsx:2086-2123` moisture bands; `language.ts:322` `BIN_FULL` |
| Loss attribution / lot card | partial | partial | partial | `game/harvest-attribution.ts:239-309`; `crop-desk.tsx:1384-1405` lots + factors; no header/settings split |
| Receipt with loss breakdown | partial | yes | partial | `action-dialog.tsx:1043-1134` generic `ToolReceipt` + "Do another" |
| Shop/dialog ids hidden | partial | partial | partial | `equipment-desk.tsx:1338`; `machine-plan.ts:49`; `shop-dialog.tsx:548` id prefill |
| Storage handoff with dryer shortcut | partial | partial | no | `crop-desk.tsx:2193-2217` bins & dryer; `action-catalog.ts:834-840` `dry-grain` |
| Asset wear/service/lay-up/resale | yes | yes | no | `equipment-desk.tsx:1419-1900`; `machine-care-wizard.tsx:14-54` |
| AI trace of mount/settings/loss/storage | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- The defining header decision is not a guided UI choice: `action-catalog.ts:264-272` has `extraInputs: ['machine_id','operator']`; `headerId`, `mismatchOverride` and the five combine settings live in the engine schema (`registry/field-work.ts:651,659`) and fall into "More arguments" (`action-dialog.tsx:675-692`).
- There is no coverage strip or mismatch confirm. The refusal copy is now plain (`language.ts:646-647`), but the ~18% loss is only priced after an override is typed (`registry-work-order-harvest.ts:786-830`), never previewed in bushels or dollars before commit.
- `headerLoss` (`machine-dossier.ts:1204-1236`) reads machine facts/settings statically; it is not a live estimate that responds to reel, height, concave, fan or speed.
- No slider per setting with the published window. The engine bounds exist (concave 0-30 mm, fan 400-1500 rpm, ground speed 2-12 kph in `registry/field-work.ts:651`); `action-fields.ts:14-31` could render them but no curated field hints exist for `harvest`.
- The storage handoff is split across the crop desk (`crop-desk.tsx:2193-2217`) and a generic `dry-grain` action (`action-catalog.ts:834-840`); there is no "store or dry" step in the harvest dialog.
- Header-attributed loss is not broken out: `harvest-attribution.ts:239-309` reports pressure factors and a summed loss %, but no header/settings/mismatch split on the lot card.
- Raw ids remain in the dossier, care wizard and shop prefill (`equipment-desk.tsx:1338`, `machine-care-wizard.tsx:116`, `shop-dialog.tsx:548`).

## Proposed UX

- **Shop card:** keep the labelled Buy new / Buy used / Lease table (`shop-dialog.tsx:455-541`) and 7-day delivery; replace the raw `Crops:` id string (`180-184`) with human crop chips from `DealerMachineView.cropScope` (`protocol.ts:3388`), and add `6.1 m · 8 kph · combine-mounted`.
- **Header bay:** on the combine's dossier (`equipment-desk.tsx:1486-1525`), show a combine + mounted-header pair with valid crops as chips and a `Switch header · ~1 h field time` button prefilling `configure_machine`. This is a frontend catalog addition, not an engine change.
- **Harvest dialog:** field status first (moisture band, lodging, stones, weather), then one slider per setting with the published window marked, unit beside the value and a running loss line in bu and $. Add tank room and a destination picker; Start is disabled with the reason named.
- **Mismatch confirm:** a modal naming the field's crop, the header's scope in words and the ~18% loss in bushels and dollars, with "Switch header" first and "Cut anyway" as an explicitly worded secondary. Source the gate from `registry-work-order-harvest.ts:404-428` and the copy from `language.ts:646-647`.
- **Pass, lot and receipt:** keep tank fill separate from stored bushels; a lot card with moisture, grade and an attributed loss line, and a receipt (`action-dialog.tsx:1043-1134`) with the loss breakdown and "Cut another field" / "Store or dry".
- **Manual / AI cockpit:** Manual keeps the settings bounded on `harvest_field` (`action-fields.ts:14-31`); the AI cockpit shows mount/switch, settings and loss as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- The engine already accepts `headerId`, `mismatchOverride`, `frostOverride`, `forecastMinC` and five settings (`registry/field-work.ts:651,659`); expose them through `EXTRA_FIELDS['harvest']` in `action-fields.ts`, not a new tool.
- A live loss preview needs per-setting loss output; current `headerLoss` is static (`machine-dossier.ts:1204-1236`).
- Combine/header pair state is projected (`MachineView.headerId/attachmentId`, `protocol.ts:3475-3476`) plus `HEADER_SWITCH_HOURS` engine-side; show the switch cost in plan and receipt.
- The lot view needs a header-attributed loss field; `lot-quality.ts:369-541` has grade/moisture but no loss split.
- Crop scope is published as ids (`protocol.ts:3388`); the frontend needs human labels for chips.
- Repair quotes, downtime and auction economics are engine-owned.

## Accessibility

- Keyboard: tab through settings, arrow keys adjust sliders, Enter confirms; focus trapped and restored (`action-dialog.tsx:166`).
- Loss shown as text and number, never colour alone; the mismatch banner keeps its 18% figure beside both buttons.
- Units: bu, %, ac, kph, mm, rpm, h, $; tabular figures.
- Sliders need accessible names and value text ("Reel speed 420 rpm"); the number-control pattern in `action-inputs.tsx` pairs input, steppers and range.
- 360 px: each setting keeps slider, window marker and loss line in one column; the two-column fleet list (`equipment-desk.tsx:1269-1271`) wraps; axe clean with the harvest dialog open.
- Reduced motion settles loss tick on the exact value (`styles/global.css:216-217,263`).

## Player mental model and learnability

- **Prerequisites:** the student knows a combine needs a header and that a field has a crop, moisture and readiness.
- **Likely misconception:** any header cuts any crop. The 20 ft header covers soybean, winter wheat, oats, barley, canola and dry bean, not corn; chips and the mismatch banner must say so before the pass.
- **First success:** mount the header, set reel and height inside their windows, and cut one soybean field with the loss preview under its warning line.
- **Teaching order:** mount and switch → three prices → settings and loss → tank and storage handoff → wear and lay-up.
- **Safe practice:** a small starter field absorbs the first pass, and the loss report stays open beside the pass card.

## Usability risks

- **Buying used while reading the new price** - prevention: each price carries its own label on the same row (`shop-dialog.tsx:455-541`); recovery: receipt repeats the chosen figure and 7-day lead.
- **Forcing the header onto a crop it does not cover** - prevention: human crop chips and the 18% estimate in bu and $ before confirm; recovery: lot card attributes lost bushels to the mismatch (`language.ts:646-647` copy).
- **Trust risk — loss preview mistaken for settled** - prevention: label it an estimate and keep the graded lot card visually separate (`harvest-attribution.ts:306` labels reported loss as estimate); recovery: journal places preview beside booked loss.
- **Setting outside the window looks accepted** - prevention: window shown inline and a field error with the allowed range on blur; recovery: last valid value kept.
- **Disabled Confirm with no reason** - prevention: named precondition lines above the button; recovery: each line carries its fix.
- **Tank gauge read as stored bushels** - prevention: pass card separates tank fill from stored lot; recovery: handoff shows bushels before and after.

## Emotional experience and pacing

- **Before:** ownership and a little caution - "is this header right for this field?"
- **During:** steady focus with a small spike when the tank fills or moisture crosses the storage line.
- **After:** satisfaction at a clean lot; a clear, non-punishing explanation when loss is high.
- **Peak and ending:** unloading into the bin is the peak; the lot card with its loss breakdown is the ending. Remove the feeling of being tricked by the header.

## Juice and feedback moments

- **Mount confirm** (level 2): header slides into the combine slot and coverage chips flip; reduced motion: instant slot swap; sound: opt-in metal latch (`lib/sfx.ts:44-49`).
- **Loss preview updates** (level 1): loss figure and dollar value tick as a slider moves, with the window marker; reduced motion: same; sound: none.
- **Pass complete** (level 3): bushels count into the tank, loss bar settles and lot card rises; reduced motion: final numbers with highlight; sound: opt-in grain rustle.
- **Mismatch warning** (level 1): banner holds a steady warning tone with the 18% figure until confirmed; reduced motion: same; sound: none.

## Open questions

- Is the 1-hour header switch felt as a real cost, or does it need a visible "lost field time" line in the plan?
- Which loss source - header, settings or mismatch - do students hit first, and does the report name it in their words?
- Should the three prices default to used for a beginning farm, or stay neutral until the player compares them?

## Acceptance criteria

- [ ] A student can mount, set, cut and store grain without reading JSON or a tool name.
- [ ] The three price figures are distinctly labelled with delivery and cash-after.
- [ ] The 7-day lead and 1-hour switch are visible in plan and receipt.
- [ ] Crop scope is enforced; the mismatch case is a real, visible loss with plain refusal copy.
- [ ] Settings show safe ranges and a loss preview before cutting.
- [ ] Wet grain and full bins are blocked with a next step.
- [ ] The lot card shows bushels, moisture and grade after the pass with attributed loss.
- [ ] No raw header/combine/setting id appears; settings read as named controls with units.
- [ ] The loss preview is labelled an estimate in bu and $; the receipt keeps a loss breakdown.
- [ ] At 360 px the harvest dialog has no horizontal overflow and axe is clean; a test asserts a forced non-covering header books a real loss.

## Core dependencies (out of scope)

- Header loss, settings windows, mismatch penalties and cracked-grain dockage are engine math (`registry/field-work.ts:651`, `registry-work-order-harvest.ts:404-428`); the UI displays them.
- Whether setting windows are constants or vary with crop/weather is a core modelling question; the UI shows the published window it receives.
- Weather-derived loss inputs and lodging modelling are engine-side.
- A live per-setting loss preview and a header-attributed lot field need new engine projections; today `headerLoss` is static (`machine-dossier.ts:1204-1236`) and `harvest-attribution.ts` has no header split.
- Repair quotes, downtime and auction economics are engine numbers.
