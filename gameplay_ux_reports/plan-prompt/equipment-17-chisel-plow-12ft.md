# Chisel plow (12 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-17-chisel-plow-12ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a `till` order can be booked on a field and the engine refuses no-till, wet and frozen ground with real codes, and compaction and tillage policy are visible as stress chips, but the player gets no before/after soil view, no depth or pass controls outside a JSON editor, no residue readout on the crop desk, and no refusal card that explains the rotation reason or the next window.

## What the prompt asks for

- A "Reset this field" card after harvest or a failed stand, and a Tillage Planner with depth and pass-count controls.
- Visible residue incorporation, compaction relief and failed-stand clearing, with a before/after soil strip.
- Depth honesty: a deep pass costs more and does more; a shallow pass must not claim full relief.
- No-till respect: a refusal that explains "Chisel plowing would break the rotation" and offers the alternative.
- Moisture and trafficability gates: wet or frozen ground refused rather than smeared, with a next-window estimate.
- One flow for fuel, hours, wear, service, repair and winter lay-up.
- Every pass traceable in field history and in a tillage log.
- Guided Farm teaches the first recommended-depth pass; Manual is the `till` work-order form plus the asset page; the AI cockpit shows each pass with depth, fuel and before/after soil state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reset card after harvest or failed stand | partial | partial | partial | Replant is offered from the stand card (`field-stand-card.tsx:200-257`); no tillage framing and no post-harvest prompt |
| Tillage planner with depth and passes | no | partial | partial | `till` fixes `operation: till` and exposes no depth or pass inputs (`action-catalog.ts:54-63`); they are hidden under "Expert: extra arguments" (`action-dialog.tsx:200-210`); the engine validates 0-20 cm and 1-3 passes when supplied (`registry-work-orders.ts:546-580`) |
| Residue / compaction before-after | no | partial | no | Compaction chip at 0.5 threshold (`crop-plan.ts:149-159`); residue only as a generic fact via `residueKgHa` (`observe-views.ts:2834-2836`, `field-desk.tsx` FieldList); no residue chip in `fieldStress` (`crop-plan.ts:71-173`) |
| Deep compaction / rooting depth | no | no | no | Published by the engine (`observe-views.ts:2818-2828`) but never read in the frontend |
| Depth honesty in the preview | no | no | no | Preview panel is generic (`action-dialog.tsx:249-357`); seedbed quality is engine-side (`crop-operations.ts:1860-1906`) and not shown |
| No-till refusal with reason and alternative | partial | partial | partial | Engine refuses with `TILLAGE_SYSTEM_CONFLICT` and the system/reason (`registry-work-orders.ts:531-544`, `tillage-policy.ts:75-95`); UI shows the outcome code only (`outcome-banner.tsx:20-30`), no alternative action |
| Wet/frozen refusal with next window | partial | partial | partial | `Ground is not trafficable` warning for plant/till (`season-plan.ts:82-83`); field access chip (`crop-plan.ts:99-109`); moisture and frost warnings in the Equipment dossier (`machine-dossier.ts:1160-1235`); no next-window estimate |
| Fuel, hours, wear, cash preview | partial | partial | partial | Generic preview ticket (`action-dialog.tsx:249-357`); machine condition and repair rows in the dossier (`equipment-desk.tsx:758-1074`) |
| Failed stand cleared permits replant | partial | partial | partial | Replant button opens `plant` (`field-stand-card.tsx:241-256`); the till-to-clear link is implicit |
| Service, repair, lay-up in one asset page | partial | partial | partial | `repair_machine` (`action-catalog.ts:520`), machine dossier repair/resume (`equipment-desk.tsx:1041-1074`); lay-up is a separate specialist form |
| Tillage log and field history | no | partial | partial | Field history holds seasons only (`protocol.ts:1062-1080`); journal capped at 100 entries (`language.ts:78,141`) |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The verb is generic. `till` is one of four `start_work_order` definitions (`action-catalog.ts:54-93`) and its dialog shows only a field select; the depth and passes the engine actually consumes (`registry-work-orders.ts:546-580`) are buried in a raw JSON editor (`action-dialog.tsx:200-210`), so a student cannot express "deep pass" at all.
- The no-till promise is enforced but not taught. The engine returns the system and conflict reason (`registry-work-orders.ts:534-539`), yet the banner (`outcome-banner.tsx`) does not name the field's policy, and the crop desk's Tillage chip (`crop-plan.ts:161-164`) is a muted fact with no link to the refusal.
- Wet ground is warned in the wrong place: `season-plan.ts:82-83` covers the plan preview, and `machine-dossier.ts:1160-1235` needs a machine-field link in the Equipment desk. The till dialog itself shows nothing, and no surface estimates the next dry window.
- Residue - the whole point of a chisel pass - is not a first-class number on the crop desk; the player must find `residueKgHa` in a generic fact list. There is no seedbed-quality readout at all even though the engine stamps `seedbedPrepared`/`seedbedQuality` (`crop-interventions.ts:61-64`).
- Depth is not honest in the UI. Because passes and depth are invisible, a 5 cm single pass and a 20 cm triple pass look identical before commitment, while the engine's seedbed factor differs substantially (`crop-operations.ts:1568-1571,1860-1906`) and an overdue depth calibration multiplies it by 0.8 (`crop-operations.ts:124,1853-1865`).
- There is no failed-stand story: the stand card offers `Replant this field` (`field-stand-card.tsx:241-256`) but never says a tillage pass clears the stand and makes replant legal, so the player may replant into the same problem.
- No before/after strip, no pass animation, and no field-history entry per pass; the journal line is the only trace.
- The machine page is a dossier, not a flow: condition, power check, calibration, repair and resume are separate sections (`equipment-desk.tsx:758-1074`) with no "this plow is due" summary or winter lay-up action beside them.

## Proposed UX

- **Reset this field card** on the field tile after harvest or when a stand fails: `Heavy residue 82% · Compaction moderate · Replant blocked`, with `Plan a tillage pass` and `Plant directly instead` (the no-till alternative).
- **Tillage Planner** as a three-step wizard with a persistent preview:
  1. **Field** - rows show residue %, compaction (shallow and deep), moisture/trafficability, tillage policy badge and last pass.
  2. **Settings** - a depth slider snapped to a recommended band with depth marks (`5 cm shallow`, `10 cm seedbed`, `20 cm deep`), a pass stepper (1-3), and a plain caption per setting (`A 10 cm pass is a fair seedbed; it will not reach the hardpan at 28-36 cm`).
  3. **Review** - the before/after strip, fuel and hours, cost, and the primary `Till` button.
- **Before/after soil strip**: two small profile bars - residue on top, compaction layers below - showing old state on the left and the forecast on the right, with a text summary (`Residue 82% -> 41% · Compaction 0.6 -> 0.4 · Seedbed fair`). The forecast is labelled estimate.
- **No-till refusal card** in place of the planner when the policy forbids tillage: `This field is managed no-till. Chisel plowing would break the rotation.` with the policy name and two actions: `Plant directly` and `Change this field's tillage policy` (opens `set_tillage_system`).
- **Wet-ground card**: `Soil is too wet - plowing now smears and compacts`, the moisture reading against field capacity, and `Next dry window: 2 days (forecast)`. A `Work anyway` option, if offered, must carry the smearing consequence in the preview.
- **Honest depth line** in the preview: `Depth 10 cm reaches 0-10 cm; the hardpan sits at 28-36 cm - no relief there`, or `Depth 20 cm reaches the hardpan - full relief estimate`.
- **Failed-stand line**: `This pass will clear the failed stand and make replant legal` with a checkmark after the pass, and the replant button enabled on the field.
- **Plow asset page**: one summary header (`Chisel plow · 150 hp · condition 62% · 1,240 h · service in 60 h`) with condition ring, attached tractor, power check, calibration chip for depth, repair quote and `Winter lay-up` in the same card.
- **Tillage log** in the field history: day, depth, passes, acres, diesel, residue before/after, compaction before/after, seedbed, and the operator.
- **AI cockpit pass view**: each till order as a step row with depth, passes, fuel, and the before/after soil state, and the refusal code with the policy reason on rejected rows.

## Data and server needs

- Project field `residueKgHa`, `compaction`, `deepCompaction`, `rootingDepthCm`, `tillageSystem`, `seedbedPrepared`, `seedbedQuality` and `trafficabilityReason` into a typed field view; most are already published (`observe-views.ts:2720-2840`) but the client only reads a subset (`crop-plan.ts:71-173`).
- Name the dry-run till lines: `acres`, `hours`, `dieselL`, `costCents`, `residueAfterKgHa`, `compactionAfter`, `seedbedQuality`, `failedStandCleared`, and `calibrationOverdue`.
- Carry the policy refusal fields (`tillageSystem`, `reason`) and the wet/frozen refusal (`fieldId`, `day`, `restartDelayHours`, `enablingTool`) into the banner with a next-window line; `workWindowGateForOrder` already returns them (`registry-work-orders.ts:651-663`).
- Expose `depthCm` and `passes` as first-class dialog inputs on the `till` action rather than raw JSON; the tool schema already lists `depthCm`, `passes`, `passCount` (`input-schema-fallbacks.json` tools.start_work_order).
- Surface per-kind calibration state with its consequence (`CULTIVATOR_DEPTH_SEEDBED_FACTOR`, `crop-operations.ts:124`) from `MachineCalibrationView` (`protocol.ts:1056-1059`).
- Persist a tillage log, or extend field history beyond season rows (`protocol.ts:1062-1080`).

## Accessibility

- The depth slider and pass stepper are native range/number controls with arrow-key support, an `aria-valuetext` (`10 cm, seedbed depth`), and the preview always precedes `Till`.
- The before/after strip has a text summary alternative and uses labels plus hatch patterns, not color alone.
- Refusals pair an icon with the reason text; no-till and wet-ground cards are not distinguished by color.
- Units are shown (`ac`, `cm`, `h`, `L`, `hp`, `m`), money uses separators, and the fuel figure is tabular so it does not jump.
- Reduced motion shows the final strip instead of animating it; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student has harvested or lost a stand and knows a field can carry residue and compaction.
- **Likely misconception:** plowing is always good and deeper is always better. No-till fields refuse the pass, wet ground smears, and a shallow pass gives small relief - the planner must say each of these before commitment.
- **First success:** run the guided recommended-depth pass on a residue-heavy field and watch the residue and compaction meters move with the strip.
- **Teaching order:** when to reset a field, depth and pass count, no-till respect, moisture gates, then service and lay-up.
- **Safe practice:** a rejected pass does not double-till or double-charge, and the before/after strip shows the forecast before anything is committed.

## Usability risks

- **Plowing a no-till field** - prevention: the refusal card explains the rotation break with the alternative; recovery: plant directly or change the policy elsewhere.
- **Plowing wet or frozen ground** - prevention: the refusal names smearing and compaction plus the next window; recovery: wait for the window shown.
- **Expecting deep relief from a shallow pass** - prevention: the preview shows the hardpan depth against the chosen depth; recovery: the recommended band snaps to the layer.
- **Reading fuel and cost as baseless estimates** - prevention: litres, hours and dollars are shown together and labelled estimate; recovery: the tillage log records the actual post.
- **Trusting the condition ring as a health check** - prevention: the page separates condition from service due and calibration; recovery: the repair quote and service marker are one action away.

## Emotional experience and pacing

- **Before:** resolve - the field is messy and you are the one who resets it.
- **During:** weighty, deliberate work with the depth decision front and center and the fuel line visible.
- **After:** satisfaction as the field reads clean and replant becomes legal.
- **Peak and ending:** the before/after strip flipping is the peak; the residue/compaction update and the cleared failed-stand chip are the ending. Remove the guilt of plowing when it was the wrong move by making the refusal feel like advice, not punishment.

## Juice and feedback moments

- **Pass runs** (level 2): the soil strip animates from old to forecast state and residue chunks disappear; reduced motion: final strip; sound: engine load, opt-in.
- **Failed stand cleared** (level 2): the `Replant blocked` chip disappears and the replant button enables; reduced motion: instant; sound: none.
- **No-till refusal** (level 1): the card shows the policy reason and the alternative; reduced motion: same; sound: none.
- **Wet-ground warning** (level 1): the moisture badge turns amber with the wait text; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between a shallow tillage pass and a deep compaction fix?
- Is 150 hp a fair gate for a 12 ft chisel plow in the game's tractor lineup?
- Should the game ever reward NOT plowing a field, and how would it show that?

## Acceptance criteria

- [ ] A student can plow a field and see the soil change without reading JSON or a tool name.
- [ ] A no-till field is refused with a reason and an alternative.
- [ ] Wet or frozen ground is refused with a next window.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] Clearing a failed stand permits replanting.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The tillage log is inspectable and persists across the season.
- [ ] Retrying a rejected pass does not double-charge or double-till.

## Core dependencies (out of scope)

- The exact residue-incorporation, compaction-relief and seedbed math, fuel burn and crop-yield response are engine-owned.
- Tractor horsepower requirement and working width come from the catalog (`equipment.json` chisel row: 150 hp, 3.7 m).
- Repair quotes, downtime and auction economics are engine numbers.
- Whether a field can be switched out of no-till and what that costs is an engine policy question.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The verb is generic. `till` is one of four `start_work_order` definitions (`action-catalog.ts:54-93`) and its dialog shows only a field select; the depth and passes the engine actually consumes (`registry-work-orders.ts:546-580`) are buried in a raw JSON editor (`action-dialog.tsx:200-210`), so a student cannot express "deep pass" at all. - still open
  - The no-till promise is enforced but not taught. The engine returns the system and conflict reason (`registry-work-orders.ts:534-539`), yet the banner (`outcome-banner.tsx`) does not name the field's policy, and the crop desk's Tillage chip (`crop-plan.ts:161-164`) is a muted fact with no link to the refusal. - still open
  - Wet ground is warned in the wrong place: `season-plan.ts:82-83` covers the plan preview, and `machine-dossier.ts:1160-1235` needs a machine-field link in the Equipment desk. The till dialog itself shows nothing, and no surface estimates the next dry window. - still open
  - Residue - the whole point of a chisel pass - is not a first-class number on the crop desk; the player must find `residueKgHa` in a generic fact list. There is no seedbed-quality readout at all even though the engine stamps `seedbedPrepared`/`seedbedQuality` (`crop-interventions.ts:61-64`). - still open
  - Depth is not honest in the UI. Because passes and depth are invisible, a 5 cm single pass and a 20 cm triple pass look identical before commitment, while the engine's seedbed factor differs substantially (`crop-operations.ts:1568-1571,1860-1906`) and an overdue depth calibration multiplies it by 0.8 (`crop-operations.ts:124,1853-1865`). - _likely addressed - verify_ (wave: "calibration state")
  - There is no failed-stand story: the stand card offers `Replant this field` (`field-stand-card.tsx:241-256`) but never says a tillage pass clears the stand and makes replant legal, so the player may replant into the same problem. - still open
  - No before/after strip, no pass animation, and no field-history entry per pass; the journal line is the only trace. - still open
  - The machine page is a dossier, not a flow: condition, power check, calibration, repair and resume are separate sections (`equipment-desk.tsx:758-1074`) with no "this plow is due" summary or winter lay-up action beside them. - _likely addressed - verify_ (wave: "calibration state")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
