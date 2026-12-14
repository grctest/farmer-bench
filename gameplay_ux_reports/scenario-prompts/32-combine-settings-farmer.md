# Combine settings and harvest loss - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/32-combine-settings-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already renders a machine dossier with power check, header-and-loss rows, field-condition warnings, service marker, calibration board, repair-and-resume list, parts, booking board and shop compare, and machine care is a guided wizard; but combine settings are reachable only through the raw-arguments editor, no loss meter separates header, rotor, cracked-grain and moisture loss, and there is no header card, operator-skill card or season comparison.

## What the prompt asks for

- Know before booking: crop maturity, field trafficability, machine condition, fuel, current settings, header state, operator qualification and the work window in one readiness read.
- Keep the machine ready: service, repair, parts, calibration and fuel, each with the downtime it costs and the orders it blocks.
- Tune for the crop and condition: concave, fan, rotor, sieve and ground speed within engine bounds with the loss-versus-cracking trade-off visible per lever.
- Match the header: crop scope, power demand, switch time and a rock trap that protects the rotor.
- Time the pass: work window, grain moisture, shatter risk, forecast frost and operator skill at completion.
- Settle honestly: loss-adjusted yield, test weight and grade, cracked grain, lot value and the machine ledger lines.
- Judge the year: whether tuning paid, and what wrong headers, rock strikes and downtime cost in bushels and dollars.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Readiness header: condition, fuel, header, operator, service, grounding, window | partial | partial | partial | `equipment-desk.tsx:758-807` dossier with condition and fuel gauges, `:788-798` out-of-service and repair time; `:866-899` field conditions; operator and settings summary absent |
| Service, repair, parts, calibration and fuel with downtime | yes | yes | partial | `equipment-desk.tsx:933-977` service, `:979-1039` calibration, `:1041-1074` repair and resume, `:1076-1144` parts, `:1569-1629` service queue; `power-panel.tsx:112-285` via `equipment-desk.tsx:1438` |
| Tune combine settings with bounds and a loss preview | no | partial | partial | `harvest_field` accepts concave/fan/rotor/sieve/speed (`registry-work-order-harvest.ts:48-88`, bounds `:99-108`); the guided form exposes only machine and operator (`action-catalog.ts:134-143`), settings live in the raw JSON editor (`action-dialog.tsx:200-210`) |
| Loss meter: header, rotor, cracked grain, dockage kept separate | partial | partial | partial | `machine-dossier.ts:1117-1145` `headerLoss` reads reported fields only; cracked grain reaches lot quality (`lot-quality.ts:126-132`); rotor loss is never projected |
| Header card: crop scope, power, switch time, rock-trap state | partial | partial | partial | `equipment-desk.tsx:432-443` attachment/header id, `:809-848` power check; crop scope and rock trap appear only as engine refusals (`harvest.ts:483-499`, `:503-536`) |
| Timing card: work window, moisture, shatter, frost, operator skill | partial | partial | partial | `machine-dossier.ts:1147-1245` moisture, trafficability, stand, compaction, frost, wind; `equipment-desk.tsx:901-931` delivery window; operator is free text (`action-dialog.tsx:536-549`) |
| Repair card: quote, parts delay, downtime, paused orders | yes | yes | partial | `equipment-desk.tsx:1041-1074` lists every work order with status and next step; `repair-machine` is a guided action (`action-catalog.ts:519-525`) |
| Harvest report: gross, losses by cause, net, grade, cracked grain | partial | partial | partial | `crop-desk.tsx:574-611` field performance says "Attribution names linked causes; it is not a final loss number"; `harvest-attribution.ts:237-309` |
| Rock strike costs time and money, shown as such | partial | partial | partial | `harvest.ts:503-536` damage bill and downtime, `:539+` applies the downtime; the UI shows the resulting repair record and out-of-service badge but never names the rock |
| Grounded machine pauses and resumes dependent orders | yes | partial | partial | `equipment-desk.tsx:1041-1074` resume section; `machine-plan.ts:64-84` status warnings |
| Operator skill shown on the order and reflected in completion | no | partial | partial | Operator is an optional text input (`action-catalog.ts:134-143`); crew roster with skill lives only in `crew-plan.ts:189-213` and the workforce panel |
| Season view: settings per crop against losses, downtime, repair cost | no | no | no | No season settings view; `season-recap.ts:139-163` is generic money plus score |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- No combine-settings panel inside the harvest order. Because `deriveInputs` drops optional properties for catalog actions (`action-catalog.ts:1157-1185`), concave, fan, rotor, sieve and ground speed exist only behind "Expert: extra arguments (JSON)" (`action-dialog.tsx:200-210`); a student never sees a lever, a bound or an explanation.
- No loss preview per lever. The engine already models the effect - `combineRotorLossPct` and `crackedGrainDockPct` at `machinery.ts:1793-1840` - but the preview payload carries no loss-by-cause detail and no component renders it.
- `headerLoss` (`machine-dossier.ts:1117-1145`) is a flat list of whatever the machine record reports; there is no header card that states crop scope, power demand, switch time or rock-trap state before the order is booked.
- No loss meter component: header loss, rotor loss, cracked grain and dockage are never shown together, so the player cannot tell which cause moved.
- The operator is a free-text field with an auto-bind hint (`action-dialog.tsx:1136-1150`); skill, shift and qualification are not on the harvest order even though the crew roster knows them.
- The rock strike is invisible as a rock: the damage bill and downtime surface as a generic repair record and an out-of-service badge (`equipment-desk.tsx:788-798`), with no cause tag.
- No season comparison of settings used per crop against the losses, downtime and repair cost they produced.
- Suggestions cannot raise combine-specific advice such as "rotor loss is rising - slow down" (`suggestions.ts:111-125` only offers a generic harvest suggestion).

## Proposed UX

- **Machine header strip (always visible on the Equipment desk and in the harvest order):** condition, fuel, header, operator, next service and a grounding badge as chips, each opening its dossier section. A grounded machine shows the blocking order inline.
- **Combine settings panel (inside the harvest order, after field and machine):** one row per engine-accepted lever - concave (mm), fan (rpm), rotor (rpm), sieve (mm), ground speed (km/h) - with its engine bounds, a one-line plain explanation, the current value and an estimate chip. Levers the engine rejects are disabled with "not available on this machine", never a dead slider.
- **Loss preview:** as a lever moves, four cause bars (header, rotor, cracked grain, dockage) plus a total update from the engine estimate; the bars are labelled estimates until the pass settles. A "last good setting" and "last season's setting for this crop" shortcut sit beside Reset.
- **Header card:** crop-scope chips, the power-match gauge, switch time and rock-trap state; a mismatch is refused before booking and names the compatible header.
- **Timing card:** work window, moisture, shatter risk, frost, and the assigned operator with skill and shift from a picker rather than free text.
- **Repair card:** quote, parts delay, downtime days and the paused orders with their resume step; a rock strike adds a cause line and its repair bill.
- **Harvest report card:** gross yield, losses by cause, net bushels, test weight, grade, cracked-grain share, lot value and the ledger lines for fuel, wear and repair - each line marked estimate or settled.
- **Season view:** a table of settings used per crop against the resulting losses, downtime and repair cost, with the best and worst pass called out.
- **Primary flow:** Equipment desk -> machine -> header and settings -> tune one lever -> preview loss -> book harvest -> read report -> season comparison.

## Data and server needs

- Extend `MachineView` (`protocol.ts:994-1056`) with accepted combine levers, their engine bounds, current values, header crop scope, rock-trap state and the bound operator with skill.
- Add a typed settings-preview payload to `PreviewResult.details` for `harvest_field`: loss by cause, cracked grain, dockage, header mismatch, rock risk and downtime, with the same keys on the settled report.
- Project `harvest-summary.ts` (`:95-160`) into a `CombineSeasonView` under `DeskViews` so the season table reads engine records rather than UI sums.
- Publish the paused-order list from the scheduler rather than deriving it in `resumePlan` from `context.workOrders`.
- Add guided verbs in `action-catalog.ts` for `configure_machine`, `calibrate_equipment` and `refuel` beside the existing repair action.
- Keep `redactSeeds`; machine ids, settings and lot ids must survive redaction while RNG seeds do not.

## Accessibility

- Keyboard path: farm map -> Equipment desk -> machine row -> settings -> Review -> confirm; `useFocusTrap` already covers the action dialog (`action-dialog.tsx:64`).
- No colour-only state: header loss, rotor loss, cracked grain, grounded and paused each carry an icon, a word and a number.
- Units always: mm, rpm, km/h, %, bu/ac, $/bu, $, with tabular figures so the preview does not shift as values change.
- The loss breakdown has a text summary and a table toggle; the season table has a caption and column headers.
- Reduced motion removes gauge and bar easing; final values appear immediately.
- Explain "concave", "rotor", "dockage" and "test weight" on first use - only dockage and test weight exist in `glossary.ts:93-120`, so concave and rotor need entries.

## Player mental model and learnability

- **Prerequisites:** a combine separates grain from straw, settings trade clean grain against cracked grain, a header is crop-specific, and machines wear, break and need service.
- **Likely misconception:** "More ground speed means more done." The settings panel must show rotor loss and cracked grain rising as speed rises, on the same screen as the lever.
- **First success:** harvesting a field and reading a report that names where the bushels went, then changing one lever and seeing the estimate move.
- **Teaching order:** readiness -> header -> settings -> timing -> report -> repair and recovery -> season comparison.
- **Safe practice:** practice mode; every lever is previewed before booking; a repair quote is shown before confirm; a rock strike in a practice run teaches the trap without a real ledger hit.

## Usability risks

- **A setting looks adjustable but changes nothing** - prevention: only engine-accepted levers render, and unavailable ones state why; recovery: the settled report shows which settings were actually used.
- **Loss is blamed on the wrong cause** - prevention: the report keeps header, rotor, cracked grain and moisture separate with the settings used beside them; recovery: the cause rows link to the lever that moved them.
- **A header mismatch is discovered at the field** - prevention: the header card states crop scope and power before booking; recovery: the refusal names the compatible header and offers configure.
- **Trust risk: downtime is a surprise** - prevention: the repair card shows parts delay, downtime days and the paused orders before the player confirms; recovery: the resume list and the ledger line.

## Emotional experience and pacing

- **Before:** focused readiness - the machine, the fuel, the window.
- **During:** the concentration of tuning by meter, one lever at a time, with the estimate answering instantly.
- **After:** pride in a clean sample; honest frustration when a rock wins.
- **Peak and ending:** the first tuned harvest report is the peak; the season comparison is the ending. Remove the feeling that settings are decorative.

## Juice and feedback moments

- **Lever moved** (level 1): the estimate bars ease to their new widths and the value stays exact; reduced motion: bars jump to final; sound: none.
- **Harvest report** (level 2): the cause bars settle one by one and the net bushels count to the settled value, skippable; reduced motion: final numbers with a highlight; sound: a combine wind-down, opt-in.
- **Breakdown** (level 2): the machine chip turns to a down badge and the blocking order slides in; reduced motion: static badge; sound: one low note, opt-in.
- **Season comparison** (level 3): two crop rows settle side by side with the better loss highlighted; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- How many levers can a student tune before the panel becomes a spreadsheet - three, or all five?
- Should the loss meter be live during the pass, or only as an estimate before and a settled report after?
- Is the header choice best taught as a refusal or as a priced mistake the player may accept?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every combine lever is either adjustable with a visible effect or explicitly unavailable with a reason.
- [ ] The header card states crop scope, power and switch time before the harvest order.
- [ ] The harvest report separates header, rotor, cracked-grain and moisture losses, each marked estimate or settled.
- [ ] A rock strike costs repair time and money, names the cause, and appears in the ledger.
- [ ] A grounded machine pauses its work orders and resumes them after repair.
- [ ] The work window is revalidated when a queued order runs.
- [ ] The operator's skill is shown on the order and reflected in completion.
- [ ] Fuel, wear and repair post to the ledger.
- [ ] The season view compares settings by crop with the resulting losses, downtime and repair cost.

## Core dependencies (out of scope)

- Settings loss, rotor loss, cracked grain, header mismatch and rock outcomes are engine models (`machinery.ts:1778-1840`, `harvest.ts:352-536`).
- Machine wear, breakdown, repair quotes, parts delay and downtime are engine authority.
- Work windows, trafficability, dry-down and shatter are engine models.
- The settings schema is engine-owned; the UI must not expose a lever the engine rejects.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain.
- **Still open:**
  - No combine-settings panel inside the harvest order. Because `deriveInputs` drops optional properties for catalog actions (`action-catalog.ts:1157-1185`), concave, fan, rotor, sieve and ground speed exist only behind "Expert: extra arguments (JSON)" (`action-dialog.tsx:200-210`); a student never sees a lever, a bound or an explanation.
  - No loss preview per lever. The engine already models the effect - `combineRotorLossPct` and `crackedGrainDockPct` at `machinery.ts:1793-1840` - but the preview payload carries no loss-by-cause detail and no component renders it.
  - `headerLoss` (`machine-dossier.ts:1117-1145`) is a flat list of whatever the machine record reports; there is no header card that states crop scope, power demand, switch time or rock-trap state before the order is booked.
  - No loss meter component: header loss, rotor loss, cracked grain and dockage are never shown together, so the player cannot tell which cause moved.
  - The operator is a free-text field with an auto-bind hint (`action-dialog.tsx:1136-1150`); skill, shift and qualification are not on the harvest order even though the crew roster knows them.
  - The rock strike is invisible as a rock: the damage bill and downtime surface as a generic repair record and an out-of-service badge (`equipment-desk.tsx:788-798`), with no cause tag.
  - No season comparison of settings used per crop against the losses, downtime and repair cost they produced.
  - Suggestions cannot raise combine-specific advice such as "rotor loss is rising - slow down" (`suggestions.ts:111-125` only offers a generic harvest suggestion).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
