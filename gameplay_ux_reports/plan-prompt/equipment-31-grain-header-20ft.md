# Grain header (20 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-31-grain-header-20ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the header is a real catalog machine, its crop scope is enforced at harvest, header loss and settings are shown on the machine dossier, and the harvest tool accepts header and combine settings, but the player-facing form hides all of that behind "More arguments" and never warns about a mismatch or previews loss before the pass.

## What the prompt asks for

- A shop card with 20 ft (6.1 m), combine-mounted, crop chips for soybean, winter wheat, oats, barley, canola and dry bean, three labelled prices, a 7-day delivery note and a starting-condition note.
- A combine/header bay showing the pair, the 1-hour switch, and the crops the pair can cut.
- A harvest dialog with field status (moisture, lodging, stones, weather), settings with safe ranges, a loss preview in bu and %, tank space and a destination.
- A settings panel where each setting has a slider, the published window, a "why it matters" hint and the current estimated loss.
- A pass card (acres, bushels, loss, tank fill, unload prompt), a storage handoff (capacity, moisture, too-wet state, dryer shortcut) and a lot card (crop, bushels, moisture, grade, attributed loss, value).
- A mismatch banner naming the ~18% loss before an explicit confirm, with the loss booked into the lot afterwards.
- A receipt with field, acres, bushels, moisture, grade, header loss, settings loss, mismatch penalty and dollars.
- An AI trace of mount/switch, settings, booked loss and storage destination.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: 20 ft, crop chips, three prices, 7-day lead | partial | yes | no | `shop-dialog.tsx:246-308`; name carries "20 ft"; crop scope prints raw ids at `304-307`; starting condition is not shown |
| Combine/header bay with 1-hour switch | partial | partial | no | `configure_machine` exists (`machinery-configure.ts:37-42`); `HEADER_SWITCH_HOURS = 1` (`engine/machinery.ts:822-825`); no bay, no switch-hours line |
| Harvest dialog with field status and settings | partial | yes | partial | `action-catalog.ts:260-268` declares only machine/operator; `harvest_field` accepts `headerId` and settings (`field-work.ts:645-682`) but they sit in "More arguments" (`action-dialog.tsx:623-692`) |
| Settings with windows, hints and loss preview | partial | partial | no | `headerLoss` renders existing settings (`machine-dossier.ts:1223-1251`; `equipment-desk.tsx:1533-1547`); no sliders or window markers; no loss preview |
| Crop coverage and mismatch warning | partial | partial | no | Engine gate `headerCompatibilityForCrop` (`application-constraints.ts:1438-1470`), catalog validation (`catalog/equipment.ts:228-236`); UI shows raw scope only; `IMPLEMENT_INCOMPATIBLE` has no `language.ts` entry and falls back to words (`language.ts:377-392`) |
| Mismatch as a real loss with dollars | partial | partial | no | Server prices the acknowledged mismatch (`registry-work-order-harvest.ts:403-427,788-830`); no pre-pass estimate in bu or $ and no confirm modal |
| Wet grain gate | yes | yes | partial | Harvest readiness moisture bands (`crop-desk.tsx:2083-2123`); `grainSaleGate` (`sale-estimate.ts:188-259`) |
| Full bin gate | yes | yes | partial | `BIN_FULL` harvest preflight (`crop-completion-harvest.ts:679-737`); `language.ts:317-318` |
| Lot card with bushels, moisture, grade, loss | partial | yes | partial | Lot passport (`lot-quality.ts:375-541`); test weight at `117-120` and `297-310`; header-attributed loss is not broken out |
| Receipt with loss breakdown | partial | yes | partial | `ReceiptStage` (`action-dialog.tsx:883-981`); harvest flavor at `873`; no header/settings/mismatch split |
| AI trace of mount, settings, loss, storage | no | no | partial | `DecisionTracePanel` only in `RunDetail.tsx:580`; tool rounds, no loss attribution |
| No raw header/combine/setting ids | partial | partial | partial | Header ids printed at `equipment-desk.tsx:271`; settings labelled by `labelFor` (`machine-dossier.ts:1107-1143`) |

Legend: `yes` = the whole requirement is visible and operable; `partial` = some of it is visible or it is buried; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

## Gaps

- The 20 ft header's defining decision - which header to mount for which crop - is not a UI choice: `configure_machine` is a generic action, and the harvest action's `headerId` is an unlabelled advanced argument.
- There is no coverage strip or mismatch confirm. A wrong header is refused with `IMPLEMENT_INCOMPATIBLE` and a generic sentence; a forced mismatch needs `mismatchOverride` typed under More arguments, so the 18% loss is never previewed in bushels or dollars.
- Settings (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`) have engine bounds (`field-work.ts:650-682`) but no sliders, window markers or per-setting loss hint.
- Header loss exists as a static readout of the machine's current fields (`machine-dossier.ts:1223-1251`), not a live estimate that responds to settings.
- The 1-hour switch is charged to the bound order (`machinery-configure.ts:595-640`) but is invisible in plan and receipt.
- No header wear/lay-up story beyond the generic machine dossier and winter banner (`equipment-desk.tsx:1082-1124`).
- No "store or dry" handoff from the pass: the dryer asset is read-only in the equipment desk (`equipment-desk.tsx:2681-2727`).

## Proposed UX

- **Shop card:** `20 ft · 6.1 m`, `Combine-mounted`, six crop chips with words, three labelled prices (`New $28,000`, `Used $14,700`, `Lease $630/mo`) and a `7-day delivery` pill; a "Fits these crops" expander instead of a raw id list.
- **Header bay** on the combine's dossier: a two-slot visual (combine + header), the mounted header's crop chips in green/red, and a `Switch header · ~1 h field time` button that opens the configure form with both machines pre-filled.
- **Harvest dialog:** field status first (moisture band, lodging, stones, weather), then a settings block with one slider per setting, the published window marked on the track, the unit beside the value and a running loss line in `bu` and `$`. A `Tank room` line and a destination picker complete it; Start is disabled with the reason named.
- **Mismatch confirm:** a modal that names the field's crop, shows the header's scope in words, estimates the 18% loss for this field in bushels and dollars, and puts `Switch header` first with `Cut anyway` as a secondary, explicitly worded choice.
- **Pass and lot cards:** tank fill versus stored bushels as separate numbers, then a lot card with moisture, grade and an attributed loss line (`header`, `settings`, `mismatch`) in bu and $.
- **Receipt:** repeat the loss breakdown and the switch hours, with "Cut another field" and "Store or dry".

## Data and server needs

- `harvest_field` already accepts `headerId`, `mismatchOverride`, `frostOverride`, `forecastMinC` and five combine settings (`field-work.ts:645-682`); the frontend needs `EXTRA_FIELDS['harvest']` and a settings renderer, not a new tool.
- A loss preview needs engine output per setting: header loss, settings loss and mismatch penalty for the selected field; today only the static `headerLoss` readout exists (`machine-dossier.ts:1223-1251`).
- The combine/header pair needs current state in the picker (`MachineView.attachmentId/headerId`, `protocol.ts:3000-3001`) plus `HEADER_SWITCH_HOURS` and the resulting field-time cost (`engine/machinery.ts:822-825`).
- The lot view should carry the header-attributed loss so the lot card and sale value can show it (`protocol.ts:1474-1514` has no such field).
- The dryer handoff needs a route from a wet lot to the dryer action; the dryer asset is already projected (`protocol.ts:2945-2955`).

## Accessibility

- Keyboard: tab through settings, arrow keys adjust sliders, Enter confirms; the dialog already traps focus (`action-dialog.tsx:137,229-235`).
- Loss shown as text and number, never colour alone; the mismatch banner must keep its 18% figure visible beside both buttons.
- Units: `bu`, `%`, `ac`, `kph`, `h`, `$`; tabular figures for loss and dollars.
- Every slider needs an accessible name and value text ("Reel speed 420 rpm"); the number control pattern in `action-inputs.tsx:544-637` already pairs input, steppers and range.
- 360 px: each setting keeps slider, window marker and loss line together in one column; the two-column `FieldList` (`equipment-desk.tsx:206-216`) must wrap.
- Reduced motion is global (`styles/global.css:216,263-274`); the loss tick must settle on the exact value with motion off.

## Player mental model and learnability

- **Prerequisites:** the student knows a combine needs a header and that a field has a crop, moisture and readiness.
- **Likely misconception:** any header cuts any crop. The 20 ft header covers soybean, winter wheat, oats, barley, canola and dry bean, not corn, and the chips plus the mismatch banner must say so before the pass.
- **First success:** mount the header, set reel and height inside their windows, and cut one soybean field with the loss preview under its warning line.
- **Teaching order:** mount and switch -> the three prices -> settings and loss -> tank and storage handoff -> wear and lay-up.
- **Safe practice:** a small starter field absorbs the first pass, and the loss report stays open beside the pass card.

## Usability risks

- **Buying the used header while reading the new price** - prevention: each price carries its own label on the same row (`shop-dialog.tsx:281-292`); recovery: the receipt repeats the chosen figure and the 7-day lead.
- **Forcing the header onto a crop it does not cover** - prevention: red crop chips and the 18% estimate in bushels and dollars before the confirm; recovery: the lot card attributes the lost bushels to the header.
- **Losing a settings change after a rejection** - prevention: validate each setting against its window inline (`action-inputs.tsx:113-135`); recovery: keep every entered value and link the error to the field.
- **Trusting the loss preview as final** - prevention: label it an estimate and keep the graded lot card visually separate; recovery: the journal places preview beside booked loss.
- **Reading the tank gauge as stored bushels** - prevention: the pass card separates tank fill from the stored lot and makes unload explicit; recovery: the handoff shows bushels before and after.

## Emotional experience and pacing

- **Before:** ownership and a little caution - "is this header right for this field?"
- **During:** steady focus with a small spike when the tank fills or moisture crosses the storage line.
- **After:** satisfaction at a clean lot; a clear, non-punishing explanation when loss is high.
- **Peak and ending:** unloading into the bin is the peak; the lot card with its loss breakdown is the ending. Remove the feeling of being tricked by the header.

## Juice and feedback moments

- **Mount confirm** (level 2): the header slides into the combine slot and the coverage chips flip; reduced motion: instant slot swap with the crop list; sound: opt-in metal latch (`lib/sfx.ts:43-48`).
- **Loss preview updates** (level 1): the loss figure and dollar value tick as a slider moves, with the window marker; reduced motion: same; sound: none.
- **Pass complete** (level 3): bushels count into the tank, the loss bar settles and the lot card rises; reduced motion: final numbers with a highlight; sound: opt-in grain rustle.
- **Mismatch warning** (level 1): the banner holds a steady warning tone with the 18% figure until confirmed; reduced motion: same; sound: none.

## Open questions

- Is the 1-hour header switch felt as a real cost, or does it need a visible "lost field time" line in the plan?
- Which loss source - header, settings or mismatch - do students hit first, and does the report name it in their words?
- Should the three prices default to used for a beginning farm, or stay neutral until the player compares them?

## Acceptance criteria

- [ ] A student can mount, set, cut and store grain without reading JSON.
- [ ] The three price figures are distinctly labelled.
- [ ] The 7-day lead and 1-hour switch are visible in the plan and receipt.
- [ ] Crop scope is enforced, and the mismatch case is a real, visible loss.
- [ ] Settings show safe ranges and a loss preview before cutting.
- [ ] Wet grain and full bins are blocked with a next step.
- [ ] Wear, repair and lay-up are reachable and settle once.
- [ ] The lot card shows bushels, moisture and grade after the pass.
- [ ] The AI trace can replay the same decisions and losses.
- [ ] No raw header, combine or setting id appears; settings read as named controls with units.

## Core dependencies (out of scope)

- Header loss, settings windows and mismatch penalties are engine math; the UI displays them.
- Whether setting windows are constants or vary with crop/weather is a core modelling question; the UI shows the published window it receives.
- Weather-derived loss inputs and lodging modelling are engine-side.
