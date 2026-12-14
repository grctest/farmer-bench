# Subsoiler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-19-subsoiler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the deep-till settings (`deepDepthCm`, `shankSpacingCm`) and a real relief model exist in the engine, and deep compaction is published as a field value with a carryover alert, but the dashboard never shows the compaction profile, the layer depth, the fuel comparison or a "too shallow / too wet" verdict: the settings are raw JSON, the only visible compaction is the shallow chip, and the hardpan is a number without a picture.

## What the prompt asks for

- A "Break the hardpan" card when deep compaction is detected, and a Deep Tillage Planner.
- A compaction profile: a vertical soil strip with layers, the hardpan highlighted, and a before/after outline.
- A fuel compare: `This pass: 84 L. A shallow cultivator would use 22 L but would not reach the layer.`
- Depth aligned to the layer, shank spacing matched to it, and a verdict for `too shallow` and `too wet`.
- Cost honesty: the high fuel line sits next to the benefit, and cancelling costs nothing.
- A rooting benefit that carries into the next crop season without promising yield.
- Wear, service, breakdown, repair and lay-up on one asset page.
- Every pass traceable to compaction and crop response.
- Guided Farm teaches the first layer-preselected pass; Manual exposes the `till` deep arguments; the AI cockpit shows the model's depth/spacing choice, fuel and resulting profile.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hardpan detection card | no | no | no | Deep compaction is published (`observe-views.ts:2817-2828`) and a carryover alert exists (`observe-alerts.ts:2575-2612`), but the frontend never reads `deepCompaction`; suggestions only render the generic alert row (`suggestions.ts:291-305`) |
| Deep Tillage Planner | no | partial | partial | `till` fixes the operation and exposes no deep inputs (`action-catalog.ts:54-63`); `deepDepthCm`/`shankSpacingCm` are accepted by the engine (`registry-work-orders.ts:794-855`) but sit in the expert JSON editor (`action-dialog.tsx:200-210`) |
| Compaction profile with layers | no | no | no | `deepCompaction` and `rootingDepthCm` exist (`observe-views.ts:2818-2828`); no vertical strip component anywhere |
| Fuel compare vs shallow tillage | no | partial | no | Generic preview ticket (`action-dialog.tsx:249-357`); no shallow comparison line |
| Depth-vs-layer verdict | no | no | no | Engine computes `deepReach` from depth above 25 cm (`crop-operations.ts:1921-1924`); the UI never shows the layer depth or the reach |
| Too-wet verdict and moisture warning | partial | partial | partial | Moisture and field-capacity warning in the Equipment dossier (`machine-dossier.ts:1160-1185`); trafficability chip (`crop-plan.ts:99-109`); no smearing warning in the dialog |
| Shank-spacing selector | no | partial | partial | Accepted by the engine with bounds 15-120 cm (`foundation-seams.ts:162`; `registry-work-orders.ts:825-855`); no control |
| Relief and fuel preview before commit | no | partial | partial | Generic preview; `deepRelief`, `deepCompaction`, `rootingDepthCm` are computed at settlement (`crop-operations.ts:1925-1940`) |
| Rooting note into next season | partial | partial | partial | `rootingDepthCm` is persisted (`observe-views.ts:2826-2828`) but not rendered; crop desk has no next-season card |
| Asset page (wear, service, repair, lay-up) | partial | partial | partial | `equipment-desk.tsx:758-1074`; `repair_machine` (`action-catalog.ts:520`); lay-up specialist form |
| Deep-tillage log | no | partial | partial | Field history seasons only (`protocol.ts:1062-1080`); journal capped at 100 (`language.ts:78,141`) |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The diagnostic is invisible. `deepCompaction` and `rootingDepthCm` are published per field (`observe-views.ts:2818-2828`) and carried forward with a disclosure alert (`observe-alerts.ts:2575-2612`), yet the crop desk's only compaction chip reads the shallow `compaction` value with a 0.5 warning threshold (`crop-plan.ts:149-159`). A student cannot see that a hardpan exists or where it sits.
- The deep settings are a JSON secret. The prompt's two central controls - depth to reach the layer and shank spacing - are only reachable through `Expert: extra arguments` (`action-dialog.tsx:200-210`) while the engine validates them against 5-60 cm and 15-120 cm (`foundation-seams.ts:162`; `registry-work-orders.ts:820-840`). The generic `till` action does not even say it is a deep pass.
- No honesty verdicts. The engine computes `deepReach` from `(depth - 25) / 20` (`crop-operations.ts:1921-1924`), so a 20 cm pass earns zero relief, but nothing in the UI says `This depth stops above the hardpan - no relief`.
- Fuel is the emotional core and it is hidden: the deep pass uses the tractor and the 5 kph subsoiler working speed (`equipment.json` subsoiler row), but the preview does not contrast it with a shallow pass, so the trade-off cannot land.
- Wet-soil smearing is a real settlement input (`wetBase` in `crop-operations.ts:1941-1943`) but appears only as a generic moisture warning in another desk.
- No profile, no before/after, no rooting note: the player cannot connect the expensive pass to a changed root zone in the next crop.
- Calibration and wear are silent again: condition scales relief (`crop-operations.ts:1887-1893`) and the depth routine is the same `cultivator_depth` interval (`calibration.ts:84-98`).
- The carryover alert arrives as a generic `Handle get_soil_report` suggestion, not as `Break the hardpan`.

## Proposed UX

- **Break the hardpan card** on the field when `deepCompaction` crosses a band: `Hardpan at 28-36 cm · roots restricted · yield risk`, with `Break it` and `Review the profile`.
- **Compaction profile**: a vertical strip for the field with topsoil, the hardpan band (highlighted with hatch, labelled `28-36 cm · moderate`), and the rooting depth line; the right half is the forecast after the pass. A text alternative reads the same (`hardpan 28-36 cm, moderate; forecast rooting 78 cm`).
- **Deep Tillage Planner**, three steps:
  1. **Field** - rows show deep compaction, rooting depth, moisture, trafficability, tillage policy and last deep pass.
  2. **Settings** - a depth slider whose ticks include the hardpan band (a shaded zone), a shank-spacing selector with the recommendation tied to the layer, and a live verdict (`Reaches the layer` / `Stops above the hardpan - no relief`).
  3. **Review** - the profile before/after, the fuel compare, hours, cost, and `Deep till`.
- **Fuel compare card**: two bars, `This pass 84 L` against `Shallow cultivator 22 L`, with the sentence `The shallow pass would not reach the layer.` and the cost in dollars. It is labelled estimate and is the dominant number on the review step.
- **Moisture verdict**: amber `Wet soil smears - wait`, the moisture reading against field capacity, and `Next dry window: 2 days (forecast)`; `Queue for the window` holds the job.
- **Rooting note** on the next season's crop card: `Rooting depth 78 cm after the deep pass` with a comparison to the previous season - never a promised yield.
- **Subsoiler asset page**: condition ring, hours, service marker, depth-calibration chip, attached tractor, repair quote and lay-up in one card.
- **Deep-tillage log**: day, depth, spacing, acres, litres, relief before/after, rooting depth before/after, and the next-season crop note.
- **AI cockpit deep-till row**: the model's depth and spacing choice, the layer depth it was aiming at, fuel spent, and the profile delta - enough to judge whether the model was wasteful or under-reaching.

## Data and server needs

- Project `deepCompaction` and `rootingDepthCm` into the field view (already in `observe-views.ts:2818-2828`) and render them; today no frontend file reads them.
- Name the deep-till dry-run lines: `acres`, `hours`, `dieselL`, `costCents`, `deepReach`, `reliefEstimate`, `rootingDepthAfter`, `tooShallow`, `tooWet`, `calibrationOverdue`.
- Expose `deepDepthCm` and `shankSpacingCm` as first-class controls on the `till` action with the engine bounds (`foundation-seams.ts:162`).
- Surface the moisture/trafficability refusal with `day`, `restartDelayHours` and `enablingTool` from `workWindowGateForOrder` (`registry-work-orders.ts:651-663`).
- Render the carryover alert as a named card with its disclosure and `get_soil_report` action instead of a generic suggestion (`observe-alerts.ts:2600-2612`).
- Persist a deep-tillage log or extend field history (`protocol.ts:1062-1080`).

## Accessibility

- The depth and spacing controls are native sliders with arrow keys and `aria-valuetext` (`30 cm depth, reaches the 28-36 cm hardpan`); the fuel compare is read before the primary action.
- The compaction strip has a text alternative; warning states use icon + text, not color alone; the hardpan hatch survives grayscale.
- Units are shown (`cm`, `L`, `h`, `hp`, `m`, `ac`), money uses separators, and litres are tabular.
- Reduced motion removes the profile animation and keeps the final outline; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be compacted below the surface and that roots need depth.
- **Likely misconception:** any deep pass helps and wet soil is easier to work. A pass that stops above the hardpan gives no relief, and wet soil smears - the planner must call both out.
- **First success:** relieve a detected hardpan with the guided layer-preselected pass and see the profile open.
- **Teaching order:** read the profile, set depth to the layer, set spacing, check moisture, then weigh the fuel.
- **Safe practice:** the player can cancel with no loss after reading the fuel line, and a rejected pass does not double-rip or double-charge.

## Usability risks

- **Running too shallow to reach the layer** - prevention: the verdict says `stops above the hardpan`; recovery: the slider snaps to the layer band.
- **Subsoiling wet soil** - prevention: the smearing warning with a next window; recovery: `Queue for the window`.
- **Being surprised by the fuel bill** - prevention: the fuel compare sits beside the relief estimate; recovery: cancel costs nothing.
- **Trusting relief as guaranteed yield** - prevention: relief is labelled estimate and the crop card carries a rooting note, not a promise; recovery: next season's card compares.
- **Assuming the pass is permanent** - prevention: the carryover disclosure says the layer returns over years; recovery: the alert returns with the profile.

## Emotional experience and pacing

- **Before:** diagnosis - there is a hidden problem under the field.
- **During:** heavy, deliberate, expensive-feeling work.
- **After:** satisfaction of a freed root zone, tempered by the fuel line.
- **Peak and ending:** the profile opening is the peak; the next-season rooting note is the ending. Remove the waste of a wet, smearing pass by making the window a visible decision.

## Juice and feedback moments

- **Compaction profile opens** (level 2): the hardpan band thins in the before/after outline; reduced motion: final outline; sound: low rumble, opt-in.
- **Fuel compare** (level 1): the two bars settle side by side with litres; reduced motion: same; sound: none.
- **Too-shallow verdict** (level 1): the depth marker sits above the layer in amber; reduced motion: static; sound: none.
- **Moisture warning** (level 1): the moisture badge turns amber with the wait text; reduced motion: same; sound: none.

## Open questions

- Is the fuel-versus-roots trade-off legible with numbers only, or does it need a season-long comparison card?
- How does the game decide a hardpan exists, and can the student see that evidence before the card appears?
- Should shank spacing be a meaningful choice or a fixed recommendation?

## Acceptance criteria

- [ ] A student can relieve deep compaction without reading JSON or a tool name.
- [ ] The fuel cost and the expected benefit are both shown before confirming.
- [ ] A pass too shallow to reach the layer is called out.
- [ ] Wet or frozen ground is refused with a next window.
- [ ] The compaction profile and the crop response are inspectable afterwards.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] Retrying a rejected pass does not double-charge or double-rip.

## Core dependencies (out of scope)

- The exact compaction-relief, root-uptake and yield response, fuel uplift and draft math are engine-owned.
- Tractor horsepower requirement and working width come from the catalog (150 hp, 3 m, 5 kph).
- Depth/tyre calibration exists only if the engine consumes it.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - calibration state
- **Still open** (this report's own Gaps):
  - The diagnostic is invisible. `deepCompaction` and `rootingDepthCm` are published per field (`observe-views.ts:2818-2828`) and carried forward with a disclosure alert (`observe-alerts.ts:2575-2612`), yet the crop desk's only compaction chip reads the shallow `compaction` value with a 0.5 warning threshold (`crop-plan.ts:149-159`). A student cannot see that a hardpan exists or where it sits. - still open
  - The deep settings are a JSON secret. The prompt's two central controls - depth to reach the layer and shank spacing - are only reachable through `Expert: extra arguments` (`action-dialog.tsx:200-210`) while the engine validates them against 5-60 cm and 15-120 cm (`foundation-seams.ts:162`; `registry-work-orders.ts:820-840`). The generic `till` action does not even say it is a deep pass. - still open
  - No honesty verdicts. The engine computes `deepReach` from `(depth - 25) / 20` (`crop-operations.ts:1921-1924`), so a 20 cm pass earns zero relief, but nothing in the UI says `This depth stops above the hardpan - no relief`. - still open
  - Fuel is the emotional core and it is hidden: the deep pass uses the tractor and the 5 kph subsoiler working speed (`equipment.json` subsoiler row), but the preview does not contrast it with a shallow pass, so the trade-off cannot land. - still open
  - Wet-soil smearing is a real settlement input (`wetBase` in `crop-operations.ts:1941-1943`) but appears only as a generic moisture warning in another desk. - still open
  - No profile, no before/after, no rooting note: the player cannot connect the expensive pass to a changed root zone in the next crop. - still open
  - Calibration and wear are silent again: condition scales relief (`crop-operations.ts:1887-1893`) and the depth routine is the same `cultivator_depth` interval (`calibration.ts:84-98`). - _likely addressed - verify_ (wave: "calibration state")
  - The carryover alert arrives as a generic `Handle get_soil_report` suggestion, not as `Break the hardpan`. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
