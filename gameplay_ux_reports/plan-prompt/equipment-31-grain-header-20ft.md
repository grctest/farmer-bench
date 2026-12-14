# Grain header (20 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-31-grain-header-20ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the header is in the starting fleet and catalog, the Equipment desk shows its width and loss facts, and the engine already prices header mismatch at 18% plus dockage with a crop-scope check at configure and harvest, but there is no header shop card, no header bay, no settings panel with windows and loss preview, no mismatch banner before the confirm, and no lot card that attributes lost bushels to header, settings or mismatch.

## What the prompt asks for

- The header as a complete tool: acquire, mount, switch, set, cut, wear, repair, store, sell.
- The three price figures distinguished: new purchase, used/replacement, monthly lease.
- Six-crop scope and 8 kph / 6.1 m capability legible.
- Settings and loss taught: reel, height, concave, fan, ground speed.
- Wet grain and bin capacity as real gates.
- The wrong-header mismatch as a visible economic loss, not a warning.
- A shop card with crop chips, three labelled prices, a 7-day pill and a starting-condition note.
- A combine/header bay with the mounted header, a 1-hour switch button, and the crops the pair can cut.
- A harvest dialog with field status, settings in safe ranges, a loss preview in bu and %, tank space and a destination.
- A settings panel where each setting has a slider, the published window, a "why it matters" hint and current estimated loss.
- A pass card, storage handoff, and lot card with bushels, moisture, grade and loss attributed to header/settings/mismatch.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Header shop card with three prices, crop chips, 7-day pill | no | no | no | `shop-dialog.tsx:124-133` is one button; catalog `equipment.json:776-809` |
| Mount / switch header with a 1-hour cost | partial | partial | no | `configure_machine` (`machinery-configure.ts:37`) charges field-edge switch time when an order is bound; `headerId` in `MachineView` (`protocol.ts:1035`) |
| Crop-scope enforcement at mount | yes | yes | n/a | `headerCoversCrop` check `machinery-configure.ts:201-220`; engine `machinery.ts:1020-1025` |
| Harvest with a chosen header, settings, mismatch override | partial | partial | no | `harvest_field` schema and description `field-work.ts:650-660`; settings bounds `harvest.ts:403-430` |
| Mismatch priced as 18% loss + 5% dockage | partial | partial | no | `HEADER_MISMATCH_LOSS_PCT = 18` (`harvest.ts:437`), dockage `:440`, outcome `:454-468`, order verdict `:483-500`; surfaced only as a form boolean `mismatchOverride` |
| Loss/settings facts on the machine | partial | partial | no | Header & loss section `equipment-desk.tsx:850-864` from `headerLoss` (`machine-dossier.ts:1117-1145`) |
| Wet grain and full bin gates | partial | partial | no | moisture profiles `grain-handling.json`, drying via `manage_storage` (`storage.ts:2340`), `store_grain` (`storage.ts:2402`) |
| Storage handoff from harvest | partial | partial | no | harvest and store are separate calls; `StorageDeskView` shows capacity (`protocol.ts:819-836`) |
| Pass card and lot card with loss attribution | partial | partial | no | booking board `equipment-desk.tsx:1145-1191`; crop desk field performance `crop-desk.tsx:568-700`; no header attribution |
| Service / repair / lay-up / resale | partial | partial | no | `machinery-repair.ts:55`, `machinery.ts:1477,1620`; buttons `equipment-desk.tsx:1266-1330` |
| AI trace of mount → settings → loss → storage | partial | n/a | partial | `DecisionTracePanel` (`decision-trace-panel.tsx:163`) |

Legend: yes = the surface supports the step today; partial = data or a generic tool form exists but the player-facing step is missing; no = not supported.

## Gaps

- **No shop or header bay.** The header exists only as a fleet row; there is no card with the three price tabs, crop chips or a mount slot showing combine + header and the 1-hour switch.
- **Settings are hidden in Guided Farm.** The harvest action (`action-catalog.ts:135-143`) derives only `machine_id` and `operator`; `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` appear only in the Manual specialist form as optional raw inputs (`action-catalog.ts:1180-1200`).
- **No loss preview.** `headerLoss` reads reported facts after the fact (`machine-dossier.ts:1117-1145`); nothing previews loss as the settings move.
- **Mismatch is a checkbox, not a moment.** The engine refuses an incompatible header at order creation (`harvest.ts:479-500`) and prices it only with `mismatchOverride`; the UI shows a boolean in "More options" with no red banner, no bushel/dollar estimate, and no "Switch header" default.
- **No lot attribution.** The crop desk attributes loss factors from linked records (`harvest-attribution.ts:241-291`) but not to header, settings or mismatch.
- **Wet grain and full bin have no harvest-time block.** A student discovers the problem in a later storage call.
- **No pass card** with acres, bushels, loss bushels and tank fill.

## Proposed UX

- **Shop card.** 20 ft (6.1 m), combine-mounted, crop chips for soybean, winter wheat, oats, barley, canola and dry bean, three labelled price rows (New $28,000 / Used $14,700 / Lease $630 per month), a 7-day pill, and a starting-condition note. The used tab always shows "Used" plus its condition.
- **Header bay.** A combine slot with the mounted header, a "Switch header · about 1 hour" button, the crops the pair can cut as green chips and the rest as red, and a starting-condition chip.
- **Harvest dialog.** Field status (moisture, lodging, stones, weather), a settings block with sliders and published windows, a loss preview in bu, % and dollars, tank space, and a destination picker that flags a full or too-wet bin with a dryer shortcut.
- **Settings panel.** Each setting (reel speed, height, concave, fan, ground speed) has a slider, the window, a one-sentence "why it matters", and its current estimated loss contribution.
- **Mismatch modal.** When the crop is not in scope: red banner "This header does not cover soybeans - about 18% loss", the estimate in bushels and dollars, "Switch header" as the default button, and "Cut anyway" only after an explicit confirm that repeats the warning.
- **Pass card.** Acres cut, bushels harvested, loss bushels, tank fill, unload prompt.
- **Lot card.** Crop, bushels, moisture, grade, and loss lines attributed to header, settings and mismatch, with the value of the lost bushels.
- **Machine dossier.** Keep the Header & loss section and add the mounted combine, switch cost and wear chip beside condition.

## Data and server needs

- Project the equipment catalog into the client (prices, crop scope, width, speed, lead time, condition); `equipmentId` is free text today (`entity-options.ts:45-62`).
- Add the header settings schema with published windows to the harvest tool view so sliders can show min/max and hints; the engine bounds are in `harvest.ts:403-430`.
- Return a harvest preview that prices loss by source: `harvest_field` is in a dry-run domain (`registry.ts:218-230`) and `manager.preview` returns details (`manager.ts:698-760`), but the mismatch and settings contributions need to be itemised in the preview data.
- Expose bin capacity and moisture compatibility alongside the harvest destination so the handoff can be blocked client-side.
- Carry the header-mismatch stamp from the work-order effect (`effectHeaderMismatch`, `harvest.ts:470-477`) into the lot record so the lot card can attribute it.
- Keep `redactSeeds`; no hidden weather or yield values in the loss preview beyond what the engine publishes.

## Accessibility

- Keyboard: tab through settings, arrow keys adjust sliders, Enter confirms; the mismatch modal traps focus and Escape returns without cutting.
- Loss shown as text and number, never colour alone; red chips carry the word "does not cover".
- Units: bu, %, ac, kph, h; tabular figures.
- Screen-reader announcements when loss changes materially while a slider moves.
- Reduced motion for the pass animation; the tank gauge has a text alternative.

## Player mental model and learnability

- **Prerequisites:** the student knows a combine needs a header and that a field has a crop, a moisture and a readiness state.
- **Likely misconception:** any header cuts any crop. The 20 ft header covers soybean, winter wheat, oats, barley, canola and dry bean, not corn; crop chips and the mismatch banner must say so before the pass.
- **First success:** mount the header, set reel and height inside their windows, and cut one soybean field with the loss preview under its warning line.
- **Teaching order:** mount and switch, the three prices, settings and loss, tank and storage handoff, wear and lay-up.
- **Safe practice:** a small starter field absorbs the first pass, and the loss report stays open beside the pass card.

## Usability risks

- **Buying the used header while reading the new price** - prevention: each tab carries its own label on the same row; recovery: the receipt repeats the chosen figure and the 7-day lead before payment posts.
- **Forcing the header onto a crop it does not cover** - prevention: red crop chips plus the 18% estimate in bushels and dollars before confirm; recovery: the confirm repeats the warning and the lot card attributes the lost bushels.
- **Losing a settings change after a rejection** - prevention: validate reel, height, concave and fan against the published window inline; recovery: keep every entered value and link the error to the field.
- **Trusting the loss preview as final** - prevention: label it an estimate and keep the graded lot card visually separate; recovery: the journal places the preview beside the booked loss.

## Emotional experience and pacing

- **Before:** ownership and a little caution ("is this header right for this field?").
- **During:** steady focus while the pass runs, with a spike when the tank fills or moisture crosses the storage line.
- **After:** satisfaction at a clean lot; a clear, non-punishing explanation when loss is high.
- **Peak and ending:** unloading into the bin is the peak; the lot card with its loss breakdown is the ending. Remove the feeling of being tricked by the header.

## Juice and feedback moments

- **Mount confirm** (level 2): the header slides into the combine slot and the crop chips flip; reduced motion: instant slot swap with the crop list; sound: metal latch, opt-in.
- **Loss preview updates** (level 1): loss and dollars tick as a slider moves with the window marker; reduced motion: same; sound: none.
- **Pass complete** (level 3): bushels count into the tank, the loss bar settles, the lot card slides in; reduced motion: final numbers with a highlight; sound: grain rustle, opt-in.
- **Mismatch warning** (level 1): the banner holds a steady red with the 18% figure until confirmed; reduced motion: same; sound: none.

## Open questions

- Is the 1-hour header switch felt as a real cost, or does it need a visible "lost field time" line in the plan?
- Which loss source - header, settings or mismatch - do students hit first, and does the report name it in their words?
- Should the three prices default to used for a beginning farm, or stay neutral until the player compares them?

## Acceptance criteria

- [ ] A student can mount, set, cut and store grain without reading JSON.
- [ ] The three price figures are distinctly labelled.
- [ ] The 7-day lead and 1-hour switch are visible in the plan and receipt.
- [ ] Crop scope is enforced; the mismatch case is a real, visible loss.
- [ ] Settings show safe ranges and a loss preview before cutting.
- [ ] Wet grain and full bins are blocked with a next step.
- [ ] Wear, repair and lay-up are reachable and settle once.
- [ ] The lot card shows bushels, moisture and grade after the pass.
- [ ] The AI cockpit can replay the same decisions and losses.

## Core dependencies (out of scope)

- Header loss, settings windows and mismatch penalties are engine math; the UI displays them.
- Whether setting windows are constants or vary with crop/weather is a core modelling question; the UI shows the published window it receives.
- Weather-derived loss inputs and lodging modelling are engine-side.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
- **Still open** (this report's own Gaps):
  - **No shop or header bay.** The header exists only as a fleet row; there is no card with the three price tabs, crop chips or a mount slot showing combine + header and the 1-hour switch. - still open
  - **Settings are hidden in Guided Farm.** The harvest action (`action-catalog.ts:135-143`) derives only `machine_id` and `operator`; `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` appear only in the Manual specialist form as optional raw inputs (`action-catalog.ts:1180-1200`). - still open
  - **No loss preview.** `headerLoss` reads reported facts after the fact (`machine-dossier.ts:1117-1145`); nothing previews loss as the settings move. - still open
  - **Mismatch is a checkbox, not a moment.** The engine refuses an incompatible header at order creation (`harvest.ts:479-500`) and prices it only with `mismatchOverride`; the UI shows a boolean in "More options" with no red banner, no bushel/dollar estimate, and no "Switch header" default. - still open
  - **No lot attribution.** The crop desk attributes loss factors from linked records (`harvest-attribution.ts:241-291`) but not to header, settings or mismatch. - still open
  - **Wet grain and full bin have no harvest-time block.** A student discovers the problem in a later storage call. - still open
  - **No pass card** with acres, bushels, loss bushels and tank fill. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
