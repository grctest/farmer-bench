# Combines and headers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/04-combines-and-headers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the harvest order still accepts a field, machine and operator, with a header and five bounded combine settings reachable only through the generic argument adder, and the Equipment dossier still shows header/loss rows, field conditions, calibration and repair with order resume. But there is no harvest dashboard, no curated unload action, no pairing card and no per-setting loss preview, and the grain tank the protocol publishes is not rendered anywhere in the dashboard.

## Since the last report

Previous findings re-checked statically against the current tree; no tests were run this pass.

- **Fixed** - none of the previous report's nine gaps is closed.
- **Partly fixed** - harvest form shape: `harvest_field` is curated with field, machine and operator only (`action-catalog.ts:264-272`), so header and settings are reachable only through the generic "More arguments" disclosure (`action-dialog.tsx:672-749`). They are still the raw bounded schema fields (`field-work.ts:656-678`) with no picker, preset or estimate.
- **Partly fixed** - header scope: the configure tool still refuses a mismatch with the crop named (`machinery-configure.ts:330-340`) and the order still runs `headerMismatchAtOrder` (`registry-work-order-harvest.ts:481-496`), but the harvest header input is a free string and `mismatchOverride` is only a bare optional boolean in the generic argument list, with no loss or dockage figure attached to the choice.
- **Remains** - no harvest dashboard (no component, and the tank is unread `protocol.ts:3490-3491`); `unload_grain` uncurated (`action-catalog.ts` has only `store-grain` `:748-753` and `dry-grain` `:833-840`); header not filtered to crop (`field-work.ts:656-658`); settings raw with no preset or per-setting loss (`:665-678`); `headerLoss` post-hoc only (`machine-dossier.ts:1204-1236`); no single lot card tying wet holding to drying cost and grade (`storage-desk.tsx:811-885`); no truck slots or position (`destination-board.tsx:89-196`); no rock-trap or lodging readout; no pause banner beside harvest (`work-orders-desk.tsx:137-139`); drying a generic action (`action-catalog.ts:833-840`).
- **Remains** - the previous pass's strict-mode failure on "Year boundary" is a locator ambiguity, not a missing panel: the heading and the "No carryover is reported yet; it appears after the first crop-year boundary." paragraph both match (`finance-desk.tsx:1467-1473`).
- **Remains** - the previous pass's axe failure on the 360 px check (`color-contrast`, `label-content-name-mismatch`) is not re-tested; there is still no harvest dashboard, and id-bearing meter labels elsewhere on the storage surfaces (`storage-desk.tsx:476`, `:701`) keep the mismatch plausible.
- **Newly found** - the grain tank is invisible. `MachineView` publishes `grainTankBu` and `grainTankCapacityBu` (`protocol.ts:3490-3491`), but no file under `src/_astro` reads either key, and the machine dossier only knows fuel (`machine-dossier.ts:103-104`).
- **Newly found** - the alert row prints the raw enabling tool in a mono chip or button (`components/common/game-ui.tsx:103-115`), matching the previous pass's probe annotation that `get_elevator_slots` appears on the Guided Farm surface (`journal-panel.tsx:741-784`).
- **Newly found** - lodging and stone load are engine harvest inputs (`crop-completion-harvest.ts:499-541`, `:911-927`, `:1035-1052`) but neither `lodgingPct` nor `stoneLoad` appears in `protocol.ts`, so the field card cannot warn before the pass.

## What the prompt asks for

- Baseline: combine and header pairing, condition, hours, service, calibration, settings, rock trap, tank load; field lodging, stones, moisture, weather; storage capacity and truck slots.
- The limit named: 4/7 ac/h, 32/45 L/h, 350/420 bu tanks, 6.1 m headers at 8 kph, header crop scopes and T2 for the class 9.
- First effects: a wrong-header refusal, cracked-grain dockage, a rock strike with downtime, a full tank pausing the pass.
- Compounding: rotor and shatter loss at extreme settings, moisture-coupled loss, wear, fuel, repair debt, spoilage in wet holding.
- The spread: the tank fills and starves the truck; the truck is down and starves the tank; wet grain heats and drags other lots down.
- At the year boundary: settings, wear, repair debt, lot grade and wet holding survive.
- First warnings: tank nearly full, moisture rising, header mismatch, rock, calibration overdue - cause, ids, deadline, action.
- Recovery at a real cost: reconfigure, clean, unload, repair, dry, dispose - once and bounded, keeping residual quality loss.
- Cracked, wet or contaminated grain is docked or refused; the header and combine sell for less.
- Lot creation, fuel, repair, drying, sales and NAV settle exactly once.
- A pairing card with a crop-scope verdict; a settings panel with four sliders, a loss readout and presets.
- A harvest dashboard with field progress, tank fill, truck positions, bin space and a pause banner with the blocking cause.
- A grain lot card with quantity, moisture, grade, dockage, contamination, storage location and wet-holding clock.
- A storage and drying desk with bin capacity, moisture per lot, heating risk, dryer batch capacity and cost.
- Header and combine as pickers; a header outside the crop scope disabled with the crop named.
- Every setting bounded, with a preset default and expected loss and dockage labelled as estimates before harvest.
- The harvest dialog shows tank and destination capacity before dispatch; the receipt shows the lot's quantity, moisture and grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline pairing, tank, field, storage | partial | partial | partial | Tank fields published and unread `protocol.ts:3490-3491`; `headerLoss` `machine-dossier.ts:1204-1236`; header section `equipment-desk.tsx:1527-1541`; field conditions `:1543-1576`; storage `storage-desk.tsx:650-885`; destinations `destination-board.tsx:89-196` |
| Name the limit | partial | partial | no | Catalog `equipment.json:250-302`; power/width badges `equipment-desk.tsx:1357-1388`; tank not shown; no per-job limit panel; header scope absent from the picker |
| First effect (header, rock, full tank) | partial | partial | partial | Configure scope refusal `machinery-configure.ts:330-340`; order mismatch gate `registry-work-order-harvest.ts:481-496`; paused orders `work-orders-desk.tsx:382-445`; rock strikes engine-only `crop-completion-harvest.ts:1074-1076` |
| Compounding loss and spoilage | partial | partial | no | `headerLoss` rows only `machine-dossier.ts:1204-1236`; lot moisture/holding `storage-desk.tsx:241-366`; engine loss curve `harvest.ts:354-395`; settled notice `crop-completion-harvest.ts:1735-1749` |
| Spread across tank, truck and bin | partial | partial | partial | Destination board `destination-board.tsx:89-196`; storage risk table `storage-desk.tsx:811-885`; no truck slots beside harvest |
| Year boundary | partial | partial | partial | Carryover panel `finance-desk.tsx:1467-1567`; lot grade in storage; combine settings persistence not shown |
| First warning | partial | partial | partial | Alerts tab `journal-panel.tsx:741-795` (raw tool chip); paused reason `work-orders-desk.tsx:137-139`; no harvest card |
| Recover at a real cost | partial | partial | partial | Repair/resume `equipment-desk.tsx:1750-1783`; dry `action-catalog.ts:833-840`; dispose `:825-832`; `unload_grain` engine tool `machinery-logistics.ts:613-793`, uncurated |
| Face the buyer | partial | partial | partial | Grain sale wizard `grain-sale-wizard.tsx:120-166`; sale gate; lot quality |
| Reconcile once | partial | partial | partial | Settlement receipt board `market-depth.tsx:856-926`; dedupe line `journal-panel.tsx:354-356` |
| Header picker filtered to crop | partial | partial | partial | Header is a generic string in the harvest schema `field-work.ts:656-658`; scope checked by the configure tool `machinery-configure.ts:330-340` |
| Settings bounded with presets and loss estimates | partial | partial | no | Bounds `field-work.ts:665-678`; no presets or per-setting loss in the UI; `headerLoss` reads settings after the fact |
| Harvest dialog shows tank and destination capacity; receipt shows lot | partial | partial | partial | Dry run `action-dialog.tsx:470-487`; destination board only in Settlement `settlement-desk.tsx:407-411`; receipt `action-dialog.tsx:1043-1133` |
| One dashboard with tank, truck, bin and pause cause | partial | partial | partial | Tank unread `protocol.ts:3490-3491`; pause reason `work-orders-desk.tsx:137-139`; no combined harvest view |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No harvest dashboard: acres left, moisture and stones, tank level, truck positions and bin free space never appear together. The destination board lives in Settlement (`settlement-desk.tsx:407-411`) and the paused order in Work Orders (`work-orders-desk.tsx:382-445`).
- `unload_grain` is a real engine tool with capacity, onboard-lot and once-only checks (`machinery-logistics.ts:613-793`; codes `GRAIN_TANK_EMPTY`, `TANK_CAPACITY`, `NO_GRAIN_TO_UNLOAD`), but it is not curated in `action-catalog.ts`.
- The grain tank is not shown even as a number. `MachineView` carries it (`protocol.ts:3490-3491`) and nothing in `src/_astro` reads it, so a full tank is only discoverable when the work order pauses.
- The header is a generic select in the harvest form (`field-work.ts:656-658`); there is no crop-scope filter, so a wrong header is caught only by the engine preview or the configure tool.
- Combine settings are five raw bounded numbers (`field-work.ts:665-678`); the form has no preset, no per-setting loss or dockage estimate and no stop-time warning for a mid-pass change.
- `headerLoss` lists whatever setting keys the machine reports (`machine-dossier.ts:1204-1236`), a post-hoc readout rather than a pre-harvest estimate with a source label.
- The grain lot card does not carry the wet-holding clock: storage rows show wet hours (`storage-desk.tsx:811-885`) and the passport hints carry moisture and holding (`:241-366`), but the single lot card the prompt asks for does not exist.
- Truck slots and truck position are absent from the harvest decision; the player can start a pass without knowing whether a truck will be free before the tank fills.
- Rock-trap state and lodging are not displayed though they change the pass and the breakdown (`crop-completion-harvest.ts:1074-1076`, `:1269`; `harvest.ts:396-404`).
- There is no pause banner next to harvest naming the blocking cause and the next action; the player must go to another desk to find it.
- Drying is a generic `manage_storage` action (`action-catalog.ts:833-840`) with a target-moisture field (`action-fields.ts:751-763`) but no batch capacity, air temperature or cost preview on the harvest side.
- The harvest dialog exposes no tank or destination capacity; its preview is the generic dry-run banner list (`action-dialog.tsx:506-529`).

## Proposed UX

- **Harvest dashboard** on the field and Equipment desk: three columns - **Field** (acres left, crop moisture, lodging and stones, weather), **Tank** (gauge against 350/420 bu, an Unload button), **Logistics** (truck slots with position, bin free capacity, drying queue). A pause banner sits above with the blocking cause and one next action.
- **Pairing card:** combine and header with a crop-scope verdict and a plain reason when mismatched; the header picker disables the wrong scope with the crop named, and a mismatch that can be priced offers "Harvest anyway - 18% loss + 5% dockage" instead of a dead end.
- **Settings panel:** concave, fan, rotor, sieve and speed, each bounded with a preset default ("balanced", "aggressive", "gentle") and expected loss and dockage as labelled estimates from `combineLossFromSettings` (`harvest.ts:354-395`). A mid-pass change shows the stop time or is disabled with its reason.
- **Curated unload action** built from `unload_grain`: combine and bin prefilled, the bin's free capacity and the tank's held bushels shown before confirm, and the refusal codes translated to plain copy.
- **Grain lot card:** quantity, moisture, grade, cracked-kernel dockage, contamination chips, storage location and a wet-holding clock with heating risk.
- **Drying card:** bin capacity, moisture per lot, heating risk, dryer batch capacity, air temperature against 60 C, cost and aeration.
- **Primary flow:** notice the harvest card -> choose header, settings and the next action -> confirm with acres, expected loss and dockage, fuel, tank fill and destination capacity -> see the lot, tank drop, truck move and journal line -> adjust before the tank fills or the grain heats.
- **Progressive disclosure:** the pairing verdict first; settings collapsed to a preset with one expanded slider; lot detail and dockage on demand. Never open four panels of settings at once.
- **Manual:** combine, header, truck and settings pickers in a dense form. **AI cockpit:** the harvest call, tank and lot deltas, and any rejected header or unload with its code.

## Data and server needs

- `MachineView` already publishes `grainTankBu` and `grainTankCapacityBu` (`protocol.ts:3490-3491`); the dashboard should read them directly. Header and attachment ids are there too (`:3475-3476`).
- `unload_grain` needs `machineId`, `structureId` (or `binId`) and optional `bushels`, and returns `GRAIN_TANK_EMPTY`, `TANK_CAPACITY` or `NO_GRAIN_TO_UNLOAD` with the numbers (`machinery-logistics.ts:613-793`); curate it and prefill from the paused harvest.
- Header crop scope comes from the catalog rows (`equipment.json:250-302`) and the engine's `headerCoversCrop` check (`machinery.ts:984`, used at `machinery-configure.ts:330`).
- Per-setting loss and dockage can come from the engine's pure `combineLossFromSettings` (`harvest.ts:354-395`) and `headerMismatchAtOrder` (`:482`); if the dry run cannot publish them, the panel says "preview not available" rather than estimating.
- Storage lots already carry moisture, grade, wet-holding hours and limits, and heating risk (`protocol.ts:1550-1592`, `storage-desk.tsx:811-885`); the lot card should reuse them.
- Truck slots and destination capacity come from `destinationBoard` (`haul-plan.ts:154-214`) and the storage structures.
- Lot creation, fuel, repair, drying and sales settle once; the receipt shows the settled lot and the journal keeps the dedupe line (`journal-panel.tsx:354-356`).

## Accessibility

- Keyboard path: dashboard -> field -> settings -> harvest -> unload; focus returns to the dashboard.
- Loss, moisture, dockage and heating are icon plus text with numeric readouts; no colour-only grade.
- Bushels, moisture in %, loss in %, speed in kph or mph with a toggle; tabular figures throughout.
- Reduced motion: the tank gauge snaps to its value; no shaking on a rock strike; the lot card appears at final numbers.
- Plain-language tooltips for concave, sieve, dockage, wet holding and mycotoxin via `glossary.ts`.
- At 360 px the dashboard stacks field, tank, truck and bin as four labelled rows, and the settings sliders keep a number input; no horizontal scroll.
- Harvest and Unload are at least 44 px; axe should report no serious or critical violations on the harvest dashboard and settings panel.
- Every alert chip uses the player label, not the raw tool id rendered by `AlertRow` today (`game-ui.tsx:103-115`).

## Player mental model and learnability

- **Prerequisites:** a combine cuts and threshes; a header must match the crop; grain quality depends on moisture and handling; the tank must be emptied.
- **Likely misconception:** "harvest is just driving the combine." The dashboard must show the three-way race - field, tank, truck - so the player sees that a truck delay stops the combine as surely as a breakdown.
- **First success:** harvesting a field with low loss, unloading in time and seeing a clean lot in the bin.
- **Teaching order:** pairing -> settings and loss -> unload -> moisture and drying -> rocks and repair -> shared capacity -> lot contamination.
- **Safe practice:** practice mode; settings show expected loss before dispatch; unload and dry are reversible before sale.

## Usability risks

- **A student harvests with a mismatched header** - prevention: the pairing card refuses before dispatch with the crop scope shown; recovery: reconfigure and resume.
- **The tank overflows because the truck was late** - prevention: the dashboard shows tank fill and truck position together; recovery: pause with the blocking cause and the unload action.
- **Wet grain is blended into a dry lot** - prevention: the lot card separates moisture per lot and the unload destination shows the receiving lot's moisture; recovery: dry the wet lot, keep the lots separate.
- **Loss and dockage numbers are trusted without a source** - prevention: each readout is labelled estimate or settled lot value; recovery: the lot card and journal show the settled dockage.
- **A setting is changed mid-pass without a shown cost** - prevention: the panel shows the stop time or disables the change with its reason while harvesting; recovery: the loss readout shows the effect afterwards.
- **A full bin is discovered when the truck arrives** - prevention: the destination picker shows free capacity beside each bin and truck; recovery: the pause names the full bin and offers another.
- **The tank reading is missing and read as zero** - prevention: "not published - no tank sensor" in the gauge, never 0 bu; recovery: the unload dialog reads the settled onboard lots.

## Emotional experience and pacing

- **Before:** the anticipation and pressure of a short window.
- **During:** focused flow, then the sharp interruption of a rock or a full tank.
- **After:** satisfaction from a clean lot, or the honest calculation of a wet one.
- **Peak and ending:** the peak is a full, clean harvest with every truck moving; the ending is the year's grain lots and their grades. Remove panic: a pause is explained, never a silent stall.

## Juice and feedback moments

- **Field harvested** (level 3): the field strip clears and the lot card lands with quantity and grade counting up to the settled values; reduced motion: final card; sound: a rich engine fade, opt-in.
- **Rock strike** (level 2): the combine tile holds a down badge and the repair chip appears; reduced motion: static badge; sound: one hard knock, opt-in.
- **Truck unload** (level 2): grain flows from tank to truck and the tank gauge drains; reduced motion: final gauge; sound: a soft pour, opt-in.
- **Lot sale** (level 3): the grade, dockage and net settle on one ticket; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should combine settings be free to change at any time, or cost a brief stop?
- How much of the truck/bin logistics should be automated for beginners?
- Is wet holding best taught through a dryer or through a refused sale first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A header mismatch is refused before dispatch with the crop scope named.
- [ ] Combine settings show expected loss and dockage before harvest.
- [ ] The dashboard shows tank, truck and bin capacity together, and a pause names the blocking cause.
- [ ] Moisture and wet holding are per lot and reach drying cost and buyer grade.
- [ ] Rock ingestion posts damage, downtime and repair once.
- [ ] Lot creation and sale reconcile once in the ledger.
- [ ] Combine and header are pickers, and a header outside the crop scope is disabled with the crop named.
- [ ] Every setting is bounded, has a preset default, and shows its expected loss and dockage as labelled estimates before harvest.
- [ ] The harvest dialog shows tank and destination capacity before dispatch, and the receipt shows the lot's quantity, moisture and grade.
- [ ] The grain tank is visible wherever a harvest can pause, and unload is one click from the pause.
- [ ] The harvest dashboard fits 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Loss, dockage, moisture, heating and mycotoxin are engine harvest and drying models (`harvest.ts:354-395`, `crop-completion-harvest.ts:1735-1749`); the UI displays them.
- Header compatibility, grain grades and settled lot prices are engine/catalog truth (`machinery.ts:984`, `equipment.json:250-302`).
- Tank and bin capacity are engine state; the UI can only show what is projected, and `unload_grain` is the engine's own move.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
