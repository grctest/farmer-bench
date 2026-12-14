# 8-row planter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-14-planter-8row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - planting is a first-class Guided chore with a season wizard, seed suggestions, field conditions, a full machine dossier and a stand/replant card, but the planting window, a single readiness checklist, calibration consequences and factory-option effects are scattered or absent.

## What the prompt asks for

- Make planting a timed, satisfying job: field, crop, population, depth, options, tractor and seed all visible before the pass.
- Make calibration meaningful: an overdue planter visibly produces a worse stand, and calibrating is a cheap, quick fix.
- Teach capacity as a window: 5 ac/h against the optimum planting window, not just a number.
- Make tractor compatibility and no-till/trafficability gates plain before the player commits.
- Keep the planter's wear, service, breakdown, repair and lay-up on the same asset page.
- Keep every planted acre traceable to a stand the player can inspect.
- Provide a Planting Wizard, readiness checklist, stand-check card, planter asset page, shop compare card and planting log.
- Support crew planting, a multi-field planting queue and per-pass review in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant a field | yes | yes | partial | Plant maps to `plant_field` with a field target and machine/operator inputs (`action-catalog.ts:44-51`); AI calls appear in the transcript (`RunDetail.tsx:597-630`) |
| Crop / seed selection with seed on hand | partial | partial | no | Crop options from `context.crops`; `seed_units` is suggested from acres x catalog rate (`action-catalog.ts:1323-1398`); seed lots are listed in the Crop desk (`crop-desk.tsx:441-468`) |
| Population and depth controls | partial | partial | no | Whatever keys the generated schema declares, rendered generically (`action-dialog.tsx:501-535`); engine validates depth and population (`registry-work-order-planting.ts:944-1048`); no recommended ranges |
| Planting window / trafficability | partial | partial | no | Trafficability chips and reasons (`crop-desk.tsx:970-1074`; `crop-plan.ts:99-108`); the plant tool refuses untrafficable fields by default (`field-work.ts:295`); the catalog window (`crops.ts:274-299`) is not projected |
| Tractor hp match | partial | partial | no | Power check compares engine and implement kW on the Equipment dossier (`equipment-desk.tsx:809-848`; `machine-dossier.ts:1057`); the planting form only offers a machine select |
| Calibration state / overdue warning | partial | partial | no | Calibration board with days since (`equipment-desk.tsx:979-1039`; `machine-dossier.ts:730-795`); the engine applies 12% population error and 8% draft uplift when overdue (`calibration.ts:279-294`, `335-336`; `machinery-system.ts:1336-1347`); nothing in the planting flow |
| Factory options with price/weight/effect | no | partial | no | `buy_machine` accepts option ids; the form is generic and explains no field effect |
| Preview acres, seed, hours, diesel, cost, stand | partial | partial | no | `CropSeasonWizard` previews field facts and warnings (`crop-season-wizard.tsx:44-84`; `season-plan.ts:30-109`); the engine preview lists sections and primitive details (`action-dialog.tsx:249-382`) |
| Stand check after emergence | yes | partial | partial | `FieldStandCard`: emerged plants/ac, crust loss, replant recommendation, weather outlook and a Replant button (`field-stand-card.tsx:156-266`); no per-zone map |
| Planter condition / service / repair / lay-up | yes | yes | partial | Fleet rows and full dossier: condition, fuel, hours, service, repair, parts, booking, auction (`equipment-desk.tsx:233-274`, `758-1330`); `MachineView` carries the facts (`observation.ts:886-980`) |
| Shop compare (price, lead, hp, width, ac/h) | no | no | no | The equipment tab opens one `Buy machinery` form (`shop-dialog.tsx:124-133`); specs live in the catalog (`equipment.json:86-112`) |
| Planting log by field | partial | partial | partial | Journal is browser-local (`language.ts:117-153`); generic records (`records.ts:178-232`); stand card is the closest field-level view |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The wizard is not a planting wizard.** `CropSeasonWizard` picks a field and an operation, then opens the generic form (`crop-season-wizard.tsx:37-41`, `118-149`); there is no seed picker, no population/depth recommendation and no right-hand planter preview.
- **No readiness checklist.** Tractor power, seed availability, calibration currency, trafficability and planter condition never appear together, so refusals arrive as engine codes after submission.
- **Calibration is disconnected.** The planter's calibration stamps are in `MachineView.calibration` (`observation.ts:890-976`) and the calibration board (`equipment-desk.tsx:979-1039`), but the planting flow never warns that an overdue planter causes a 12% population error (`calibration.ts:279-294`, `335-336`).
- **The window is not surfaced.** The crop catalog has a planting window and `withinPlantingWindow()` (`crops.ts:274-299`), but no field card says `Planting window open - 6 days left`.
- **Tractor compatibility is out of flow.** The hp mismatch is only visible on the Equipment desk, not where the machine is chosen.
- **Factory options are blind.** Options can be passed to `buy_machine`, but the planter detail shows no option list with price, weight or compaction effect.
- **The stand card is not a diagnosis.** It shows emergence, crust loss and a replant flag (`field-stand-card.tsx:200-257`), but not target population, gap pattern, zone map or a cause note linking to calibration or depth.
- **No 8-row shop compare.** Price, 0-day lead, 75 hp, 6.1 m and 5 ac/h never appear together as a purchase decision.
- **No settled post-pass summary.** The preview is the generic engine preview, and the journal is local, not inspectable evidence.
- **AI review is shallow.** The cockpit shows tool calls, not settings, seed use, acres or stand outcome per pass.

## Proposed UX

- **Planting Wizard** from a field's Plant chip: steps Field -> Crop & seed -> Machine -> Settings -> Review; the field picker shows window and trafficability badges, the crop picker shows the recommended population band, and the seed picker shows seed on hand in units and acres covered.
- **Readiness checklist** pinned above the wizard: Tractor 75 hp+, seed available, calibration current, field trafficable, planter not grounded. Each row is a green check or an amber action link that opens the fix (tractor picker, Shop, Calibrate, another field).
- **Window badge** on the field card and wizard: `Planting window open - 6 days left`, or `Window closed - opens day 92`.
- **Population and depth steppers** with the catalog recommended range, an out-of-band warning and the acres x rate seed total updating live.
- **Factory option toggles** with price, weight and a compaction note; the preview compares expected stand with and without the heavier set.
- **Tractor picker** with hp match: `This tractor has 60 hp; the planter needs 75`.
- **Preview:** acres, seed units, operator hours, diesel, cost, expected stand marked `est.`, and warnings for underpowered tractor, wet field or overdue calibration.
- **Post-pass summary and stand-check card:** emerged versus target population, gap pattern, a small zone heat overlay, a `what caused it` note (calibration, depth, crusting, compaction) and a Calibrate link.
- **Shop compare card** for the 8-row: new / used / lease, 0-day lead, 75 hp requirement, 6.1 m width and 5 ac/h capacity.
- **Primary flow:** field chip opens the wizard pre-filled -> checklist resolves amber rows -> preview -> Plant -> stand check after emergence.
- **Labels and modes:** expected stand and seed use are `est.` until the stand check; units are ac, seeds/ac, in, hp, m, ac/h and currency. The wizard is `Human + advisor`, the Manual form is `Human`, a queued crew plan is `Hybrid`, and a model-run pass in the AI cockpit is `AI`.

## Data and server needs

- Promote the field's planting window, trafficability, no-till policy and residual plant-back state into the fields projection; the catalog window already exists (`crops.ts:274-299`), and trafficability already rides in the field observation (`crop-desk.tsx:970-1074`).
- Add planter calibration state, attached tractor, installed options and delivery status to the machinery projection (`observation.ts:886-980`); calibration and delivery already exist, attached tractor and options may not.
- Expose catalog specs (75 hp, 6.1 m, 5 ac/h, 0-day lead) in the shop compare card; they are catalog values (`equipment.json:86-112`) but not in `TurnContext`.
- Return typed `plant_field` preview details: acres, seed units, hours, diesel, cost, expected stand and warnings (`protocol.ts:1240-1248`).
- Add a stand outcome record (population, depth, options, cause) to records or a typed `StandView`; the observation already carries emerged plants, crust loss and a replant flag (`field-stand-card.tsx:106-124`).
- Expose the population band per crop (`seed-populations.ts`) so the stepper can show a recommended range rather than an arbitrary number.

## Accessibility

- Field and tractor pickers are searchable selects; steppers take arrow keys; the primary Plant button is last in tab order after the preview.
- Window and trafficability badges use icon + text, not colour alone.
- Reduced motion disables the field-map sweep and number tweening (`global.css:216`).
- Units are always shown (ac, seeds/ac, in, hp, m, ac/h); population uses thousands separators.
- The stand map has a table alternative with per-zone values.

## Player mental model and learnability

- **Prerequisites:** the student has a field in the planting phase, knows seed goes in at a depth and population, and has seen a stand or emergence number.
- **Likely misconception:** if the planter runs, it plants well. An overdue calibration produces uneven emergence, and a wet or frozen field should not be planted at all, so the readiness checklist must be visible before the wizard.
- **First success:** plant a small field inside the window with the guided fixed crop and population, then read the stand check after emergence.
- **Teaching order:** the window, tractor and seed readiness, population and depth, calibration, factory options, then stand diagnosis.
- **Safe practice:** a rejected pass does not double-plant or double-charge, and the stand check explains what a bad pass cost.

## Usability risks

- **Planting with an underpowered tractor** - prevention: the readiness row compares hp (`This tractor has 60 hp; the planter needs 75`); recovery: the tractor picker is in the refusal.
- **Skipping calibration** - prevention: the warning names the 12% population error and the one-hour fix; recovery: the stand check links the cause to Calibrate.
- **Reading a heavier option set as a free upgrade** - prevention: each factory option shows price, weight and a compaction note; recovery: the preview compares expected stand with and without.
- **Trusting the stand forecast as the final stand (trust)** - prevention: it is labelled `est.` until the stand check, with units ac, seeds/ac, in, hp, m, ac/h and currency; mode labels as above. Recovery: the stand check shows the settled emerged-versus-target result with a cause note.

## Emotional experience and pacing

- **Before:** urgency - the planting window is short.
- **During:** focused setup, with a rhythm as acres roll.
- **After:** hope at emergence, then an honest stand check.
- **Peak and ending:** the even-emergence stand check is the peak; the field map is the ending. Remove the frustration of an unexplained thin stand.

## Juice and feedback moments

- **Planting pass runs** (level 2): the field map fills row by row and the seed bin drains; reduced motion: map fills instantly; sound: planter clatter, opt-in.
- **Readiness checklist greens up** (level 1): each row flips from amber link to green check; reduced motion: instant flip; sound: none.
- **Calibration overdue banner** (level 1): an amber banner with the estimated stand loss; reduced motion: static; sound: none.
- **Stand check card** (level 2): emerged versus target bars compare, with the cause note; reduced motion: final bars; sound: none.

## Open questions

- Does the 5 ac/h capacity make the window feel like a real constraint on a starter farm?
- Which cause - depth, calibration, crusting, compaction - do students misdiagnose most, and can the stand check fix that?
- Is a no-till coulter worth its weight for a first-season student, or is it a trap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can plant a field from the wizard.
- [ ] The readiness checklist covers tractor power, seed, calibration, trafficability and planter condition.
- [ ] An overdue calibration produces a visibly worse stand and a clear cause-and-fix link.
- [ ] The preview shows acres, seed, hours, diesel, cost and expected stand before confirming.
- [ ] Planting a no-till field or an underpowered tractor is refused with a plain reason.
- [ ] Factory options show their price, weight and field effect.
- [ ] Every planted acre is inspectable in the field map and records.
- [ ] Retrying a rejected pass does not double-plant or double-charge.

## Core dependencies (out of scope)

- The exact emergence, population-error and compaction math, seed prices and crop-yield response are engine-owned; the UI displays their outcomes.
- Field capacity and working width come from the catalog; if they are absent from a projection, the UI must not invent them.
- Calibration kinds and intervals are engine-owned; if planter calibration is not live, do not show a calibration control.
- Repair quotes, downtime, auction fees and depreciation are engine economics.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **The wizard is not a planting wizard.** `CropSeasonWizard` picks a field and an operation, then opens the generic form (`crop-season-wizard.tsx:37-41`, `118-149`); there is no seed picker, no population/depth recommendation and no right-hand planter preview. - still open
  - **No readiness checklist.** Tractor power, seed availability, calibration currency, trafficability and planter condition never appear together, so refusals arrive as engine codes after submission. - _likely addressed - verify_ (wave: "calibration state")
  - **Calibration is disconnected.** The planter's calibration stamps are in `MachineView.calibration` (`observation.ts:890-976`) and the calibration board (`equipment-desk.tsx:979-1039`), but the planting flow never warns that an overdue planter causes a 12% population error (`calibration.ts:279-294`, `335-336`). - _likely addressed - verify_ (wave: "calibration state")
  - **The window is not surfaced.** The crop catalog has a planting window and `withinPlantingWindow()` (`crops.ts:274-299`), but no field card says `Planting window open - 6 days left`. - still open
  - **Tractor compatibility is out of flow.** The hp mismatch is only visible on the Equipment desk, not where the machine is chosen. - still open
  - **Factory options are blind.** Options can be passed to `buy_machine`, but the planter detail shows no option list with price, weight or compaction effect. - still open
  - **The stand card is not a diagnosis.** It shows emergence, crust loss and a replant flag (`field-stand-card.tsx:200-257`), but not target population, gap pattern, zone map or a cause note linking to calibration or depth. - _likely addressed - verify_ (wave: "calibration state")
  - **No 8-row shop compare.** Price, 0-day lead, 75 hp, 6.1 m and 5 ac/h never appear together as a purchase decision. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - **No settled post-pass summary.** The preview is the generic engine preview, and the journal is local, not inspectable evidence. - still open
  - **AI review is shallow.** The cockpit shows tool calls, not settings, seed use, acres or stand outcome per pass. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
