# Soil class, ceiling, stones and lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/08-soil-class-ceiling-stones-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - class, multiplier, compaction, stone load versus ceiling and lime status all reach the field observation, and the Crop desk already has a stone-survey planner, but no surface shows the class ceiling, applies it to a plan, meters compaction, ages the lime or splits ceiling from management in the recap.

## What the prompt asks for

- Know each field's soil class and the yield ceiling it implies, in plain language, as a band rather than a false-precise number.
- Apply the ceiling so the crop plan's expected yield reflects the class cap instead of a hopeful number.
- Protect structure: a wet pass raises compaction, and the yield drag is visible before the pass.
- Prepare for stones: stone risk per field, and the bruise dockage harvest actually suffered.
- Keep lime current: lime age, fresh/stale status, the pH response and a work order when stale.
- Judge the season: the recap separates the inherent ceiling from management effects so the student knows what they can change.
- Provide a Soil quality tab (class card, compaction meter, stone risk row, lime card), a ceiling-aware crop plan preview, a harvest grade card and a recap soil panel.
- Keep Manual soil-report and lime work-order forms usable with field pickers and class, compaction, stone risk and lime status.
- In the AI cockpit, show soil and harvest calls, class and grade values, and rejected calls with codes.
- Never hide that the ceiling is inherent, that dockage came from stones, or that the lime response has stopped.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Class and implied ceiling | partial | partial | no | `soilClass` and `soilClassMultiplier` are published (`src/farmbench/engine/observe-views.ts:2863-2866`; typed `src/farmbench/engine/observe.ts:1039,1055`); no frontend module reads either field, so they surface only as generic record scalars in the Field desk (`src/_astro/src/components/game/field-desk.tsx:56-78,267-269`) |
| Ceiling-adjusted crop plan | no | no | no | `cropPlan` lists field, acres, crop, stage, soil temp, soil water and GDD only (`src/_astro/src/game/season-plan.ts:30-88`), consumed by the generic `crop-season-wizard.tsx:34,45-67`; no expected-yield line exists to adjust |
| Compaction meter and wet-pass warning | partial | partial | no | `compaction` is published (`observe-views.ts:2820-2822`) and appears as a percent chip with a warning tone at 0.5 (`src/_astro/src/game/crop-plan.ts:149-159`); the engine has `compactionUplift` (`src/farmbench/engine/soil-grading.ts:97-134`, applied at `src/farmbench/engine/crop-operations.ts:466`); no meter, no pre-pass warning, no last-pass attribution |
| Stone risk and bruise dockage | partial | partial | no | `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` (`observe-views.ts:2867-2882`) feed the Crop desk stone survey with a load meter and a plan button (`src/_astro/src/game/field-ops-plan.ts:32-77`; `components/game/field-pass-planner.tsx:53-113`; `crop-desk.tsx:1076-1089`); no post-harvest dockage line |
| Lime age, stale chip and pH response | partial | partial | no | `limeStatus` (`observe-views.ts:3029-3031`), `ph`, `limeStale` (`observe.ts:1155-1156`) reach `phStatus`'s lag note and the pH gauge (`src/_astro/src/game/input-plan.ts:322-337`; `crop-desk.tsx:388-399`); the lime chore exists (`action-catalog.ts:172-179`); no age in seasons, no response arrow |
| Harvest grade card | partial | partial | no | The Field performance card lists lots with grade, moisture, quantity and pest/alert factors (`crop-desk.tsx:569-733`); `lot-quality.ts` can itemize test weight and dockage for storage lots (`src/_astro/src/game/lot-quality.ts:117-145,282-307`); the field `explain.qualitySplit` (moisture, test weight, damage) is published (`observe.ts:850-862`) and unread |
| Recap ceiling versus management split | no | no | no | The recap has summary, money, score and decisions only (`src/_astro/src/game/season-recap.ts:295-303`; `components/game/season-recap.tsx:86-152`) |
| Empty state | no | no | no | The Soil quality surface does not exist; the stone planner's empty lines (`field-pass-planner.tsx:224-230`) are the closest thing |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The class is a hidden number.** `soilClass` and its multiplier are on every field observation but no component reads them, so the player never learns that Riverbend can outgrow Mill Field.
- **The ceiling never reaches a decision.** The planting wizard shows soil temperature and water but no yield expectation, ceiling-adjusted or otherwise (`season-plan.ts:30-88`).
- **Compaction is a chip, not a consequence.** A single percent badge (`crop-plan.ts:149-159`) does not name the wet pass that caused it, the yield drag, or the lighter-machine alternative.
- **Stone dockage stops at the field gate.** The planner reads the standing survey (`field-ops-plan.ts:35-76`) but nothing closes the loop with the bruise dockage settlement after harvest.
- **Lime is a note in a pH gauge.** `limeStatus` and `limeStale` are folded into one muted line (`input-plan.ts:322-337`); there is no age, no fresh/stale chip and no response arrow.
- **The grade card is a lot table.** Grade and moisture appear, but test weight, damage and the stone dockage line do not (`crop-desk.tsx:621-697`).
- **No ceiling-versus-management story.** Nothing separates "this field cannot do better" from "you worked it wet", so a poor season looks like bad luck or bad play with no way to tell.
- **No glossary support** for soil class, compaction or stale lime; `glossary.ts` covers test weight, dockage and grade (`src/_astro/src/game/glossary.ts:93,107,121`) but not the soil mechanics.

## Proposed UX

- **Field desk gains a Soil quality tab** beside Summary and Water (`role="tablist"`, arrow-key navigation, focus enters the panel). The tab stacks at most four cards, each collapsed to a headline and opened on demand.
- **Class card:** `Class B+` as the heading, a ceiling band `Yield ceiling 92% of potential`, and one sentence - "A good field: it will not match the river bottom, but it pays for careful management." The band is a labelled range, never one decimal.
- **Compaction meter:** a gauge with `Light`/`Firm`/`Tight` anchors, the current value, a wet-ground badge, and the line `Last raised by a tillage pass on day 118 (wet)`. The wet-pass warning appears in the work-order preview before the pass, naming the expected uplift and offering a lighter machine or the next dry day.
- **Stone risk row:** `Stone risk: moderate (load 1 of 1)` with the fields it applies to, the last harvest dockage, and a `Pick stones` verb that opens the existing planner with the field prefilled.
- **Lime card:** `Lime applied 3 seasons ago · stale`, a fresh/stale chip, a pH arrow `5.8 -> target 6.5` and a `Lime now` button; when fresh it shows the age and refuses with the reason instead of hiding the verb.
- **Harvest grade card (Crop desk):** grade, test-weight band, dockage percent and a stones line, each as a receipt row with its unit; the stone line names the load that caused it.
- **Crop plan preview:** add `Expected yield 148 bu/ac · class-adjusted 136 bu/ac · ceiling explains 8%` under the existing field lines, with the gap explained in one sentence. If the engine has no yield projection, the line reads `Ceiling-adjusted yield unavailable` rather than a guess.
- **Season recap soil panel:** two rows - `Soil ceiling -12%` and `Management -4% (wet pass day 118, stale lime)` - followed by the class and the one thing to change next season.
- **Empty state:** `No soil report yet. Request one from the Field desk.` with the soil-test action inline (`action-catalog.ts:163-170`).
- **Primary flow:** Field desk -> Soil quality -> read class and ceiling -> open crop plan -> compare expected against class-adjusted -> choose a crop that fits -> work the field only in a dry window -> harvest -> read the grade card -> read the recap split.

## Data and server needs

- `soilClass`, `soilClassMultiplier`, `compaction`, `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `limeStatus` are already on `FieldObservation` (`src/farmbench/engine/observe-views.ts:2820-2882,3029-3031`); the frontend needs typed readers in a `soil-plan.ts`, not new routes.
- Lime age in seasons needs `lime.appliedYearIndex`/`appliedDay` projected (the engine has them, `observe-views.ts:2594-2607`) plus the stale reasons from `limeStaleStatus` (`src/farmbench/engine/soil-grading.ts:443-461`).
- The last compaction-causing pass is not on the observation; project a bounded `lastCompactionPass {day, operation, machineId, uplift}` or read it from work-order history in `TurnContext.workOrders`.
- Ceiling-adjusted yield needs an engine projection - `expectedYieldPerAcre`, `classCeilingPct` and the gap - surfaced in `CropDeskView` (`src/_elysia/app/src/protocol.ts:964-966`); the UI must not multiply a potential yield by the class factor itself.
- Harvest dockage and test weight are available to storage lots through `lot-quality.ts`; a harvest-side receipt needs the same fields projected with the harvest lot or read from the field `explain.qualitySplit` (`src/farmbench/engine/observe.ts:850-862`).
- The recap split needs a per-field attribution projection (ceiling share versus management share) rather than client arithmetic over two percentages.
- Keep `evidenceStatus: 'provisional'` (`observe-views.ts:2866`) beside the class number; the class ceiling table is calibration data (`src/farmbench/engine/soil-grading.ts:64-82`).

## Accessibility

- Keyboard path: Field desk -> Soil quality tab (arrow keys) -> class card -> lime card or crop plan -> confirm; opening a card returns focus to its trigger on close.
- Class, compaction and lime status use text and icon as well as colour; the ceiling band is labelled `92%`, the compaction gauge has text anchors, and stale lime reads `stale` not just amber.
- Dockage is a percent with one decimal, test weight names `lb/bu`, compaction names its unit or percent scale, and lime age is in seasons, not days.
- Reduced motion: the compaction gauge snaps to its value and the grade card has no confetti; `fb-rise` remains gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-219`).
- Plain copy in the glossary: compaction is "the soil pressed tight so roots and water struggle", stale lime is "lime too old to keep raising pH".

## Player mental model and learnability

- **Prerequisites:** the student knows soils differ in quality and that machines can press soil; the Grade, Dockage and Test weight entries (`glossary.ts:93,107,121`) cover the market vocabulary.
- **Likely misconception:** that more inputs erase a poor soil class. The class card shows the ceiling, and the recap splits the ceiling effect from the management effect, so the difference is visible in one place.
- **First success:** placing a demanding crop on the high-class field and seeing the ceiling-adjusted yield hold up at harvest.
- **Teaching order:** class -> ceiling -> compaction -> stones -> lime -> harvest grade -> recap, with each step unlocked by the event that makes it real (first wet pass, first stony harvest, first stale season).
- **Safe practice:** Practice mode; a lime application is previewed, and a wet pass can be rescheduled before it runs without losing the booking.

## Usability risks

- **The ceiling is blamed on management** - prevention: the recap separates the two effects with labels and the class card states the ceiling is inherent; recovery: the soil report shows the class and its history.
- **Compaction is invisible until yield drops** - prevention: the meter rises on the pass and the warning precedes it; recovery: the field history names the wet pass.
- **Lime is applied too late** - prevention: the stale chip, the age in seasons and the pH arrow; recovery: the response returns after a fresh application and the card says so.
- **A grade or dockage figure looks arbitrary** - prevention: the harvest card itemizes stones, moisture and test weight with the engine's labels; recovery: each line links back to the field record that produced it.
- **The class is read as a score** - prevention: the band and the plain-language sentence, not a lone multiplier; recovery: the recap shows what the class did versus what the player did.

## Emotional experience and pacing

- **Before:** respect for the ground - this field has limits, and inheriting it is part of the story.
- **During:** judgement while choosing the crop and the work window, with the wet-pass warning creating a real trade-off rather than a scold.
- **After:** satisfaction when a plan matches the class, or fair frustration when a wet pass cost yield - both legible.
- **Peak and ending:** the peak is the harvest grade card showing a clean sample from a well-matched plan; the ending is the recap's ceiling-versus-management split. Remove the feeling that soil quality is random: every effect is named.

## Juice and feedback moments

- **Lime response returns** (level 2): the pH arrow turns upward and the lime chip flips to fresh; reduced motion: final arrow and chip; sound: a soft spreader pass, opt-in.
- **Compaction rises** (level 2): the meter climbs to its settled value and the wet-pass badge appears; reduced motion: final meter; sound: one low thud, opt-in.
- **Harvest grade posts** (level 3, milestone): the grade stamp lands and the dockage line counts down from gross to net; reduced motion: final stamp; sound: a short grain pour, opt-in.

## Open questions

- Should the class ceiling be shown as a percent, a band, or a comparison with the best field on the farm?
- Does stone risk belong on the soil card, or on the machine before a harvest pass?
- How many seasons of lime history should the player see before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's class and implied yield ceiling are visible before a crop is planned.
- [ ] The crop plan's expected yield reflects the class ceiling.
- [ ] A wet pass visibly raises compaction and the drag is attributed.
- [ ] Stone dockage appears in the harvest grade card and the journal.
- [ ] Stale lime is tracked with its age and effect, and a lime order restores the response.
- [ ] Any class, grade or band value the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Soil-class yield multipliers, compaction uplift, stone damage and dockage, and lime stale status are engine systems (`src/farmbench/engine/soil-grading.ts`); the UI displays them.
- Harvest grade, test weight and dockage settlement remain engine authority; the UI itemizes the receipt.
- Crop yield settlement remains engine authority; the ceiling-adjusted plan preview needs an engine projection before the UI can show it.
- The class ceiling table lives in catalog calibration (`catalog/data/realism/grading.json`); the UI reads it through the engine.


## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The class is a hidden number.** `soilClass` and its multiplier are on every field observation but no component reads them, so the player never learns that Riverbend can outgrow Mill Field.
  - **The ceiling never reaches a decision.** The planting wizard shows soil temperature and water but no yield expectation, ceiling-adjusted or otherwise (`season-plan.ts:30-88`).
  - **Compaction is a chip, not a consequence.** A single percent badge (`crop-plan.ts:149-159`) does not name the wet pass that caused it, the yield drag, or the lighter-machine alternative.
  - **Stone dockage stops at the field gate.** The planner reads the standing survey (`field-ops-plan.ts:35-76`) but nothing closes the loop with the bruise dockage settlement after harvest.
  - **Lime is a note in a pH gauge.** `limeStatus` and `limeStale` are folded into one muted line (`input-plan.ts:322-337`); there is no age, no fresh/stale chip and no response arrow.
  - **The grade card is a lot table.** Grade and moisture appear, but test weight, damage and the stone dockage line do not (`crop-desk.tsx:621-697`).
  - **No ceiling-versus-management story.** Nothing separates "this field cannot do better" from "you worked it wet", so a poor season looks like bad luck or bad play with no way to tell.
  - **No glossary support** for soil class, compaction or stale lime; `glossary.ts` covers test weight, dockage and grade (`src/_astro/src/game/glossary.ts:93,107,121`) but not the soil mechanics.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
