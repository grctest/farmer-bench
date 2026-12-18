# Combine (used class 7) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-05-combine-class7.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the used class-7 combine is real: it is in the starting fleet at condition 60 and 4,100 hours (`equipment.json:1020-1025`), its machine dossier shows condition, fuel, service, header width and loss rows, calibration with a named consequence, and auction dependants (`equipment-desk.tsx:1419-1973`), and harvest runs through the staged action dialog - but header matching, settings windows, grain-tank/unload and the loss report never reach the player in Guided Farm, so the harvest-day loop the prompt describes is not playable end to end. No old gap is fully closed; the calibration row now carries its interval, due day and consequence (`equipment-desk.tsx:1656-1748`). What is new this run: the engine enforces the header crop scope at activation as well as configuration (`registry-work-order-activation.ts:1422`), the combine loss is posted as a named notice after the pass (`machinery-system.ts:1500-1597`), and the starter combine already matches the prompt's "already in your shed" premise.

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
| Buy/lease a used combine from the dealer | partial | partial | no | Dealer row with tier, width, new/used/lease and lead (`shop-dialog.tsx:121-188`); compare table with delivery and cash after (`:453-574`); no condition or hours on the used unit |
| Header matching with crop scope and mismatch loss | partial | partial | no | `configure_machine` validates header crop scope (`machinery-configure.ts:288-340`); activation re-checks it (`registry-work-order-activation.ts:1422`); the dossier lists header width and loss rows (`equipment-desk.tsx:1527-1541` via `machine-dossier.ts:1204-1236`); no scope checkmark or 18% consequence on the card (`harvest.ts:436-464`) |
| Settings windows with a live loss estimate | no | partial | no | Settings are `configure_machine`/`harvest_field` args (`machinery-configure.ts:555-637`; `field-work.ts:654-678`); the engine prices rotor loss and cracked grain from them (`harvest.ts:354-431`); the guided harvest form shows none of it (`action-catalog.ts:263-272`) |
| Grain tank fill and unload | partial | partial | no | Tank and capacity are projected (`protocol.ts:3490-3491`; `observation.ts:4656-4661`); the equipment desk never renders them (no `grainTank` match in `equipment-desk.tsx`); `unload_grain` exists only as a tool (`machinery-logistics.ts:616-618`) with no guided entry |
| Harvest preview with bushels, loss, dock, fuel, hours | partial | partial | no | Details -> Review with dry-run preview (`action-dialog.tsx:506-588`); harvest inputs are field, machine and operator only (`action-catalog.ts:263-272`) |
| Loss report as the receipt | partial | partial | no | Receipt stage with do-another (`action-dialog.tsx:1043-1134`); the engine returns rotor loss, cracked grain and dockage on the lot (`crop-completion-harvest.ts:1482-1487`) and posts a notice (`machinery-system.ts:1583-1595`), but no loss table is rendered |
| Calibration chip, due day and consequence | yes | partial | no | Calibration board with consequence and CTA (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:783-857`); combine interval 365 days (`calibration.ts:81`) |
| Breakdown, repair and contractor fallback | partial | partial | no | Out-of-service badge and repair days (`equipment-desk.tsx:1465-1474`), booking/resume rows (`:1750-1783`), contractor desk in the office (`office-dialog.tsx:181-184,285`); no fallback offered from a stalled harvest |
| Resale, auction and NAV before commitment | partial | partial | no | Resale and book value in the dossier (`equipment-desk.tsx:749-759`), auction dependants (`:1990-2031`); no hammer, commission or net |
| Wet holding and storage destination | partial | partial | no | Lot wet hours badge (`market-depth.tsx:167-180`), bin wet-holding limit in the engine (`bin-entry.ts:208-209,336-337`); no storage choice in the harvest dialog |
| State persists across save and year boundary | yes | yes | yes | Machine state is persisted session state projected by `observation.ts:4569-4680`; the run store writes snapshots (`sessions/manager.ts:1162-1164`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The guided harvest form has field, machine and operator only (`action-catalog.ts:263-272`); header and combine settings are not rendered, even though the tool accepts them (`field-work.ts:646-678`).
- Header crop scope is enforced in Manual but invisible in Guided: the dossier shows width and loss (`equipment-desk.tsx:1527-1541`) but never "does not cover corn" or the 18% mismatch penalty (`harvest.ts:436-464`).
- Settings have no windows and no live loss: the engine's rotor/cracked-grain curve (`harvest.ts:354-412`) and bounds (`:415-431`) are not projected into any form control.
- The grain tank is published but not shown: `grainTankBu`/`grainTankCapacityBu` (`protocol.ts:3490-3491`) are absent from the equipment desk and from the harvest dialog, and `unload_grain` has no Guided entry (`machinery-logistics.ts:616-618`).
- No harvest deal: expected bushels, loss, dock, fuel, hours and tank fills are missing from the Review step, which shows only changed sections and hashes (`action-dialog.tsx:530-550`).
- No loss report: the receipt (`action-dialog.tsx:1043-1134`) renders the outcome banner, not rotor/header/cracked rows with net graded bushels; the engine's numbers land on the lot and in a notice (`crop-completion-harvest.ts:1482-1487`; `machinery-system.ts:1583-1595`; `language.ts:492`).
- Wet holding is only a lot badge after the fact (`market-depth.tsx:167-180`); the harvest dialog never shows the destination's headroom or wet clock (`bin-entry.ts:208-209`).
- Auction is blind: dependants and fields are listed (`equipment-desk.tsx:1990-2031`) without a net estimate or NAV impact (`machinery.ts:1819-1837`).
- Overdue combine calibration is shown with its consequence (`machine-dossier.ts:436-453`) but the harvest form does not restate the base-loss debit before the pass (`machinery-system.ts:1552-1563`).
- Breakdown recovery is desk-local; a stalled harvest does not offer the contractor fallback the prompt requires (`equipment-desk.tsx:1750-1783`; `office-dialog.tsx:181-184`).
- (new) `TANK_OVERFILL` has no dashboard explanation (`machinery.ts:597`; `language.ts:1064-1078`), and the refuel quick values still exceed every combine tank (`action-fields.ts:1069-1080`; `equipment.json:220,247`).
- (partly fixed) Calibration rows now carry interval, due day, days left, overdue tone, consequence and a Calibrate CTA (`equipment-desk.tsx:1656-1748`) - the old chip gap is now a consequence board; the harvest form still does not use it.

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

- Project header crop scope and the current header's covered crops into `MachineView`, so the selector can warn before the engine refuses (`machinery-configure.ts:330`; `registry-work-order-activation.ts:1422`).
- Add a typed harvest projection to the dry run: expected bushels with band, rotor/header/cracked loss estimates, dock, fuel, hours, wear, tank fill and receiver headroom.
- Publish combine settings windows and the loss per point (`harvest.ts:354-431`) so the band and live estimate are engine numbers, not UI guesses.
- Render the already-projected grain tank (`protocol.ts:3490-3491`) and the receiver's free capacity in the unload card.
- Add `unload_grain` to the guided catalog with a receiver picker, bounded bushels and a receipt; today it is tool-only (`machinery-logistics.ts:616-618`).
- Project wet-holding limit and hours per destination lot (`bin-entry.ts:208-209,336-337`), and the storage structure headroom, into the harvest/unload flow.
- Project the dealer auction quote (hammer, commission, transport, lien, net) into the listing preview (`machinery.ts:1954-2010,2106-2125`).
- No new route: harvest, unload, storage and auction data already flow through the session context; keep seed redaction in `observation.ts`.

## Accessibility

- Sliders take arrow keys and typed entry, with each slider's name including its unit and range (`action-inputs.tsx:717-810`); note the small-screen control height is 40 px (`:749`), below the 44 px target.
- Tab order reaches header, settings, tank and Unload in that order; Escape leaves the preview without running the pass and returns focus to the Harvest button, mirroring `action-dialog.tsx:262-271`.
- Loss and dock are text with units, never gauge-only; warnings pair an icon and text (`equipment-desk.tsx:2005-2008`).
- The tank bar keeps its numeric value under reduced motion (`global.css:216-222`), and charts carry data tables.
- At 360 px settings and tank cards stack with no horizontal overflow (a target, not an evidenced result in this static audit).
- Axe-clean for serious/critical violations with the unload prompt open.

## Player mental model and learnability

- **Prerequisites:** the student can read a field as harvest-ready and knows a combine needs a header matched to the crop and somewhere for the grain to go.
- **Likely misconception:** any header fits any crop and faster is always better. The crop-scope mismatch costs 18% (`harvest.ts:436`), and every kph above 7 adds rotor loss (`:377-383`), so the header selector and speed band must carry the numbers.
- **First success:** fit the right header, harvest a small field with settings inside their windows, and unload before the 350 bu tank fills.
- **Teaching order:** header match, tank and unload, settings windows, calibration, the loss report, storage and sale.
- **Safe practice:** the guided harvest-day sequence on a small field lets the student change settings before running the pass, and a rejected harvest rolls back without minting grain.

## Usability risks

- **Ignoring the header mismatch warning** - prevention: a red "does not cover corn" notice with the loss consequence; recovery: a one-click header suggestion.
- **Running settings outside their windows** - prevention: the green band plus a live estimate naming the penalty; recovery: the loss report attributes the loss and links back to the setting.
- **Reading the loss percentage as settled yield** - prevention: projections are marked estimate and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **Overflowing the grain tank mid-pass** - prevention: the fill bar and a 90% reminder; recovery: harvest pauses with an Unload action and the grain stays in the tank (`language.ts:309`).
- **Unloading into a receiver with no headroom** - prevention: the picker shows free capacity and disables a full one with the reason; recovery: an alternate bin or truck is one click away.
- **Trusting a refuel quick value** - prevention: the field is bounded by the combine tank and the quick values are scaled to it; recovery: the clamp message names the tank.

## Emotional experience and pacing

- **Before:** anticipation with a little worry about an old, high-hours machine.
- **During:** absorbed focus and a rhythm as the tank fills, with a spike of tension at the unload reminder.
- **After:** pride in graded bushels; honest disappointment, not shame, when cracked grain docks the lot.
- **Peak and ending:** the tank filling and the unload is the peak; the loss report and storage destination is the ending. Remove the fear that a breakdown will appear without warning.

## Juice and feedback moments

- **Grain tank fills** (level 2): the grain level rises and the unload prompt slides in at 90%; reduced motion: numeric fill updates; sound: grain pour, opt-in.
- **Unload** (level 2): bushels count down to the truck as the truck fills, ending on the settled values; reduced motion: final values; sound: auger, opt-in.
- **Setting leaves its window** (level 1): an amber tick appears on the band and the loss number bumps; reduced motion: static tick; sound: none.
- **Loss report** (level 1): rotor, header and cracked-grain rows settle in separately using `fb-rise` (`global.css:150-168`); reduced motion: same order, no motion; sound: none.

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

- Header crop scope, settings windows and loss math must be engine-exposed to be shown (`machinery-configure.ts:288-340`; `harvest.ts:354-431`).
- The 365-day combine calibration effect on base loss is a core mechanic (`calibration.ts:81`).
- Grain tank capacity, storage receiving and wet-holding clocks are server-side (`bin-entry.ts:208-209`).
- Starting-fleet condition, resale values and lead times are catalog facts (`equipment.json:196-220,1020-1025`).
