# Combine (used class 7) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-05-combine-class7.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a harvest action and a generic machine dossier exist, but header matching, settings windows with live loss, grain-tank fill and unload, and the post-pass loss report are all absent, so the used-combine harvest day cannot be played or learned from the interface.

## What the prompt asks for

- Run a used class-7 combine profitably: acquisition, header matching, settings, unload and storage.
- Make harvest quality visible: rotor loss, cracked grain and header mismatch losses.
- Teach maintenance under pressure: a breakdown during harvest hurts.
- Keep the grain-handling chain honest: tank, truck, bin, wet holding.
- Show resale and NAV on a substantial used asset.
- Guided Farm: a Harvest card on ready fields, a Combine card in Holdings, and a "Harvest day" sequence (configure -> harvest -> unload -> store).
- Manual: combine detail, header configuration, concave/fan/speed panel, grain tank and unload, refuel, repair, auction.
- AI cockpit: header choice, settings, unload timing and losses per pass.
- Core loop: notice readiness, choose header/settings/calibration, confirm a pass preview, watch the tank fill and loss, unload, then keep harvesting or stop for weather.
- Failure handling: mismatched header refused with crop scope, full tank pauses harvest with Unload, out-of-window settings warned not blocked, overdue calibration explained, and a rejected harvest rolls back without minting grain.
- Accessibility: loss and dock as text with units, keyboard sliders with typed values, icon+text warnings, reduced motion on the tank bar.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest action bound to a machine and operator | partial | partial | partial | `harvest_field` takes `machine_id` and `operator` (`action-catalog.ts:135-144`); generic form only |
| Harvest suggestion on a ready field | partial | no | no | One suggestion when a stage looks mature (`suggestions.ts:39-40,111-125`) |
| Header selector with crop-scope check | no | partial | no | `configure_machine` validates header `crop_scope` (`machinery-configure.ts:37-45`); the UI shows only a raw `headerId` (`protocol.ts:1035`) |
| Settings windows and live rotor-loss estimate | no | partial | no | `headerLoss` prints whatever concave/fan/speed keys are reported (`machine-dossier.ts:1117-1145`); no window or estimate |
| Grain-tank fill and unload | no | partial | partial | `grainTankBu`/`grainTankCapacityBu` exist (`protocol.ts:1047-1048`; `observation.ts:958-963`); `unload_grain` is a specialist tool (`machinery-logistics.ts:648`) with no tank card |
| Calibration chip with overdue state | no | partial | no | Stamp table only (`equipment-desk.tsx:979-1039`; `machine-dossier.ts:730-767`); combine interval is engine-owned (`calibration.ts:55-110`) |
| Loss report after the pass | no | partial | no | Engine computes rotor, cracked-grain and dockage (`crop-completion-harvest.ts:790-846,1630-1642`); the UI shows a generic notice at most |
| Storage destination and wet holding | no | partial | no | Storage structures and wet-holding badges (`storage-desk.tsx:312-450`); not linked to the harvest pass |
| Breakdown recovery | partial | partial | no | Down badge and repair days (`equipment-desk.tsx:233-274,1041-1074`); no harvest-context banner |
| Contractor combine fallback | partial | partial | no | Combine quote and service label (`contractor-desk.tsx:38-55`; `crew-plan.ts:10`) |
| Machine card: condition, hours, tank, header, service, resale | no | partial | no | Dossier sections (`equipment-desk.tsx:758-1264`; `machine-dossier.ts:210-257`) |
| Auction shows net and NAV before listing | no | partial | no | Dependents only (`equipment-desk.tsx:1281-1322`; `machine-dossier.ts:639-696`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- There is no header-matching surface. `configure_machine` enforces `crop_scope` and raises `IMPLEMENT_INCOMPATIBLE` (`machinery-configure.ts:37-45`), but the dashboard never lists compatible headers, never shows a crop-scope checkmark and never states the mismatch loss, so the refusal arrives after the form.
- No settings panel with windows or a live loss estimate. `headerLoss` merely prints reported concave/fan/rotor keys (`machine-dossier.ts:1117-1145`), while the engine derives real rotor loss and cracked-grain dockage from settings and calibration (`crop-completion-harvest.ts:790-846,1630-1642`).
- The grain tank is data without a surface: `grainTankBu` and capacity are projected (`protocol.ts:1047-1048`), but no fill bar, no 90% unload reminder and no receiving truck/bin capacity exist, and `unload_grain` is buried in the tool list (`machinery-logistics.ts:648`).
- Harvest preview is absent: no expected bushels, loss, dock, fuel, hours or "tank fills before unload" before committing a pass.
- The post-pass loss report is absent: the engine posts a `COMBINE_SETTINGS_LOSS` notice (`crop-completion-harvest.ts:1636-1642`) but nothing attributes rotor, header or cracked-grain rows back to the setting that caused them.
- No "Harvest day" sequence and no Combine card in Holdings with 350 bu, 32 L/h, header installed and calibration chip; the Equipment desk is a fleet table plus a long dossier (`equipment-desk.tsx:640-1264`).
- Breakdown during harvest has no harvest-context recovery: the Down badge is generic (`equipment-desk.tsx:258-261`) and there is no "harvest is waiting" banner, contractor shortcut or readiness-days line.
- Auction is blind to hammer, commission, transport, lien and NAV delta (`equipment-desk.tsx:1281-1322`), which matters most on a used asset this large.
- Hints and tutorial do not cover header, settings, tank or unload: the harvest hint is one sentence (`hints.ts:13-14`) and objectives stop at "Harvest a crop" (`tutorial.ts:70-107`).

## Proposed UX

- **Harvest card** on a harvest-ready field: crop, acres, moisture with the 15% window, expected bushels band, header chip (`Corn header - fits` / `Wheat header - does not cover corn`), tank fills before unload and a primary `Start harvest day` button.
- **Harvest day sequence** (guided stepper, skippable): `Configure header` -> `Set the machine` -> `Harvest` -> `Unload` -> `Store`. Each step is one panel, not a wall; the next step is disabled with a reason until the current one is valid.
- **Header selector**: compatible headers with a crop-scope checkmark, an explicit red row for an incompatible one ("does not cover corn - 18% header loss"), switch time and installed state; the mismatch is blocked with a one-click suggestion.
- **Settings panel**: concave (4-20 mm), fan (600-1200 rpm) and speed (<= 8 kph) sliders with the green in-window band, typed entry, a live rotor-loss estimate and the plain rule "1 point per out-of-window setting, 1.5 per kph over 8".
- **Harvest preview sheet**: expected bushels, loss %, cracked-grain dock %, fuel litres, engine hours, tank fills before unload and the storage destination; estimates are labeled and separated from the settled ticket.
- **Grain tank card** in the harvest view: fill bar with bushels/capacity, receiving truck or bin with free capacity, an `Unload` action at 90% and a pause state when the tank is full.
- **Loss report** after the pass: rotor, header and cracked-grain rows settling separately, net graded bushels, and a link from each row back to the setting that drove it; the journal keeps estimate beside actual.
- **Combine card** in Holdings: condition ring, 4,100 h, 350 bu tank, 32 L/h, header installed, service countdown, calibration chip and resale/book value, with `Repair`, `Refuel`, `Auction` verbs.
- **Primary flow:** field ready -> Harvest card -> header -> settings -> preview -> harvest -> tank/unload -> loss report -> store or next field.
- **Auction card**: hammer estimate, commission, transport, lien state, net estimate and NAV delta before listing, reconciled after settlement.

## Data and server needs

- Extend `MachineView` (`protocol.ts:1018-1053`) with header and settings detail: installed header id and name, crop scope, concave/fan/speed values, their windows, loss coefficients, calibration interval/overdue and service interval.
- Add a typed `HarvestPlanView` (or `EquipmentDeskView` slice, `protocol.ts:994-997`): expected bushels, rotor/header/cracked-grain loss, dockage, fuel, hours, tank fills, receiving destination and free capacity, derived from the same engine settlement path (`crop-completion-harvest.ts:790-846`).
- Project header compatibility from the catalog plus `configure_machine` validation so the UI can name the matching header before the form (`machinery-configure.ts:37-45`).
- Carry the settled loss fields (`rotorLossPct`, `crackedGrainPct`, `dockageCentsPerBu`, header loss) into the `TurnResult` details and journal so the loss report is a settled ticket, not a guess.
- Expose grain tank level/capacity and unload receiving options from `unload_grain` (`machinery-logistics.ts:648`) in the context.
- Add named preview details for `harvest_field`, `configure_machine` and `unload_grain`; keep seed redaction in `observation.ts`.
- No new route: the session context and specialist tools already carry the data (`sessions.ts:40-178`).

## Accessibility

- Loss and dock percentages are text with units beside any gauge; the tank bar carries `aria-valuetext` in bushels.
- Settings sliders are keyboard-operable with arrow increments and typed values; each has its window as a described range.
- Warnings pair icon and text; the header mismatch is a labeled row, not red alone.
- Reduced motion keeps the tank bar and loss rows updating numerically without animation.
- Tabular numbers and AA contrast; the sequence stepper is a real list with `aria-current` and Escape closes without losing settings.

## Player mental model and learnability

- **Prerequisites:** the student reads a field as harvest-ready and knows a combine needs a crop-matched header and somewhere for the grain to go.
- **Likely misconception:** any header fits any crop and faster is always better. The header selector carries the 18% mismatch and the speed band carries 1.5 points per kph.
- **First success:** fit the right header, harvest a small field with settings inside their windows, and unload before 350 bu fills.
- **Teaching order:** header match -> tank and unload -> settings windows -> calibration -> loss report -> storage and sale.
- **Safe practice:** the guided sequence lets the student change settings before running the pass, and a rejected harvest rolls back without minting grain.

## Usability risks

- **Ignoring the header mismatch warning** - prevention: a red row with "does not cover corn" and the 18% loss consequence; recovery: a one-click header suggestion.
- **Running settings outside their windows** - prevention: the green band plus a live loss estimate that names the per-point and per-kph rules; recovery: the loss report attributes the loss and links back to the setting.
- **Reading the loss percentage as settled yield** - prevention: projections are marked estimate and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **Overflowing the grain tank mid-pass** - prevention: the fill bar and a 90% unload reminder; recovery: harvest pauses with an `Unload` action.

## Emotional experience and pacing

- **Before:** anticipation with a little worry about an old, high-hours machine.
- **During:** absorbed focus and rhythm as the tank fills, with tension at the unload reminder.
- **After:** pride in graded bushels; honest disappointment, not shame, when cracked grain docks the lot.
- **Peak and ending:** the tank filling and unloading is the peak; the loss report and storage destination is the ending. Remove the fear that a breakdown appears without warning.

## Juice and feedback moments

- **Grain tank fills** (level 2): the level rises and the unload prompt slides in at 90%; reduced motion: numeric fill updates; sound: grain pour, opt-in.
- **Unload** (level 2): bushels count down to the truck as the truck fills; reduced motion: final values; sound: auger, opt-in.
- **Setting leaves its window** (level 1): an amber tick appears on the band and the loss number bumps; reduced motion: static tick; sound: none.
- **Loss report** (level 1): rotor, header and cracked-grain rows settle in separately; reduced motion: same; sound: none.

## Open questions

- Which loss cause - rotor, header, cracked grain - is most common for a new student, and does the report explain that one best?
- Does the 350 bu tank force a useful unload rhythm, or does it interrupt the pass too often?
- Is the used-machine condition penalty legible without a number on every field operation?

## Acceptance criteria

- [ ] A student can configure a header and harvest a field without reading JSON.
- [ ] Header crop scope is checked with the mismatch loss explained.
- [ ] Settings show a live loss estimate within the published windows.
- [ ] Grain-tank fill and unload are visible and gated.
- [ ] Losses and cracked-grain dock appear on the lot, not just in a log.
- [ ] Breakdown has a recovery path with a contractor fallback.
- [ ] Resale/auction shows net and NAV before commitment.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Header crop scope, settings windows and loss math are engine rules the UI can only reflect (`crop-completion-harvest.ts:790-846`).
- The 365-day calibration effect on base rotor loss is a core mechanic (`calibration.ts:55-110`).
- Grain tank capacity, storage receiving and wet-holding clocks are server-side.
- Starting-fleet condition, resale values and lead times are catalog facts (`equipment.json:196-222`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - There is no header-matching surface. `configure_machine` enforces `crop_scope` and raises `IMPLEMENT_INCOMPATIBLE` (`machinery-configure.ts:37-45`), but the dashboard never lists compatible headers, never shows a crop-scope checkmark and never states the mismatch loss, so the refusal arrives after the form. - still open
  - No settings panel with windows or a live loss estimate. `headerLoss` merely prints reported concave/fan/rotor keys (`machine-dossier.ts:1117-1145`), while the engine derives real rotor loss and cracked-grain dockage from settings and calibration (`crop-completion-harvest.ts:790-846,1630-1642`). - _likely addressed - verify_ (wave: "calibration state")
  - The grain tank is data without a surface: `grainTankBu` and capacity are projected (`protocol.ts:1047-1048`), but no fill bar, no 90% unload reminder and no receiving truck/bin capacity exist, and `unload_grain` is buried in the tool list (`machinery-logistics.ts:648`). - still open
  - Harvest preview is absent: no expected bushels, loss, dock, fuel, hours or "tank fills before unload" before committing a pass. - still open
  - The post-pass loss report is absent: the engine posts a `COMBINE_SETTINGS_LOSS` notice (`crop-completion-harvest.ts:1636-1642`) but nothing attributes rotor, header or cracked-grain rows back to the setting that caused them. - still open
  - No "Harvest day" sequence and no Combine card in Holdings with 350 bu, 32 L/h, header installed and calibration chip; the Equipment desk is a fleet table plus a long dossier (`equipment-desk.tsx:640-1264`). - _likely addressed - verify_ (wave: "calibration state")
  - Breakdown during harvest has no harvest-context recovery: the Down badge is generic (`equipment-desk.tsx:258-261`) and there is no "harvest is waiting" banner, contractor shortcut or readiness-days line. - still open
  - Auction is blind to hammer, commission, transport, lien and NAV delta (`equipment-desk.tsx:1281-1322`), which matters most on a used asset this large. - still open
  - Hints and tutorial do not cover header, settings, tank or unload: the harvest hint is one sentence (`hints.ts:13-14`) and objectives stop at "Harvest a crop" (`tutorial.ts:70-107`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
