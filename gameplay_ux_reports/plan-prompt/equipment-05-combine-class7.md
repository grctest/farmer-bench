# Combine (used class 7) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-05-combine-class7.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the used combine has a real machine dossier (condition, fuel, service, header width and loss rows, calibration with a named consequence, auction dependants) and harvest runs through the staged action dialog, but header matching, settings windows, grain-tank/unload and the loss report never reach the player in Guided Farm, so the harvest-day loop the prompt describes is not playable end to end.

## What the prompt asks for

- Run a used combine profitably: acquisition, header matching, settings, unload and storage.
- Make harvest quality visible: rotor loss, cracked grain and header mismatch losses.
- Teach maintenance under pressure: a breakdown during harvest hurts.
- Keep the grain-handling chain honest: tank, truck, bin, wet holding.
- Show resale and NAV on a substantial used asset.
- Guided Farm: a Harvest card on ready fields, a Combine card in Holdings, and a "Harvest day" sequence (configure -> harvest -> unload -> store).
- Manual: combine detail, header configuration, concave/fan/speed panel, grain tank and unload, refuel, repair, auction.
- AI cockpit: header choice, settings, unload timing and losses per pass.
- Preview before the pass: expected bushels, loss %, cracked-grain dock %, fuel, hours, tank fills before unload, with loss labelled an estimate until the graded ticket.
- Receipt in the dialog: the loss report stage - graded bushels, rotor/header/cracked rows, destination - with a `Harvest another field` action.
- Failure recovery: mismatched header refused with a suggestion, full tank pauses with Unload, empty tank offers Refuel, out-of-window settings warned with the loss, overdue calibration explained, breakdown/parts/lien each with a next tool, rejected harvest rolls back without minting grain.
- Accessibility: loss and dock as text with units, keyboard sliders with typed values, icon + text warnings, data tables, reduced-motion tank bar, 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy/lease a used combine from the dealer | partial | partial | no | Dealer row with tier, width, new/used/lease and lead (`shop-dialog.tsx:246-311`); compare table with delivery and cash after (`shop-dialog.tsx:324-391`); no condition or hours on the used unit |
| Header matching with crop scope and mismatch loss | partial | partial | no | `configure_machine` validates header crop_scope and refuses a mismatch (`machinery-configure.ts:172-243`); the dossier lists header width and loss rows (`equipment-desk.tsx:1533-1547` via `machine-dossier.ts:1223-1251`); no scope checkmark or 18% consequence on the card |
| Settings windows with a live loss estimate | no | partial | no | Settings are `configure_machine` args (`machinery-configure.ts:428-481`); the engine prices rotor loss and cracked grain from them (`harvest.ts:342-395`); the form shows no in-window band or estimate |
| Grain tank fill and unload | partial | partial | no | Tank and capacity are projected (`protocol.ts:3015-3016`; `observation.ts:3760-3765`); the equipment desk never renders them (grep finds only the dryer at `equipment-desk.tsx:2684`); `unload_grain` exists only as a tool (`machinery-logistics.ts:645-820`) with no catalog entry |
| Harvest preview with bushels, loss, dock, fuel, hours | partial | partial | no | Details -> Review with dry-run preview (`action-dialog.tsx:421-511`); harvest inputs are field, machine and operator only (`action-catalog.ts:260-268`) |
| Loss report as the receipt | partial | partial | no | Receipt stage with do-another (`action-dialog.tsx:443-456,883-982`); the engine returns rotor loss, cracked grain and dockage (`crop-completion-harvest.ts:1069-1080,1498-1503`) but no harvested-loss table is rendered |
| Calibration chip, due day and consequence | yes | partial | no | Calibration board with consequence and CTA (`equipment-desk.tsx:1662-1756`; `machine-dossier.ts:436-453,795-873`); combine interval is 365 days (`calibration.ts:83-99`) |
| Breakdown, repair and contractor fallback | partial | partial | no | Out-of-service badge and repair days (`equipment-desk.tsx:1471-1481`), booking/resume rows (`:1758-1791`), contractor desk in the office (`office-dialog.tsx:170-175`); no fallback offered from a stalled harvest |
| Resale, auction and NAV before commitment | partial | partial | no | Resale and book value in the dossier (`equipment-desk.tsx:1428-1490`), auction dependants (`:1998-2039`); no hammer, commission or net |
| Wet holding and storage destination | partial | partial | no | Lot wet hours (`market-depth.tsx:129-133`), bin wet-holding limit in the engine (`bin-entry.ts:213-214,315-316`); no storage choice in the harvest dialog |
| State persists across save and year boundary | yes | yes | yes | Session state is the engine's own persisted state; machine fields are projected from it (`observation.ts:3639-3786`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The guided harvest form has field, machine and operator only (`action-catalog.ts:260-268`); header and combine settings are not rendered, even though the tool accepts them (`field-work.ts:650-678`).
- Header crop scope is enforced in Manual but invisible in Guided: the dossier shows width and loss (`equipment-desk.tsx:1533-1547`) but never "does not cover corn" or the mismatch penalty.
- Settings have no windows and no live loss: the engine's rotor/cracked-grain curves (`harvest.ts:342-395`) are not projected into any form control.
- The grain tank is published but not shown: `grainTankBu`/`grainTankCapacityBu` (`protocol.ts:3015-3016`) are absent from the equipment desk and from the harvest dialog, and `unload_grain` has no Guided entry.
- No harvest deal: expected bushels, loss, dock, fuel, hours and tank fills are missing from the Review step, which shows only generic changed sections and hashes (`action-dialog.tsx:457-511`).
- No loss report: the receipt (`action-dialog.tsx:883-982`) renders the outcome banner, not rotor/header/cracked rows with net graded bushels.
- Wet holding is only a lot badge after the fact (`market-depth.tsx:129-133`); the harvest dialog never shows the destination's headroom or wet clock.
- Auction is blind: dependants and fields are listed (`equipment-desk.tsx:1998-2039`) without a net estimate or NAV impact.
- Overdue combine calibration is shown with its consequence (`machine-dossier.ts:436-453`) but the harvest form does not restate the base-loss debit before the pass.
- Breakdown recovery is desk-local; a stalled harvest does not offer the contractor fallback the prompt requires.

## Proposed UX

- **Harvest card** on a ready field: crop, acres, moisture, estimated bushels with a band, the combine's condition/tank/header chips, and one primary `Start harvest day`; secondary `Adjust settings` and `Unload first` when the tank is above 90%.
- **Harvest day sequence** as a three-step wizard: Configure (header + settings) -> Harvest (pass preview) -> Unload/store (tank, receiver, destination). Each step keeps the same field context and can be revisited before the final confirm.
- **Header selector**: compatible headers with a crop-scope checkmark or a red "does not cover corn" warning and the mismatch loss consequence; a one-click suggested header.
- **Settings panel**: concave (4-20 mm), fan (600-1200 rpm) and speed (<=8 kph) sliders with units, a green in-window band and a live rotor-loss estimate; an out-of-window value stays visible with its penalty ("9 kph: +1.5 loss") instead of snapping silently.
- **Harvest preview**: expected bushels at the current loss, loss % labelled an estimate, cracked-grain dock %, fuel, hours, wear, tank fills before unload, wet-holding risk and cash effect, beside the header and settings.
- **Grain tank card**: fill bar with bushels, an unload reminder at 90%, and a receiving truck/bin picker showing free capacity, bushels bounded by tank fill and receiver headroom, defaulted to that headroom.
- **Loss report receipt**: graded bushels, rotor/header/cracked rows, dockage, fuel, hours, wear and destination, with `Harvest another field`; estimates sit beside actuals.
- **Machine card**: condition ring, hours, tank, installed header, service countdown, calibration chips, bound orders, resale and book value, and a `Harvest history` expander.
- **Auction card**: hammer estimate, commission, transport, lien state and net before listing; the settlement reconciles each line.
- Primary flow: Holdings -> Combine card -> header + settings -> Harvest card on a ready field -> preview -> confirm -> tank/unload -> loss report -> store/sell -> service or auction.

## Data and server needs

- Project header crop scope and the current header's covered crops into `MachineView`, so the selector can warn before the engine refuses (`machinery-configure.ts:207-216`).
- Add a typed harvest projection to the dry run: expected bushels with band, rotor/header/cracked loss estimates, dock, fuel, hours, wear, tank fill and receiver headroom.
- Publish combine settings windows and the loss per point so the band and live estimate are engine numbers, not UI guesses.
- Render the already-projected grain tank (`protocol.ts:3015-3016`) and the receiver's free capacity in the unload card.
- Add `unload_grain` to the guided catalog with a receiver picker, bounded bushels and a receipt; today it is tool-only (`machinery-logistics.ts:645-820`).
- Project wet-holding limit and hours per destination lot, and the storage structure headroom, into the harvest/unload flow.
- Project the dealer auction quote (hammer, commission, transport, lien, net) into the listing preview.
- No new route: harvest, unload, storage and auction data already flow through the session context; keep seed redaction in `observation.ts`.

## Accessibility

- Sliders take arrow keys and typed entry, with each slider's name including its unit and range (`action-inputs.tsx:483-607`).
- Tab order reaches header, settings, tank and Unload in that order; Escape leaves the preview without running the pass and returns focus to the Harvest button, mirroring `action-dialog.tsx:215-235`.
- Loss and dock are text with units, never gauge-only; warnings pair an icon and text.
- The tank bar keeps its numeric value under reduced motion (`global.css:216`), and charts carry data tables.
- At 360 px settings and tank cards stack with no horizontal overflow; 44 px targets on sliders and Unload.
- Axe-clean for serious/critical violations with the unload prompt open.

## Player mental model and learnability

- **Prerequisites:** the student can read a field as harvest-ready and knows a combine needs a header matched to the crop and somewhere for the grain to go.
- **Likely misconception:** any header fits any crop and faster is always better. The crop-scope mismatch costs heavily and every kph above 8 adds loss, so the header selector and speed band must carry the numbers.
- **First success:** fit the right header, harvest a small field with settings inside their windows, and unload before the 350 bu tank fills.
- **Teaching order:** header match, tank and unload, settings windows, calibration, the loss report, storage and sale.
- **Safe practice:** the guided harvest-day sequence on a small field lets the student change settings before running the pass, and a rejected harvest rolls back without minting grain.

## Usability risks

- **Ignoring the header mismatch warning** - prevention: a red "does not cover corn" notice with the loss consequence; recovery: a one-click header suggestion.
- **Running settings outside their windows** - prevention: the green band plus a live estimate naming the penalty; recovery: the loss report attributes the loss and links back to the setting.
- **Reading the loss percentage as settled yield** - prevention: projections are marked estimate and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **Overflowing the grain tank mid-pass** - prevention: the fill bar and a 90% reminder; recovery: harvest pauses with an Unload action and the grain stays in the tank.
- **Unloading into a receiver with no headroom** - prevention: the picker shows free capacity and disables a full one with the reason; recovery: an alternate bin or truck is one click away.

## Emotional experience and pacing

- **Before:** anticipation with a little worry about an old, high-hours machine.
- **During:** absorbed focus and a rhythm as the tank fills, with a spike of tension at the unload reminder.
- **After:** pride in graded bushels; honest disappointment, not shame, when cracked grain docks the lot.
- **Peak and ending:** the tank filling and the unload is the peak; the loss report and storage destination is the ending. Remove the fear that a breakdown will appear without warning.

## Juice and feedback moments

- **Grain tank fills** (level 2): the grain level rises and the unload prompt slides in at 90%; reduced motion: numeric fill updates; sound: grain pour, opt-in.
- **Unload** (level 2): bushels count down to the truck as the truck fills, ending on the settled values; reduced motion: final values; sound: auger, opt-in.
- **Setting leaves its window** (level 1): an amber tick appears on the band and the loss number bumps; reduced motion: static tick; sound: none.
- **Loss report** (level 1): rotor, header and cracked-grain rows settle in separately using `fb-rise`; reduced motion: same order, no motion; sound: none.

## Open questions

- Which loss cause - rotor, header or cracked grain - is most common for a new student, and is it the one the report explains best?
- Does the 350 bu tank force an unload decision at a useful rhythm, or does it interrupt the pass too often?
- Is the used-machine condition penalty legible enough without a number on every field operation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Header crop scope is checked with the mismatch loss explained.
- [ ] Settings show a live loss estimate within published windows.
- [ ] Grain tank fill and unload are visible and gated.
- [ ] Losses and cracked-grain dock appear on the lot receipt, not just in a log.
- [ ] Breakdown has a recovery path with a contractor fallback.
- [ ] Resale/auction shows net and NAV before commitment.
- [ ] No raw tool name, JSON or machine id appears on the combine card; header and receiver are named pickers.
- [ ] Every setting is bounded, unit-labelled and defaulted inside its window, and out-of-window values show their loss instead of clamping silently.
- [ ] The harvest preview shows expected bushels, loss, dock, fuel and hours before the pass, with loss labelled an estimate.
- [ ] The pass ends in the loss-report receipt with a harvest-another action.
- [ ] At 360 px settings and tank cards have no horizontal overflow and axe is clean with the unload prompt open.

## Core dependencies (out of scope)

- Header crop scope, settings windows and loss math must be engine-exposed to be shown (`machinery-configure.ts:172-243`; `harvest.ts:342-395`).
- The 365-day combine calibration effect on base loss is a core mechanic (`calibration.ts:83-99`).
- Grain tank capacity, storage receiving and wet-holding clocks are server-side (`bin-entry.ts:213-214`).
- Starting-fleet condition, resale values and lead times are catalog facts (`equipment.json`).
