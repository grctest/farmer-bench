# Cut flowers (repeat-cut bouquet flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-16-cut-flowers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a flower enterprise budget, the florist settlement and the cooler gates exist in the engine and partly in the dashboard, but the four-cut bloom cycle, grade inspector, cooler card with freshness shelves and the mandatory cool step that define the prompt have no player surface.

## What the prompt asks for

- Plan four cuttings per season and manage regrowth after each cut.
- Cut at the flowering stage, not early (short stems) or late (faded, seeding blooms).
- Grade bunches honestly (a/b/c/cull) and explain what each grade earns.
- Move bunches into the cold chain fast and keep temperature and humidity in range.
- Teach why a warm cooler quietly destroys value overnight.
- Provide a four-cut field card with a bloom meter, a cooler card, a Florist Orders inbox, a cut review with cooler-space check, a grade inspector, a buyer panel and a season recap.
- Block a cut when the cooler is full with actionable options; attribute nightly cooler losses; never pay cash for culls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-cut counter and regrowth | partial | partial | no | `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`, `enablingTool` are published in the field observation (`src/farmbench/engine/observe-views.ts:2798-2815`) but not projected: `fieldTiles` keeps only crop/stage/acres (`src/_astro/src/game/view-model.ts:129-148`). |
| Cut windows and bloom-stage gate | partial | partial | no | Four windows Jun-Sep and `maturity_stage: flowering` in `cut_flowers.json:7-20`; the engine enforces them (`flower-contract.ts:100-120`) but no card shows the window or bloom stage. |
| Grade bunches a/b/c/cull | partial | partial | no | Harvest grade is state-derived (`flower-quality.ts:34-60`, thresholds 88/72/50); lots carry a grade, but no inspector explains it and `gradeRisk` is generic (`lot-quality.ts:400-450`). |
| Cooler capacity, temperature, freshness | partial | partial | no | `flower_cooler` structures with cooling and capacity gates and alerts (`observe-alerts.ts:2447-2490`); no cooler card, shelves or freshness bar in `src/_astro`. |
| Hold flowers after cut | partial | partial | no | `manage_storage action=hold_flowers` (`storage.ts:2383`), aliased to `hold_produce` (`enabling-tool-aliases.ts:4`); not in the action catalog, so Guided Farm never offers it. |
| Florist orders and settlement | partial | partial | no | `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts:600-640`), catalogued as "Settle florist demand" (`action-catalog.ts:887-892`); demand cap, settled and headroom in the enterprise view (`protocol.ts:1115-1145`), no order panel. |
| Enterprise budget | partial | partial | partial | Finance desk "Flower enterprise" panel shows revenue, cost, margin, settled/cap and per-crop margin + cuts (`finance-desk.tsx:727-771`); labour, cooler, packing and cull-loss lines are dropped by the protocol view even though the engine computes them (`flower-enterprise.ts:920-947`). |
| Nightly cooler report and loss attribution | no | no | no | Vase-life expiry notices and settlements are delivered by Night (`flower-enterprise.ts:950-1010`, 2-day warning) into the inbox/deadlines; no attributed cooler report card. |
| Bunch-unit sale with grade price | partial | partial | no | Bunch is the canonical sale unit (`flower-contract.ts:26-32`) and mass paths refuse flower lots (`flower-enterprise.ts:45-80`); the market preview is generic with no per-grade price ladder. |
| Cull handling pays nothing | partial | partial | no | Paid disposal exists (`flower-enterprise.ts:36-44`, 25¢/bunch); the UI neither explains it nor shows a cull action. |
| Season recap | no | no | no | `season-recap.ts` has money, score and decision counts only; no flower or cooler lines. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The bloom cycle is invisible: `flowerCutting` is published, the catalog windows are validated (`crops.ts:180-210`), and yet no field card shows "Cut 1 of 4", bloom %, or days to the next cut.
- No cooler card anywhere. The cooler is a structure record plus warning strings; `lot-quality.ts:798-825` already knows the 2-5 °C band and 90-95% humidity, but only renders generic lot guidance.
- The mandatory "Cool now" step is not in the Guided flow: `hold_flowers` is a specialist `manage_storage` action, and the cooler gate (`COOLING_REQUIRED`, `COOLER_FULL`) is an alert, not a guided consequence.
- Grades are letters without a ladder: the student never sees "A = premium, B = good, C = seconds, cull = compost" or the stem-length/defect reasons that produced the grade.
- The demand cap is two numbers (`settled · cap`) with no explanation of headroom or what happens to unsold supply (the fallback culls it).
- Warm-cooler loss is never attributed: vase-life decay and expiry notices exist, but the card that says "your cooler was 9 °C for three nights, that cost two grades" does not.
- `flowerEnterprise` in the protocol drops `labourCents`, `coolerCents`, `packingCents`, `cullLossCents` and `enablingTools`, so the Finance panel cannot explain its own margin (`observation.ts:715-745` vs `flower-enterprise.ts:920-947`).
- The action catalog has no Cut, Grade, Cool or Cull verbs; the only flower-aware entry is the florist settlement.

## Proposed UX

- **Flower field card** in the Crop desk and `SelectedEntity`: four cut dots, a bloom meter with a stage name and percentage, stem-length outlook, days to next cut, stand health, and the cut windows as a small calendar strip.
- **Cut review dialog**: bunch estimate, predicted grade mix, cooler-space check (blocking when full with "Free space or cull first"), weather risk (rain or heat on open blooms), crew and cutter hours. Confirm writes a bunch lot.
- **Mandatory cool step** right after the cut: a countdown with a "Cool now" primary button that opens `hold_flowers` with the lot prefilled; delaying shows the freshness penalty immediately and attributes it to the delay.
- **Cooler card** in the Storage desk: capacity bar in bunches, temperature and humidity gauge with the safe band, shelves grouped by lot with days held and a freshness bar; warm shelves carry a text warning and a "move to cooler" action.
- **Grade inspector** in the lot drawer: stem length, bloom condition, defects, and a/b/c/cull descriptions with what each earns.
- **Florist buyer panel**: standing orders, price per bunch by grade, contract terms, and demand headroom with a Settle action.
- **Nightly cooler report** card in the inbox: temperature per night, grade lost, which lots, and a salvage-sale link.
- **Season recap** flower section: bunches sold by grade, cooler losses, best cut.
- Primary flow: field card → Cut review → cut → Cool now → grade → sell/hold/cull → next cut; each step writes a journal line.

## Data and server needs

- Project `flowerCutting` and the catalog cut windows into `FieldView` (`protocol.ts`), and show them on the field card.
- Extend `FlowerEnterpriseView` with the engine's cost stack and `enablingTools`; add per-grade price fields.
- Add a `FlowerCoolerView`: cooler id, capacityBunches, heldBunches, temperatureC, humidityPct, and per-lot `vaseLifeDaysRemaining`/grade from the persisted `flowerQuality` snapshot (`flower-enterprise.ts:968-1000`).
- Surface `COOLING_REQUIRED`/`COOLER_FULL` with their data (held/capacity) through the alert projection rather than only as message text.
- Name preview details for a cut: bunch estimate, grade range, cooler space, weather risk (`PreviewResult.details`, `protocol.ts:1240-1248`).
- Keep the settlement writer as the only cash path; the UI must never send bunch counts or prices.

## Accessibility

- The bloom meter shows a text percentage and stage name; grade badges pair letters with words ("A - premium") and shape, not colour alone.
- Cooler temperature is announced on focus and in the nightly summary; units (°C, %, bunches) are tabular.
- Full keyboard path through cut, grade, cool and sell; focus returns to the field card after each dialog; `prefers-reduced-motion` stops bloom animation but keeps values.
- The cooler gauge has a text alternative ("3 °C, in band, 14 of 40 bunches").

## Player mental model and learnability

- **Prerequisites:** the student has harvested a specialty crop, can read a bloom stage, and knows a lot can carry a grade.
- **Likely misconception:** flowers keep on the field once cut. The mandatory "Cool now" step and its countdown must show freshness falling immediately after a cut.
- **First success:** complete one guided cut, grade the bunches a/b/c, move them into the cooler and sell a premium bunch.
- **Teaching order:** the four-flush cycle, cutting at bloom, grading, the cold chain, cooler capacity, florist orders, stand termination after cut 4.
- **Safe practice:** the first cut is guided end to end, and the cut review shows the predicted grade mix and cooler-space check before committing.

## Usability risks

- **Cutting with a full cooler** - prevention: the cut dialog checks cooler space and blocks with "Free space or cull first"; recovery: it offers sell, discard culls or hold.
- **Delaying the cool step** - prevention: the "Cool now" countdown is mandatory; recovery: the freshness penalty is shown immediately and attributed to the delay.
- **Cutting too early or too late** - prevention: the bloom meter names the stage and stem outlook; recovery: the grade inspector explains short stems or faded, seeding blooms.
- **Trusting a warm cooler** - prevention: warm shelves carry a clear warning and the nightly report attributes grade loss; recovery: it offers a salvage sale at the lower grade.

## Emotional experience and pacing

- **Before:** florist excitement - armfuls of colour ahead.
- **During:** a brisk, rhythmic cut-grade-cool rush against the decay clock.
- **After:** delight at a premium bunch sale, or a clear reason a lot went cull.
- **Peak and ending:** the first bouquet graded A is the peak; the season recap of best cut and cooler losses is the ending. Remove the panic of a silent cooler failure.

## Juice and feedback moments

- **Bunch lot graded** (Guided Farm level 2, Manual level 1): the grade badge settles with its letter, word and shape; reduced motion: text badge only; sound: none.
- **Bunches enter the cooler** (Guided Farm level 2): the freshness bar resets and the shelf fills; reduced motion: the bar value updates; sound: opt-in cooler hum.
- **Nightly cooler report** (level 1): warm shelves drain a freshness notch with the loss attributed; reduced motion: static values; sound: none.

## Open questions

- Is four flushes per season the right rhythm, or does it exhaust the player before cut 4?
- How much cooler management is fun before it becomes babysitting?
- Do grades a/b/c/cull teach market judgement, or only a price ladder?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can cut, grade, cool and sell bunches without reading JSON or a tool name.
- [ ] Cooler capacity is checked before a cut is confirmed.
- [ ] Every bunch lot shows grade, cooler history and price before sale.
- [ ] The four-cut counter and regrowth are visible after each cut.
- [ ] Cull handling is clear and never pays cash.
- [ ] Warm-cooler losses are attributed and recoverable.
- [ ] The flow works keyboard-only with reduced motion.

## Core dependencies (out of scope)

- The cut counter must be published in field status for the four-cut UI to be truthful.
- A hard cooling gate immediately after cutting is a core guarantee; without it the UI can warn but cannot enforce.
- A bunch unit with florist grades, a bunch-denominated cooler and nightly decay must exist server-side (`flower-contract.ts`, `flower-enterprise.ts`).
- Per-cut Celsius GDD and the flowering maturity gate must be exposed, or the bloom meter is decoration.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The bloom cycle is invisible: `flowerCutting` is published, the catalog windows are validated (`crops.ts:180-210`), and yet no field card shows "Cut 1 of 4", bloom %, or days to the next cut. - still open
  - No cooler card anywhere. The cooler is a structure record plus warning strings; `lot-quality.ts:798-825` already knows the 2-5 °C band and 90-95% humidity, but only renders generic lot guidance. - still open
  - The mandatory "Cool now" step is not in the Guided flow: `hold_flowers` is a specialist `manage_storage` action, and the cooler gate (`COOLING_REQUIRED`, `COOLER_FULL`) is an alert, not a guided consequence. - still open
  - Grades are letters without a ladder: the student never sees "A = premium, B = good, C = seconds, cull = compost" or the stem-length/defect reasons that produced the grade. - still open
  - The demand cap is two numbers (`settled · cap`) with no explanation of headroom or what happens to unsold supply (the fallback culls it). - still open
  - Warm-cooler loss is never attributed: vase-life decay and expiry notices exist, but the card that says "your cooler was 9 °C for three nights, that cost two grades" does not. - still open
  - `flowerEnterprise` in the protocol drops `labourCents`, `coolerCents`, `packingCents`, `cullLossCents` and `enablingTools`, so the Finance panel cannot explain its own margin (`observation.ts:715-745` vs `flower-enterprise.ts:920-947`). - still open
  - The action catalog has no Cut, Grade, Cool or Cull verbs; the only flower-aware entry is the florist settlement. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
