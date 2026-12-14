# Flower cutter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-42-flower-cutter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine now models flower cutting as a crewed work-order operation with a two-crop scope, a cooler gate and a grade ladder, and the cutter can be bought, mounted and serviced, but the dashboard offers no bloom-stage or cut-window readout, no pre-cut dialog, no cooler card and no wage receipt, and the generic harvest readiness logic actively misreads a flowering stand as not ready.

## What the prompt asks for

- A real machine and crew: acquire (7-day lead), mount on a tractor, bind a qualified cutting crew, cut at a stem rate, pay wages.
- Exact scope: `cut_flowers` and `sunflower_flowers` only; never fall back to a combine, corn header or generic mower.
- Bloom stage, rain, cooler capacity and grade as the core decisions.
- Per-cut labour hours and the wage bill visible.
- Wear, service, repair, lay-up, resale and NAV.
- Guided Farm: Shop card "Flower cutting implement", field quick action "Cut flowers", Plan-queue chore, Inbox bunch report, journal, cooler card, crew panel, suggestion "Cut before the rain".
- Manual: machinery tools (buy, lease, configure), cutting work-order form with crew binding, cooler handoff.
- AI cockpit: trace of the cutter, crew, per-cut hours, bloom decision, cooler destination and sale.
- Shop card with two crop chips, 7-day delivery, price figures and a "Crew-operated" badge.
- Pre-cut dialog: bloom stage, acres, expected stems/ac, crew size and skill, per-cut hours, wage estimate, weather, cooler space, cost preview.
- Pass card, cooler card, bunch/lot card, crew panel, journal.
- Refusals: combine/header/mower substitution, missing or unqualified crew, blocked queue, full cooler, rain on bloom.
- Tutorial chain acquire → crew → cut one block → cooler → sell; later premium grade, cut before rain, avoid overflow, second season.
- Accessibility: keyboard crew picker and confirm, units, grade text+chip, weather as a sentence, reduced motion, screen-reader labels on worker and cooler lists.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cutter as a real machine with 7-day lead | partial | partial | no | Catalog row `flower_cutter`, tractor mount, 55 hp, 2.4 m, 2.5 ac/h, 7-day lead, two-crop scope (`equipment.json:749-780`); delivery window in the dossier (`equipment-desk.tsx:901-931`) |
| Buy / lease / mount / service / sell | partial | partial | no | Generic `buy_machine`, `lease_machine`, `configure_machine`, `repair_machine`, `sell_machine`; the shop has one equipment button (`shop-dialog.tsx:124-133`) and the human catalog has no configure or lease verb |
| Two-crop scope enforced and explained | no | partial | no | `crop_scope` on the catalog row; `isFlowerCropId` (`flower-contract.ts:65-69`); flower gate in the scheduler (`machine-capability.ts:869-910`); no UI chip or explanation |
| No combine/header/mower substitution | no | partial | no | Refused with `IMPLEMENT_INCOMPATIBLE` and reason "grain combine header cannot harvest ornamental flowers" (`machine-capability.ts:878-891`); the refusal arrives post-submit |
| Bloom stage and cut window | no | no | no | Readiness requires stage `flowering`, cuts left and a calendar window (`flower-contract.ts:109-143`); the dashboard's generic readiness calls `flowering` not mature (`crop-plan.ts:321-325`) |
| Crew qualification, hours and wages | partial | partial | no | Specialty `flower_cutter` (`labor.ts:13-18`), hand-cut labour 4 crew / 12 h/ac / $480/ac (`capacity.ts:185-202`), booked hours from stem rate (`labor.ts:20-38`); no crew panel line or wage preview |
| Per-cut labour hours and wage bill visible | no | no | no | Labour is charged at completion and posted to the ledger (`crop-completion.ts:1588-1645`); only `costCents` in the harvest summary and the flower budget panel (`finance-desk.tsx:727-771`) show it after the fact |
| Cooler capacity gates the harvest | partial | partial | no | Cooling gate queues the order with `COOLING_REQUIRED_CODE` (`crop-completion.ts:1450-1480`); capacity gate in `infrastructure-assets.ts:506-530`; the storage desk shows structure capacity/free generically (`storage-desk.tsx:320-350`) |
| Bunch grade, cold chain and value | partial | partial | no | Grade ladder and discounts (`flower-contract.ts:29-39`), decay in storage (`crop-quality.ts:1240-1300`), lot rows with grade/temp/holding days (`protocol.ts:838-858`), storage guidance (`lot-quality.ts:798-825`) |
| Rain on bloom warning | no | no | no | Weather is in `context.weather`, but no surface pairs bloom stage with the forecast for flowers |
| Pre-cut dialog / pass card / bunch card | no | no | no | No flower-specific wizard; the flow is the generic action dialog and the generic pass/inbox |
| AI trace of cutter, crew, bloom, cooler and sale | no | no | no | Trace groups tool calls by round and domain (`decision-trace.ts:166-241`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The generic readiness card lies for flowers: `harvestReadiness` marks a field ready only on `mature|ready|harvest` stage or full GDD (`crop-plan.ts:319-335`), while the flower contract requires stage `flowering` plus cuts remaining and a cut window (`flower-contract.ts:130-143`). A student is told "not mature yet" at the exact moment the bouquet is ready.
- The cut window and the remaining cuts per year are persisted on the stand (`flower-contract.ts:145-172`) but never projected into the dashboard.
- No pre-cut dialog exists: the generic work-order form has no bloom stage, expected stems, crew size or skill, per-cut hours, wage estimate, cooler space or cost preview.
- Crew binding is buried: the specialty exists (`labor.ts:13-18`, `workforce.ts:44`) but there is no flower line in the crew panel and no "This worker is not qualified for flower cutting" message before submit.
- The cooler is only a generic structure row (`storage-structure` with capacity in bunches, `protocol.ts:819-836`); there is no cooler card with temperature, bunches inside, days held and a "move to sale" action.
- The prompt's "40 bunches max" does not match the engine's cooler: `FLOWER_COOLER_BUILD_SPEC.capacityBunches` is 2,400 (`infrastructure-assets.ts:373-385`). The UI must show the live capacity, never the prompt's illustrative number.
- Wage cost is invisible before the cut and only readable after it in the ledger and the flower enterprise panel (`finance-desk.tsx:727-771`).
- Rain and bloom grade are never paired; the grade is only visible after storage decay (`crop-quality.ts:1240-1300`).
- The two-crop scope is an engine fact (`machine-capability.ts:869-910`) but the shop card does not say "Cut flowers, Sunflower flowers only", so the refusal is the first explanation.
- The cutter has no NAV line of its own in Holdings (`holdings-card.tsx:64-80`).

## Proposed UX

- **Shop card**: "Flower cutting implement · Crew-operated", crop chips `Cut flowers` and `Sunflower flowers`, `2.4 m · 2.5 ac/h · needs 55 hp`, `New $8,500 / Used $4,500 / Lease $190/mo`, `Arrives in 7 days`.
- **Pre-cut dialog** opened from the field quick action or the Plan queue: bloom stage chip (`flowering · cut 2 of 3`), acres, expected stems/ac from the catalog, crew picker with qualification and fatigue, per-cut hours, wage estimate (`$1,920 · 4 workers × 12 h × $40/h`), weather sentence, cooler space (`1,860 / 2,400 bunches free`), and a cost preview. Confirm reads "Book the cut · $1,920 wages".
- **Pass card**: acres cut, stems harvested, bunches, crew hours, wage line, cooler fill (`+120 bunches → 1,980 / 2,400`), grade chip, and a "Move to sale" action.
- **Cooler card** in the Storage desk: capacity, bunches inside, temperature and humidity, days held, oldest-lot age and a `Sell` action. It is a structure card, not a new screen.
- **Bunch/lot card**: flower type, stems per bunch, grade (`florist_a` → `cull`), cold-chain entry time, vase life and value, with an estimate label until settlement.
- **Crew panel line**: `Flower cutting · 2 qualified · 1 fatigued · 0 unassigned`, linking to the crew picker.
- **Refusals**: "Only the flower cutting implement can cut flowers. A combine or mower would damage the bloom." with `Switch to the cutter`; "A qualified cutting crew is required. Nobody is assigned." with the picker open; "The cooler is full - sell or expand."; "Rain will lower the grade of open blooms - cut now or wait."
- **Primary flow:** notice a flowering block and the forecast → open Cut flowers → read bloom stage, crew, hours, wages and cooler space → confirm → pass card → move bunches to the cooler → sell within capacity.
- **Mode labels:** Guided Farm `Guided Farm · Human`; an owner doing the cut reads `Human`; the cockpit replay reads `AI`.

## Data and server needs

- Project the flower stand state (stage, cuts this year, expected cuts, cut windows, bloom index) into `FieldView` or a `FlowerCutView`; today it lives only in engine state (`flower-contract.ts:145-172`).
- Expose the hand-harvest requirement (crew size, hours/acre, cents/acre) and the booked-hours estimate in the work-order preview; they are engine constants today (`capacity.ts:174-202`, `labor.ts:20-38`).
- Project the cooler as a typed structure with bunch capacity, used, temperature, humidity and held days; `StorageStructureView` has capacity but no flower temperature (`protocol.ts:819-836`).
- Add a `flower` slice to the preview payload for a cut order: stems, bunches, hours, wages, grade forecast, rain risk, cooler remaining. `start_work_order` is dry-runnable (`registry.ts:218-230`) and returns the order (`registry-work-orders.ts:1136-1185`).
- Surface the two-crop scope and the cutter requirement in the tool metadata so the UI can grey out a combine before submit (`machine-capability.ts:869-910`).
- Keep the grade ladder, stems per bunch and grade discounts in one client/server contract (`flower-contract.ts:29-61`) rather than duplicating strings.
- Keep `FlowerEnterpriseView` as the settled budget source (`protocol.ts:1113-1132`), and label the pre-cut numbers as estimates.

## Accessibility

- Keyboard: crew picker as a checkbox list with select-all, bloom-stage readout, cooler meter and confirm; Escape closes without losing the form.
- Units everywhere: stems, bunches, ac, h, $/h, $, %, °C.
- Grade uses text plus chip (`florist_b · good`), never colour alone.
- Weather risk is a sentence, not an icon-only storm cloud.
- Reduced motion: stem counters settle instantly; no petal particles required for meaning.
- Worker and cooler lists have labelled listboxes and announcements when a worker is excluded.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are a crop with a harvest window and that a machine plus crew does the cutting.
- **Likely misconception:** any harvesting machine can cut flowers, and flowers are harvested when "mature" like grain. Only the flower cutter works on the two flower crops, and flowers are cut at bloom, before full maturity.
- **First success:** acquire the cutter, bind a qualified crew, cut one small block and move the bunches into the cooler.
- **Teaching order:** the two-crop scope → acquisition and the 7-day lead → crew qualification → bloom stage and cut window → cooler capacity → grade and sale.
- **Safe practice:** a small flower block with a nearby cooler and a slack cut window lets the first cut finish even if the crew is slow.

## Usability risks

- **Selecting a combine or mower for the cut** - prevention: the form offers only the cutter for flower crops and greys the rest with a reason; recovery: the refusal is non-destructive and offers the cutter.
- **Cutting with no qualified crew** - prevention: the crew picker shows qualification and warns before confirm; recovery: "Assign a qualified crew" opens the picker.
- **Overfilling the cooler** - prevention: the pre-cut dialog shows space and capacity; recovery: sell or expand, and the pass card shows the overflow.
- **Trust risk: cutting open blooms before rain** - prevention: the dialog pairs bloom stage with the forecast and a grade warning; recovery: the lot card shows the grade actually earned, labelled against the estimate.

## Emotional experience and pacing

- **Before:** dawn-work anticipation and a little time pressure.
- **During:** busy, careful cutting with the crew's hours ticking and the cooler filling.
- **After:** pride in a graded bunch, or a fair lesson when rain wins.
- **Peak and ending:** the cooler filling with bunches is the peak; the bunch grade and sale value is the ending. Remove the feeling that the cut is a generic form.

## Juice and feedback moments

- **Cut starts** (level 2): the tractor and cutter line the block and stems begin to count; reduced motion: instant counters; sound: snips, opt-in.
- **Pass complete** (level 3, milestone): bunches stack into the cooler and the grade chip settles; reduced motion: final counts; sound: bucket set-down, opt-in.
- **Rain warning** (level 1, decision surface): a rain chip beside the bloom stage with "Cut now or wait"; reduced motion: same; sound: none.
- **Crew fatigue** (level 1, decision surface): the crew row shows fatigue next to hours; reduced motion: same; sound: none.

## Open questions

- Is the two-crop scope understood as a rule, or argued with as a limitation?
- Does the 7-day lead create a satisfying plan or just a wait?
- Which lands harder for a student: the wage cost or the cooler space?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can acquire, crew, cut, cool and sell without JSON.
- [ ] The exact two-crop scope is enforced and explained before submit.
- [ ] No combine, header or generic mower can complete a flower cut.
- [ ] Per-cut hours and wages are shown before and after.
- [ ] A missing or unqualified crew blocks the cut.
- [ ] Bloom stage, cut window and rain affect grade and are visible.
- [ ] Cooler capacity gates the harvest and is shown live.
- [ ] Wear, service, repair, lay-up and resale settle once.
- [ ] The AI cockpit can replay the crew and grade decisions.

## Core dependencies (out of scope)

- The prompt's "cutting is not yet a schedulable work-order operation" is now stale: `cut_flowers` is a work-order operation with a `flower_cutter` specialty (`scheduler/work-orders.ts:93`, `scheduler/index.ts:267`); remaining gaps are UI.
- Stem rate, bloom grade and cold-chain math live in the engine (`labor.ts:20-38`, `flower-contract.ts:29-61`).
- The flower cooler is a capital asset with its own basis; capacity is engine-side (`infrastructure-assets.ts:373-385`).
- Resale fee math is engine-side; the UI shows the published fee lines.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.
- **Still open** (this report's own Gaps):
  - The generic readiness card lies for flowers: `harvestReadiness` marks a field ready only on `mature|ready|harvest` stage or full GDD (`crop-plan.ts:319-335`), while the flower contract requires stage `flowering` plus cuts remaining and a cut window (`flower-contract.ts:130-143`). A student is told "not mature yet" at the exact moment the bouquet is ready. - still open
  - The cut window and the remaining cuts per year are persisted on the stand (`flower-contract.ts:145-172`) but never projected into the dashboard. - still open
  - No pre-cut dialog exists: the generic work-order form has no bloom stage, expected stems, crew size or skill, per-cut hours, wage estimate, cooler space or cost preview. - still open
  - Crew binding is buried: the specialty exists (`labor.ts:13-18`, `workforce.ts:44`) but there is no flower line in the crew panel and no "This worker is not qualified for flower cutting" message before submit. - still open
  - The cooler is only a generic structure row (`storage-structure` with capacity in bunches, `protocol.ts:819-836`); there is no cooler card with temperature, bunches inside, days held and a "move to sale" action. - still open
  - The prompt's "40 bunches max" does not match the engine's cooler: `FLOWER_COOLER_BUILD_SPEC.capacityBunches` is 2,400 (`infrastructure-assets.ts:373-385`). The UI must show the live capacity, never the prompt's illustrative number. - still open
  - Wage cost is invisible before the cut and only readable after it in the ledger and the flower enterprise panel (`finance-desk.tsx:727-771`). - still open
  - Rain and bloom grade are never paired; the grade is only visible after storage decay (`crop-quality.ts:1240-1300`). - still open
  - The two-crop scope is an engine fact (`machine-capability.ts:869-910`) but the shop card does not say "Cut flowers, Sunflower flowers only", so the refusal is the first explanation. - still open
  - The cutter has no NAV line of its own in Holdings (`holdings-card.tsx:64-80`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
