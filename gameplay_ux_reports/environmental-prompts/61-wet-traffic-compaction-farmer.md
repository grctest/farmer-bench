# Wet-traffic compaction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the persisted compaction value is shown as a field chip with a trafficability block, and the engine has a full uplift, carryover and 0.75 yield floor, but wetness, the pass preview, relief choices, history and harvest attribution are missing from the dashboard.

## What the prompt asks for

- Make the wet pass a decision: soil moisture and trafficability in front of every heavy operation, with the compaction cost previewed before dispatch.
- Show that compaction persists across days and seasons until tillage, freeze-thaw or roots relieve it - never a notice that expires by morning.
- Connect the pass to yield: the compaction factor with its 0.75 floor on the field, and the harvest summary attributing the shortfall.
- Make relief a real choice: tillage, freeze-thaw and rooting each with a documented share, and deep ripping as a costed work order.
- Teach the distinction: a wet field is not a compacted field - one is today's trafficability, the other a scar that outlasts the season.
- Accessibility: keyboard path, bar + word + number, units and tabular figures, reduced motion, plain copy for water-filled pore space.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card shows compaction | partial | partial | no | The field row publishes `compaction` and `deepCompaction` (`observe-views.ts:2820-2822`) and the crop desk renders a chip (`crop-plan.ts:149-159`, used at `crop-desk.tsx:985`) |
| Moisture / water-filled pore space | partial | partial | no | Soil water mm is a chip (`crop-plan.ts:134-147`); WFPS is computed only inside the engine (`soil.ts:350-430`, `crop-operations.ts:451-480`) and never shown |
| Trafficability with the engine reason | partial | partial | no | `trafficabilityReason` is shown as a danger hint (`field-desk.tsx:172-180`, `crop-plan.ts:99-107`) from `soilTrafficabilityReason` (`observe-views.ts:2939`) |
| Compaction preview before a pass | no | no | no | `compactionAfterPass` exists (`crop-operations.ts:451-480`) but no order form or preview calls it; the action catalog derives generic inputs only (`action-catalog.ts:1188-1265`) |
| Persistence across days and seasons | partial | partial | no | `field.compaction` persists (`field-state.ts:89`) and deep compaction carries at 0.9 per year (`soil-grading.ts:138-215`); the UI shows one current number with no history |
| Yield factor with a 0.75 floor | no | no | no | `compactionYieldFactor` floors at 0.75 (`soil-grading.ts:217-226`); no component shows the factor or the floor |
| Harvest summary attributes the loss | no | no | no | `compactionAtHarvest` is stamped on the lot (`crop-completion-harvest.ts:1455-1457`), but `harvest-attribution.ts:1-10,178-216` only attributes pest/disease/weed/wildlife/alert factors |
| Relief: tillage, freeze-thaw, rooting | no | partial | no | Cover termination relieves 30% (`crop-completion-harvest.ts:384-402`); `set_tillage_system` is the only tillage action (`action-catalog.ts:194`); no relief pass or freeze-thaw readout exists |
| Deep rip as a work order | no | partial | no | A ripper/deep-compaction carryover exists in the engine (`soil-grading.ts:138-215`), but no action catalog entry or planner surfaces it (`field-pass-planner.tsx:202-271` covers stone, weed and cover only) |
| Operation warning on a heavy pass | partial | partial | partial | The machine dossier carries a compaction advisory (`machine-dossier.ts:1204-1215`); the order dialog shows no debit or yield delta |
| History of passes and relief | no | no | no | No component charts field history beyond crop rotations (`crop-desk.tsx:987-989` reads `fieldHistory`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The operation preview never shows the compaction debit or the yield-factor change, even though `compactionAfterPass` (`crop-operations.ts:451-480`) and `compactionUplift` (`soil-grading.ts:97-123`) compute exactly that.
- WFPS and the 0.85 activation line are invisible; the player sees soil water mm but cannot connect it to "this pass will smear".
- The 0.75 yield floor and the readout-to-settlement path (`soil-grading.ts:126-136,217-226`) are not explained anywhere.
- Relief is not a choice: there is no relief card, no freeze-thaw window, no rooting readout and no deep-rip order (`field-pass-planner.tsx:202-271`).
- The compaction chip has no word label (`crop-plan.ts:149-159` prints a percent), so "firm" versus "heavy" does not exist.
- History is absent: passes and relief cannot be told apart from a single current number.
- The harvest attribution misses the compaction factor (`harvest-attribution.ts:1-10`), so the loss is averaged away.
- A blocked pass shows the reason (`field-desk.tsx:172-180`) but not the next workable window or a lighter-implement alternative.

## Proposed UX

- **Field card Soil block:** moisture in mm and % of field capacity, WFPS with the 0.85 line marked, trafficability as a pill with the engine reason, and compaction as a bar 0-1 with a word label ("firm", "heavy") and the yield factor.
- **Operation warning** inside the order dialog: a calm amber strip - "This pass on wet soil will add compaction. Yield factor 0.88 -> 0.83 (estimate). Implement 3,400 kg." - with the estimate label and a Continue / Pick another field choice.
- **Pass receipt:** after settlement, the new compaction, the infiltration note and a journal line naming the field, implement, moisture at the time and direction of change.
- **Relief card** in the field plan: three rows - tillage (share, fuel, residue effect), freeze-thaw (days ahead), rooting cover - each with a cost and a Plan button; Deep rip opens a work order with hours, fuel and the expected relief.
- **History chart:** compaction over the season with a marker per pass and per relief, so cause and effect are one picture.
- **Harvest summary line:** "Compaction cost: -6% yield on Field 3", attributed, not averaged.
- **Empty state:** "No compaction recorded on this field. Heavy passes on wet soil are what create it."
- **Primary flow:** field card after rain -> "too wet for heavy work" with reason -> choose wait, another field or a light pass -> preview the debit -> confirm -> receipt -> plan relief -> watch the bar fall.

## Data and server needs

- Publish WFPS and the 0.85 activation state per field (or in the order preview) from `dynamicWaterFilledPoreSpace` (`crop-operations.ts:451-480`, `soil.ts:412-430`).
- Return `compactionBefore`, `compactionAfter`, `uplift`, `yieldFactorBefore` and `yieldFactorAfter` from the work-order preview, labelled estimates.
- Surface the persisted `compactionYieldFactor` and the `soil:compaction_projection` / `soil:deep_compaction_carryover` ids (`soil-grading.ts:126-145`) so the same value appears everywhere.
- Add relief outcomes to the field plan projection: cover-credit share, freeze-thaw days ahead, deep-rip availability.
- Carry `compactionAtHarvest` into the harvest summary (`crop-completion-harvest.ts:1455-1457`) and the season recap.
- Include compaction in `harvest-attribution.ts` loss factors, or render the stamped harvest field directly.
- Expose the next workable window beside a blocked pass, reusing `assessWorkWindow` (`observe-views.ts:1904,3123`).

## Accessibility

- Compaction is never colour alone: bar + word label + number, as the meter pattern in `field-pass-planner.tsx:17-51` already models.
- Wetness and trafficability each have an icon and text; the 0.85 line is labelled in words.
- Numbers carry units and tabular figures; mm, %, WFPS and the 0-1 factor stay consistent between the card, preview and harvest.
- Reduced motion: the bar snaps and history points do not animate.
- Plain copy explains "water-filled pore space" once: "how full the soil's pores are with water - above 85% the soil is squishy enough to smear".

## Player mental model and learnability

- **Prerequisites:** soil holds water, machines are heavy, and wet things deform.
- **Likely misconception:** "compaction is just a bad soil type" or "the warning will clear tomorrow" - it is a persisted number the farm wrote by driving.
- **First success:** seeing the bar tick up after one knowingly wet pass, then tick down after a tillage relief.
- **Teaching order:** trafficability -> wait or go -> the debit -> persistence across days -> relief -> the yield line at harvest.
- **Safe practice:** practice mode with a low-value field where the warned pass is allowed and relief can follow.

## Usability risks

- **A wet field read as a compacted field** - prevention: two rows with different labels and timelines; recovery: history shows moisture returning to normal while compaction stays.
- **The warning dismissed as noise** - prevention: it carries the projected yield factor, not just "wet"; recovery: the harvest summary attributes the loss back.
- **Trust risk: the yield factor read as exact** - prevention: label it a modelled estimate and show the settled value only at harvest; recovery: the season recap compares projection with actual.
- **Relief assumed free or instant** - prevention: the relief card lists fuel, hours and the freeze-thaw wait; recovery: each relief is a work order with a receipt.

## Emotional experience and pacing

- **Before:** urgency - the window is closing and the crop is waiting.
- **During:** a deliberate pause; the player weighs two honest costs instead of being blocked.
- **After:** the calm of a dry pass, or the dull weight of a knowingly smeared field and then a repair plan.
- **Peak and ending:** the peak is the first relief pass dropping the bar; the ending is the harvest line that shows what the compaction cost. Remove guilt-tripping and red alarm flashes; keep it matter-of-fact.

## Juice and feedback moments

- **Compaction bar rises after a wet pass** (level 2): the bar fills to the settled value and the word changes from "firm" to "heavy"; reduced motion: final bar with a brief highlight; sound: one low earth thud, opt-in.
- **Relief pass completes** (level 2): the bar retreats and the history marks the relief; reduced motion: static chart; sound: a soft tillage pass, opt-in.
- **Trafficability blocked** (level 1): a calm amber pill with the reason and next window; reduced motion: static pill; sound: none.

## Open questions

- Is one compaction bar per field enough, or does the zone view do the teaching about persistence?
- How much of the WFPS math must a student see before the 0.85 line feels fair rather than arbitrary?
- Should the warned-but-allowed pass require a second acknowledgement, or does that become nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows moisture, trafficability with the engine reason and the persisted compaction before any operation.
- [ ] A heavy pass on wet soil previews the debit and the yield-factor change, and the settled value is posted afterwards.
- [ ] Compaction persists across days and is visibly relieved by tillage, freeze-thaw or rooting.
- [ ] The same compaction value is shown in the field card, the operation preview and the harvest summary.
- [ ] The yield factor is labelled an estimate until harvest, and the harvest summary attributes the loss.
- [ ] A blocked pass names the next workable window or a valid alternative.

## Core dependencies (out of scope)

- The uplift curve, the 0.85 WFPS activation, the 0.25 cap and the 0.75 yield floor are engine calibration (`soil-grading.ts`); the UI displays them.
- Live WFPS at operation time and the zone infiltration modifier are engine-owned.
- Trafficability gating and tillage policy multipliers are engine authority.
- Harvest yield settlement remains engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The operation preview never shows the compaction debit or the yield-factor change, even though `compactionAfterPass` (`crop-operations.ts:451-480`) and `compactionUplift` (`soil-grading.ts:97-123`) compute exactly that.
  - WFPS and the 0.85 activation line are invisible; the player sees soil water mm but cannot connect it to "this pass will smear".
  - The 0.75 yield floor and the readout-to-settlement path (`soil-grading.ts:126-136,217-226`) are not explained anywhere.
  - Relief is not a choice: there is no relief card, no freeze-thaw window, no rooting readout and no deep-rip order (`field-pass-planner.tsx:202-271`).
  - The compaction chip has no word label (`crop-plan.ts:149-159` prints a percent), so "firm" versus "heavy" does not exist.
  - History is absent: passes and relief cannot be told apart from a single current number.
  - The harvest attribution misses the compaction factor (`harvest-attribution.ts:1-10`), so the loss is averaged away.
  - A blocked pass shows the reason (`field-desk.tsx:172-180`) but not the next workable window or a lighter-implement alternative.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
