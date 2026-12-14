# Field cultivator (15 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-18-field-cultivator-15ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - cultivation is the same generic `till` order as every other tillage pass, so a player can run it, but the seedbed quality it produces, the weed flush it resets, and the planting credit it earns are all engine-side facts with no UI: the planting card never says "Ready", depth and passes are hidden in a JSON editor, and the no-till and wet-ground refusals arrive as codes.

## What the prompt asks for

- A "Prepare seedbed" card before planting and a Cultivation Planner with depth and timing.
- A seedbed meter (`rough / fair / good / excellent`) with a one-line explanation, so the field reads "Seedbed: good" instead of a vague counter.
- A weed-flush card: disturbance starts a flush, weeds emerge in about N days, and planting after that gets the benefit - with a `schedule planting` shortcut.
- Depth honesty: a shallow pass gives a smaller seedbed gain and a weaker flush.
- Timing warning when cultivating immediately before planting (`weeds will compete`).
- No-till and wet/frozen refusals with an alternative and a next window.
- Wear, service, breakdown, repair and lay-up on one asset page.
- Every pass traceable to field history and to the next planting.
- Guided Farm teaches the first pass; Manual is the `till` form plus the asset page; the AI cockpit links the pass to its planting consequence.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Prepare-seedbed card before planting | partial | partial | partial | Generic `till` action (`action-catalog.ts:54-63`); the season plan's next step is a static `Till the seedbed, then plant` (`season-plan.ts:97-101`) |
| Planner with depth and timing | no | partial | partial | No depth or pass inputs in the dialog; hidden in the expert JSON editor (`action-dialog.tsx:200-210`); engine accepts 0-20 cm and 1-3 passes (`registry-work-orders.ts:546-580`) |
| Seedbed meter with explanation | no | no | no | Engine stamps `seedbedPrepared` and `seedbedQuality` (`crop-operations.ts:1895-1904`; `crop-interventions.ts:61-64`); no frontend reads them |
| Weed-flush card and plant shortcut | partial | partial | partial | Weed window rows exist for mechanical weeding, not cultivation (`field-pass-planner.tsx:116-171,257-268`; `field-ops-plan.ts:104-175`); no flush interval or plant shortcut |
| Depth honesty in the preview | no | no | no | `tillPassQuality` scales with depth x passes (`crop-operations.ts:1573-1577`) but is never shown; preview is generic (`action-dialog.tsx:249-357`) |
| "Weeds will compete" timing warning | no | no | no | No flush-interval model in the UI; no warning |
| No-till refusal with alternative | partial | partial | partial | `TILLAGE_SYSTEM_CONFLICT` with system and reason (`registry-work-orders.ts:531-544`; `tillage-policy.ts:75-95`); banner shows the code only (`outcome-banner.tsx:20-30`) |
| Wet/frozen refusal with next window | partial | partial | partial | `Ground is not trafficable` warning (`season-plan.ts:82-83`); access chip (`crop-plan.ts:99-109`); frost and moisture warnings in the Equipment dossier (`machine-dossier.ts:1160-1235`); no next-window estimate in the dialog |
| Asset page with wear, service, repair, lay-up | partial | partial | partial | Machine dossier sections (`equipment-desk.tsx:758-1074`); `repair_machine` (`action-catalog.ts:520`); lay-up is a separate specialist form |
| Planting card reflects the prepared seedbed | no | no | no | The seedbed credit is engine-side (`crop-interventions.ts:108-127`, max 8%); no field tile or plant card shows it |
| Cultivation log traceable to planting | no | partial | partial | Field history has season rows only (`protocol.ts:1062-1080`); journal capped at 100 (`language.ts:78,141`) |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The seedbed is the feature, and it is invisible. The engine computes `tillPassQuality(depth, passes)` (`crop-operations.ts:1573-1577`), stamps `seedbedQuality` for the year (`crop-operations.ts:1899-1904`), and pays a bounded establishment bonus at planting (`crop-interventions.ts:108-127`); no component reads `seedbedQuality` or `seedbedPrepared`.
- Depth and passes are unreachable for a student: the dialog exposes only the field, and even the optional arguments are collapsed (`action-dialog.tsx:187-198`). A 5 cm single pass and a 20 cm triple pass are indistinguishable before commitment.
- There is no "ready to plant" state. The planting action is always offered and the seedbed credit silently applies or not; the field tile shows stage and crop, not readiness (`view-model.ts:129-148`).
- The weed story is adjacent but not the flush story. `FieldPassPlanner` teaches the *mechanical weed pass* window from `weedStage`/`weedPressure` (`field-ops-plan.ts:104-175`), while cultivation's flush effect (`tillWeedMultiplier`, `crop-operations.ts:1580-1583`) has no surface and no planting interval guidance.
- Refusals are codes, not teaching: the no-till conflict carries `tillageSystem` and `reason` (`registry-work-orders.ts:534-539`) but the banner does not render them as a named policy, and there is no wet-ground next window.
- Calibration is again silent: an overdue `cultivator_depth` routine multiplies seedbed quality by 0.8 (`crop-operations.ts:124,1853-1865`; interval 365 days, `calibration.ts:84-98`), and the dossier only prints days since (`equipment-desk.tsx:1010-1037`).
- The wear link is missing: a low-condition cultivator lowers residue retention and raises compaction retention (`crop-operations.ts:1872-1893`) but the dialog preview does not reflect it.
- No cultivation log; a second shallow pass has no cost/benefit readout, and the player cannot tell it apart from the first.

## Proposed UX

- **Prepare seedbed card** on a field that is bare or just harvested, with planting in the near future: `Seedbed: rough · Planting in 3 days · Weed flush due`, a small surface glyph, and `Prepare seedbed` / `Plant anyway`.
- **Cultivation Planner**, three steps with a persistent preview:
  1. **Field** - seedbed band, residue, weed pressure band, moisture, tillage policy, and days to the planned planting.
  2. **Settings** - depth slider with a recommended band and pass stepper, each captioned honestly (`A shallow 5 cm pass: small seedbed gain, weak flush`).
  3. **Review** - the seedbed meter before/after, the flush note, fuel/hours/cost, and `Cultivate`.
- **Seedbed meter**: a four-step scale (`rough / fair / good / excellent`) with a one-line explanation of what the band means for emergence, rendered as words plus a segmented bar rather than a raw 0-1 number. The forecast is labelled estimate.
- **Weed-flush card** after the pass: `Disturbance started a flush. Weeds emerge in about N days; planting after that gets the benefit.` with `Schedule planting` (adds the plant step to the plan tray at the suggested day) and `Plant now anyway` (warns `weeds will compete`).
- **Timing warning** in the planner when the planned planting is inside the flush interval: amber row `Planting in 1 day - the flush has not emerged yet`.
- **No-till refusal card** with the policy and two alternatives (`Plant directly`, `Change this field's tillage policy`), matching the chisel-plow treatment.
- **Wet-ground card** with the moisture reading and `Next dry window: 2 days (forecast)`.
- **Cultivator asset page**: condition ring, hours, service marker, depth-calibration chip with its seedbed consequence, attached tractor, repair quote and lay-up in one card.
- **Cultivation log** in field history: day, depth, passes, acres, diesel, seedbed before/after, flush window, and the planting that followed with its outcome.
- **AI cockpit pass view**: each cultivation step with depth, passes, fuel, seedbed result and the linked planting step, so a model's "cultivate then plant" sequence can be audited.

## Data and server needs

- Project `seedbedPrepared`, `seedbedQuality`, `seedbedYearIndex` and the current-year flag into the field view (`observability.ts:651-655` already computes them; `protocol.ts` field view does not carry them).
- Name the dry-run till lines: `acres`, `hours`, `dieselL`, `costCents`, `seedbedBefore`, `seedbedAfter`, `weedFlushDays`, `plantingCreditPct`, `calibrationOverdue`.
- Expose `depthCm` and `passes` as first-class inputs on the `till` action (`input-schema-fallbacks.json` already lists them for `start_work_order`).
- If the engine models a flush interval, publish it on the field; if it does not, the UI must not invent it (see core dependencies).
- Carry `TILLAGE_SYSTEM_CONFLICT` fields and the `workWindow` refusal (`registry-work-orders.ts:534-663`) into a named refusal card with next window.
- Surface the `cultivator_depth` calibration consequence (`CULTIVATOR_DEPTH_SEEDBED_FACTOR`, `crop-operations.ts:124`) from the machine calibration view (`protocol.ts:1056-1059`).
- Persist a cultivation log or extend field history beyond seasons (`protocol.ts:1062-1080`).

## Accessibility

- Sliders and steppers are native controls with arrow-key support and `aria-valuetext` (`10 cm, recommended seedbed depth`); the preview precedes the primary `Cultivate` button.
- The seedbed scale is words plus a meter, never color alone; the flush card is plain language with a link to the crop guide.
- Units are shown (`ac`, `cm`, `h`, `L`, `hp`, `m`), money uses separators, and the diesel figure is tabular.
- Reduced motion removes map and meter animation, keeping the final values; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student has a field about to be planted and understands that a rough surface is hard on seed.
- **Likely misconception:** cultivating right before planting is the same as cultivating a week earlier. If a flush interval exists, immediate planting gives up the stale-seedbed advantage - the planner must say so.
- **First success:** cultivate a rough field, watch the seedbed meter reach `good`, and see the planting card change to `Ready`.
- **Teaching order:** seedbed quality, depth and pass count, the flush interval, no-till respect, then wear and service.
- **Safe practice:** a rejected pass does not double-till or double-charge, and the planner previews seedbed and flush before committing.

## Usability risks

- **Planting immediately after cultivating** - prevention: the `weeds will compete` warning when planting is inside the flush; recovery: the flush card offers `Schedule planting` after N days.
- **Cultivating a no-till field** - prevention: the refusal card with the alternative; recovery: the alternative is a button in the card.
- **Cultivating wet or frozen ground** - prevention: refusal with a next-window estimate; recovery: wait for the window.
- **Assuming a shallow pass is enough** - prevention: the preview shows the smaller seedbed gain and weaker flush for shallow depth; recovery: the recommended band is marked on the slider.
- **Trusting the seedbed forecast as final** - prevention: the meter is labelled estimate and the post-pass value is shown separately; recovery: the planting outcome confirms it.

## Emotional experience and pacing

- **Before:** anticipation of planting with a nagging "is this field ready?".
- **During:** quiet, methodical work.
- **After:** the calm confidence of a prepared seedbed.
- **Peak and ending:** the seedbed meter reaching `good` is the peak; the planting card turning `Ready` is the ending. Remove the doubt of a vague readiness counter.

## Juice and feedback moments

- **Seedbed improves** (level 2): the meter steps up with a one-line explanation; reduced motion: text update; sound: none.
- **Weed-flush window starts** (level 1): a flush timer appears on the field card; reduced motion: static timer; sound: none.
- **No-till refusal** (level 1): the card states the policy and the alternative; reduced motion: same; sound: none.
- **Cultivation pass** (level 2): the field surface smooths in the map view; reduced motion: instant; sound: engine, opt-in.

## Open questions

- Do students use a flush interval, or should the game schedule planting as a paired step by default?
- Is `rough / fair / good / excellent` the right granularity for seedbed quality?
- How often should a second shallow pass be worth its fuel?

## Acceptance criteria

- [ ] A student can cultivate a field and see the seedbed and flush change without reading JSON or a tool name.
- [ ] A no-till field is refused with a reason and an alternative.
- [ ] Wet or frozen ground is refused with a next window.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] The next planting card reflects the prepared seedbed.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The cultivation log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-till.

## Core dependencies (out of scope)

- The exact seedbed-quality, weed-flush, residue and yield math, fuel burn and crop response are engine-owned.
- Tractor horsepower requirement and working width come from the catalog (150 hp, 4.6 m).
- A weed-flush interval must exist in the engine before the UI can teach it; do not show a flush timer the simulation does not model.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The seedbed is the feature, and it is invisible. The engine computes `tillPassQuality(depth, passes)` (`crop-operations.ts:1573-1577`), stamps `seedbedQuality` for the year (`crop-operations.ts:1899-1904`), and pays a bounded establishment bonus at planting (`crop-interventions.ts:108-127`); no component reads `seedbedQuality` or `seedbedPrepared`. - still open
  - Depth and passes are unreachable for a student: the dialog exposes only the field, and even the optional arguments are collapsed (`action-dialog.tsx:187-198`). A 5 cm single pass and a 20 cm triple pass are indistinguishable before commitment. - still open
  - There is no "ready to plant" state. The planting action is always offered and the seedbed credit silently applies or not; the field tile shows stage and crop, not readiness (`view-model.ts:129-148`). - still open
  - The weed story is adjacent but not the flush story. `FieldPassPlanner` teaches the *mechanical weed pass* window from `weedStage`/`weedPressure` (`field-ops-plan.ts:104-175`), while cultivation's flush effect (`tillWeedMultiplier`, `crop-operations.ts:1580-1583`) has no surface and no planting interval guidance. - still open
  - Refusals are codes, not teaching: the no-till conflict carries `tillageSystem` and `reason` (`registry-work-orders.ts:534-539`) but the banner does not render them as a named policy, and there is no wet-ground next window. - still open
  - Calibration is again silent: an overdue `cultivator_depth` routine multiplies seedbed quality by 0.8 (`crop-operations.ts:124,1853-1865`; interval 365 days, `calibration.ts:84-98`), and the dossier only prints days since (`equipment-desk.tsx:1010-1037`). - _likely addressed - verify_ (wave: "calibration state")
  - The wear link is missing: a low-condition cultivator lowers residue retention and raises compaction retention (`crop-operations.ts:1872-1893`) but the dialog preview does not reflect it. - still open
  - No cultivation log; a second shallow pass has no cost/benefit readout, and the player cannot tell it apart from the first. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
