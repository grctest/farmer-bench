# Soil-class ceiling, compaction, stones and lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/08-soil-class-ceiling-stones-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Lime is the one complete loop and the stone survey is a real planner, but the class ceiling is only a parcel-board string, compaction is a single chip, and the harvest grade card has no ceiling-versus-management split.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/08-soil-class-ceiling-stones-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 262 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each field's class and implied yield ceiling are visible before a crop is planned | gap holds | gap: the class is a parcel-board string only - there is no class card and no yield-ceiling band anywhere, and the Field desk never shows either; an unknown class silently returns a neutral 1 (SOC-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| The crop plan's expected yield reflects the class ceiling | gap holds | gap: the crop plan shows no yield line at all, and the catalog's yield potential is not multiplied by the field's soil class; on the zoned path plantZone hardcodes soilClassMultiplier to 1, so planting per zone erases the ceiling entirely (SOC-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| A wet pass visibly raises compaction and the drag is attributed | gap holds | gap: compaction is at best one chip with no scale, no wet-pass warning before the pass and no attributed yield drag after it; the harvest uplift and the machine-pass uplift are computed from different inputs without a label, and no artifact measures the drag (stage 3) [assertion: Error: expect(locator).toBeVisible() failed] |
| Stone dockage appears in the harvest grade card and the journal | gap holds | gap: the lot table lists grade and moisture only - no dockage column, no stones line, and the lot projection exposes no stone-attributed dockage to carry into the journal; the engine does settle stone bruise dockage and harvester damage at harvest (stage 4), the UI just never reads it [assertion: Error: expect(locator).toBeVisible() failed] |
| Stale lime is tracked with its age and effect, and a lime order restores the response | gap holds | gap: the lime card shows a status badge and pH gauge, but not the age in seasons, and no order can restore a response the card does not track; LIME_STALE_SEASONS = 3 settles a 0.97 yield factor at harvest, but the observation publishes only limeStatus (SOC-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any class, grade or band value the engine does not publish shows an honest unavailable… | gap holds | gap: no class card or grade card exists, so a missing class, test-weight band or ceiling has no unavailable state to render in; a bad class string silently yields a neutral ceiling instead of an unavailable state (SOC-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the soil card, crop plan or grade card;… | gap holds | gap: the Field desk lists the field as the raw engine id F-001, and there is no soil card, crop plan yield line or grade card naming it [assertion: Error: the tool name "get_grid_status" must not appear] |
| The ceiling is a labelled band in percent, dockage a percent with one decimal, and lime… | gap holds | gap: there is no ceiling band and no dockage figure, and lime age is not shown at all (status is a word, never an age in seasons); the applied year and last soil test are already read for staleness, so the age in seasons is projectable (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| The lime order shows product, rate, cost and the expected pH response before Confirm,… | gap holds | gap: the lime order form carries only a rate and spreader - the card's pH estimate is not repeated in the preview and its receipt is the generic settlement ticket; staleness settles correctly at harvest, but the briefing never shows the drag (SOC-02) [assertion: TimeoutError: locator.click: Timeout 20000ms exceeded.] |
| A wet pass warns before the work order and the compaction drag is attributed after it | gap holds | gap: the work-order preview for tillage carries machine, operator, depth and passes, but never a wet-ground warning or the compaction uplift it would add; compactionAfterPass already derives the uplift from WFPS, implement weight and tyre pressure (stage 3) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a stale-lime field loses its pH response, a fresh… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-08-s-9d518-ts-ceiling-from-management-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-08-s-9d518-ts-ceiling-from-management-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A test names the behaviour: a stale-lime field loses its pH response, a fresh…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The `Season recap` opens only once the session is `completed`; the final day settle takes ~18 s (measured through the API on a 1-day session), which is right at the 20 s expect timeout - the recap assertions time out, so give this wait a longer timeout instead of building a recap.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A soil report per field: class, the yield ceiling it implies, compaction, stone risk and lime age/status, all in plain language.
- A crop plan whose expected yield reflects the class cap instead of a hopeful number.
- A wet-pass warning before a heavy machine works wet ground, with the compaction uplift named, and the drag attributed afterwards.
- A harvest grade card with grade, test-weight band, dockage percent and the stones line, and stone dockage carried into the journal.
- A lime card with age in seasons, a fresh/stale chip, the pH response arrow and a lime verb when stale.
- A season recap that separates the inherent ceiling from the management effects so the student knows what can change.
- Receipts: the lime receipt repeats product, rate, cost, pH before -> expected after (estimate) and how long it holds; the wet-pass receipt names the compaction added.
- Empty state, heavy-machine rescheduling, honest unavailable states for a missing test-weight band, and a grade card that never looks arbitrary.
- Text-plus-icon status, dockage to one decimal, lime age in seasons, a 360 px stacked layout and 44 px lime controls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil report: class, ceiling, compaction, stones, lime | partial | partial | partial | `land-desk.tsx:426-428` is the only class display; `crop-plan.ts:149-159` is the compaction chip; `field-ops-plan.ts:35-79` is the stone survey; `lime-card.tsx:206-380` is lime |
| Crop plan with ceiling-adjusted yield | no | partial | no | `season-plan.ts:67-237` has no expected-yield line; `crop-desk.tsx:1142-1167` shows catalog yield potential without the class cap |
| Wet-pass warning and compaction uplift preview | partial | partial | no | Trafficability is warned (`field-desk.tsx:1295-1299`, `crop-plan.ts:99-109`); `machine-dossier.ts:1265-1275` warns at field capacity; no uplift preview exists in `action-catalog.ts:165-174` |
| Harvest grade card with test weight, dockage, stones | partial | partial | partial | `crop-desk.tsx:1426-1505` shows grade and moisture per lot; `sale-estimate.ts:87-91` shows one dockage haircut; test weight sits in `lot-quality.ts:117-120` |
| Lime card: age, fresh/stale, pH response, verb | partial | partial | partial | `lime-card.tsx:284-294` shows the stale badge and status; `lime-card.tsx:336-351` shows the expected pH delta; age in seasons is absent |
| Season recap ceiling versus management | no | no | partial | `season-recap.ts:465-511` reports amendment factors and average yield, not a split; `season-recap.ts:589-759` is spatial evidence only |
| Stone risk row and last harvest dockage | partial | no | partial | `field-pass-planner.tsx:53-114` has load, ceiling, bruise risk; lot dockage components are cracked grain and bin mixing (`observe-views.ts:1343-1346`) |
| Empty state and unavailable states | partial | partial | partial | `lime-card.tsx:268-271` and `field-pass-planner.tsx:226-229` print honest empties; the class card does not exist |
| Receipts for lime and wet passes | partial | partial | partial | The action dialog has a preview and receipt stage (`action-dialog.tsx:422-456`); lime's estimate is on the card (`lime-card.tsx:346-351`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The field publishes both `soilClass` and `soilClassMultiplier` (`observe-views.ts:3484-3486`), but the Field desk never shows either; only the Land desk parcel board prints the class string (`land-desk.tsx:426-428`). There is no ceiling band anywhere.
- The crop plan has no yield line at all (`season-plan.ts:67-237`); variety cards show a catalog `yieldPotentialPct` (`crop-desk.tsx:1160-1162`) that is not multiplied by the field's class.
- Compaction is one chip with no scale (`crop-plan.ts:149-159`) even though the field publishes `compaction` (`observe-views.ts:3441-3443`) and the harvest explain already computes a `soil-grading` limiter that includes it (`observe-views.ts:3198-3238`).
- The work-order preview for tillage carries machine, operator, depth and passes (`action-catalog.ts:167-174`) but never names the compaction a wet pass would add, and the queue does not flag wet-ground work as such.
- Stone load is planned well (`field-pass-planner.tsx:53-114`), yet harvest dockage is not attributed to stones: the lot projection exposes cracked grain and bin mixing only (`observe-views.ts:1343-1346`), and the grade table has no dockage or stones column (`crop-desk.tsx:1460-1504`).
- The lime card shows `limeStatus` and a stale badge (`lime-card.tsx:287-294`) but not the age in seasons or a "next useful in N seasons" line; the engine already computes staleness from the applied year and the last soil test (`observe-alerts.ts:3210-3229`).
- The season recap's amendment row mixes engine factors with a five-season average yield (`season-recap.ts:465-511`); it never says how much of a yield was the ceiling and how much was management.
- The harvest grade moment has no stamp or celebration even though a receipt seal component exists (`action-dialog.tsx:34-37`); grade posts as a plain table row.

## Proposed UX

- Add a **Soil quality** tab to the Field desk, one field at a time, with the class card first and the lime card last; keep the stone planner in the Crop desk but link to it.
- **Class card:** "Webster clay loam · Class A · yield ceiling 86% of potential", a labelled band rather than a bare number, one sentence of meaning ("this ground will not out-yield the river bottom"), and a second line translating it ("a 200 bu crop tops out near 172 bu here").
- **Compaction meter:** a gauge with the current value, a wet-ground warning chip, the last pass that raised it and the estimated yield drag attached; the pass dialog warns before it runs and offers the next dry day.
- **Stone risk row:** a risk word, the field it applies to and last harvest's dockage, plus the existing load-versus-tolerance meter in the Crop desk (`field-pass-planner.tsx:85-102`).
- **Lime card:** add the age chip ("lime applied 3 seasons ago") and replace the disabled verb with "Lime fresh - next useful in 2 seasons"; keep the pH gauge, target and expected delta.
- **Harvest grade card:** promote the lot table into a grade card with a grade stamp, test weight with its band, dockage with its components and a stones line; the sale ticket keeps the final settlement.
- **Primary flow:** Office -> Fields -> pick a field -> Soil quality -> read class and ceiling -> "Plan a crop" or "Spread lime" -> preview (rate, cost, pH before -> after est., seasons held) -> Confirm -> receipt.
- **Recap panel:** two labelled rows per field - "Class ceiling: -14% of potential" and "Management: -6% (compaction 2, stale lime 1 season)" - and an explicit note when the engine cannot split a factor.
- **Progressive disclosure:** class and crop choice for a new player; compaction and lime after the first wet pass and the first stale season; the grade breakdown and the recap split once two classes are farmed.

## Data and server needs

- Surface `soilClassMultiplier` on the field projection beside `soilClass` (`observe-views.ts:3484-3486`); no new engine value is needed for the ceiling band.
- Project lime age: the applied year/day and the last soil-test date are already read for staleness (`observe-alerts.ts:3210-3229`); expose the age in seasons and the next-useful horizon.
- Compaction provenance: the last pass that raised it and its yield drag (engine); the current value is already published (`observe-views.ts:3441-3443`).
- The harvest explain already publishes `yieldLimiters` with factor, magnitude and source (`observe-views.ts:3167-3341`); the dashboard needs to read the `soil-grading`, `shatter-loss` and `excess-nitrogen` rows instead of only `qualitySplit.moisturePct` (`crop-plan.ts:784-791`).
- Stone-attributed dockage would need an engine lot component; today only cracked grain and bin mixing are projected (`observe-views.ts:1343-1346`).
- Test weight band is already in the crop handling profile (`crop-plan.ts:705-708`); pass it to the grade card.

## Accessibility

- Keyboard path: Office -> Fields -> field row -> Soil quality -> class card -> crop plan or lime -> Confirm; Escape returns to the field.
- The ceiling band's accessible name is "yield ceiling 86 percent of potential"; dockage is a percent with one decimal and its unit; lime age is in seasons, never days.
- The stale chip says "lime stale" in text as well as colour; compaction status uses icon plus word.
- At 360 px the ceiling, dockage and lime age read one per line with units, the crop plan table becomes stacked field cards with no horizontal overflow, and lime buttons stay 44 px.
- Reduced motion: the compaction gauge snaps to its value; the grade card has no confetti.

## Player mental model and learnability

- **Prerequisites:** the student knows soils differ in quality and that machines can press soil.
- **Likely misconception:** that more inputs erase a poor soil class. The class card shows the ceiling and the recap splits the two effects so the difference is visible.
- **First success:** placing a demanding crop on the high-class field and seeing the ceiling-adjusted yield hold up.
- **Teaching order:** class -> ceiling -> compaction -> stones -> lime -> harvest grade -> recap.
- **Safe practice:** Practice mode; a lime application is previewed, and a wet pass can be rescheduled before it runs.

## Usability risks

- **The ceiling is blamed on management** - prevention: the recap separates the two effects with labels; recovery: the soil report shows the class and its history.
- **Compaction is invisible until yield drops** - prevention: the meter rises on the pass and the warning precedes it; recovery: the field history names the wet pass.
- **Lime is applied too late** - prevention: the stale chip, the age and the pH arrow; recovery: the response returns after a fresh application.
- **Trust risk: a grade or dockage figure looks arbitrary** - prevention: the grade card itemizes stones, moisture and test weight with the engine's labels.
- **A missing test-weight band read as zero** - prevention: "test weight band not published for this crop" sits beside the grade; recovery: the card shows what was recorded.
- **A disabled lime button with no reason** - prevention: the verb is replaced by "lime fresh - next useful in 2 seasons"; recovery: the age and pH arrow stay visible.

## Emotional experience and pacing

- **Before:** respect for the ground - this field has limits.
- **During:** judgement while choosing the crop and the work window.
- **After:** satisfaction when a plan matches the class, or fair frustration when the wet pass cost yield.
- **Peak and ending:** the peak is the harvest grade card showing a clean sample from a well-matched plan; the ending is the recap's split. Remove the feeling that soil quality is random - every effect is named.

## Juice and feedback moments

- **Lime response returns** (level 2): the pH arrow turns up and the lime chip flips to fresh; reduced motion: final arrow and chip; sound: a soft spreader pass, opt-in.
- **Compaction rises** (level 2): the meter climbs to its settled value and the wet-pass badge appears; reduced motion: final meter; sound: one low thud, opt-in.
- **Harvest grade posts** (level 3): the grade stamp lands and the dockage line counts down from test weight to net; reduced motion: final stamp; sound: a short grain pour, opt-in.

## Open questions

- Should the class ceiling be shown as a percent, a band, or a comparison with the best field on the farm?
- Does stone risk belong on the soil card or on the machine before a harvest pass?
- How many seasons of lime history should the player see?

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
- [ ] No raw tool name, JSON or field id appears on the soil card, crop plan or grade card; fields and machines are named.
- [ ] The ceiling is a labelled band in percent, dockage a percent with one decimal, and lime age in seasons.
- [ ] The lime order shows product, rate, cost and the expected pH response before Confirm, and ends in a receipt.
- [ ] A test names the behaviour: a stale-lime field loses its pH response, a fresh application restores it, and the recap splits ceiling from management.

## Core dependencies (out of scope)

- Soil-class yield multipliers, compaction uplift, stone damage and dockage, and lime stale status are engine systems; the UI displays them.
- Harvest grade, test weight and dockage settlement remain engine authority.
- Crop yield settlement remains engine authority.
