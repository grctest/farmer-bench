# Nutrient sufficiency and uptake - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Per-nutrient sufficiency, the limiting nutrient and pH quality already read as words and numbers, but the stage-shaped demand curve, the uptake gap and the harvest export ledger are missing, and the units mix lb/ac with kg/ha.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.e2e.ts` · 11 expected · 3 unexpected · 0 flaky · 280 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| N, P, K pools and pH are visible before an application | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Soil N \d+ lb\/ac\|Not published - no field reports nutrient sufficiency\./).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-09-n-52256-ible-before-an-application-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-09-n-52256-ible-before-an-application-/error-context.md) |
| A product's nutrient units are itemized and visibly added to the pool | gap holds | gap: no frontend surface itemizes a product's N-P-K composition, and the gauges show no before -> after move when a product is applied; the urea rain-before-incorporation penalty is evaluated with zero rain at completion, so the documented drop to 0.55 can never fire (N-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The stage demand curve and cumulative uptake are shown over thermal time | gap holds | gap: relativeThermalTime is published by the engine but dropped by the client view, and neither the demand curve nor cumulative uptake is projected or drawn; the beta-CDF interval demand is real in the engine, but on the spatial path a cell credits organic-matter mineralization without debiting the pool (N-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| A limiting nutrient or pH factor is attributed to the growth or yield cap | gap holds | gap: the limiting nutrient and pH quality are badged as percentages, but no yield-cap number is attached to either; the sufficiency readout is also computed against full-season potential (N-3), and the cell path diverges from the field path on fixation, fruit-set and N sufficiency (N-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| Harvest export is reconciled against applied and remaining nutrients | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-09-n-409e8-ed-and-remaining-nutrients-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-09-n-409e8-ed-and-remaining-nutrients-/error-context.md) |
| Any uptake or sufficiency value the engine does not publish shows an honest unavailable… | gap holds | gap: there is no per-stage state - the chart that would keep the demand curve and say "actual uptake not published for this stage" does not exist; the one sufficiency read is systematically pessimistic early because it divides cumulative uptake by the full-season potential (N-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the Nutrition tab or planner; fields and… | gap holds | gap: the Crop desk labels the field by its raw engine id F-001, and there is no Nutrition tab or planner that names it [assertion: Error: the tool name "get_nutrient_status" must not appear] |
| Every nutrient figure names its element and unit (kg N/ha), pH is labelled unitless,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Soil N \d+ lb\/ac\|Not published - no field reports nutrient sufficiency\./).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-09-n-c7a45-e-is-bounded-and-defaulted-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-09-n-c7a45-e-is-bounded-and-defaulted-/error-context.md) |
| The planner shows each gauge's expected move and the cost before Confirm, and the… | gap holds | gap: the fertilize form previews no gauge move and its receipt is the generic settlement ticket, not the nutrient before -> after lines; the retention the preview would quote is itself blind to rain for urea (N-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The limiting nutrient is named in text, and an unpublished uptake value says so instead… | gap holds | gap: the limiting nutrient is a badge, not a sentence with a demand share, and an unpublished uptake value has no per-stage "not published" line; the band that would name the limit is computed against full-season potential (N-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: the demand curve outruns the pool, the limiting gauge… | gap holds | gap: there is no demand curve, no gauge history and no application preview that could show the gauge falling and recovering; the beta-shaped draw is real, but a zoned field can throw "nutrient nitrogen flux exceeds available soil pool" when a cell credits mineralization it never debited (N-1) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `N, P, K pools and pH are visible before an application` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Soil N \d+ lb\/ac|Not published - no field reports nutrient sufficiency\./).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Harvest export is reconciled against applied and remaining nutrients` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `Every nutrient figure names its element and unit (kg N/ha), pH is labelled unitless,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Soil N \d+ lb\/ac|Not published - no field reports nutrient sufficiency\./).first() · Expected: visible · Timeout: 20000ms.



### Notes

- The `Season recap` opens only once the session is `completed`; the final day settle takes ~18 s (measured through the API on a 1-day session), which is right at the 20 s expect timeout - the recap assertions time out, so give this wait a longer timeout instead of building a recap.
- No nutrient-sufficiency text (`Soil N … lb/ac` or the not-published statement) is shown on the desk.
<!-- test-run-evidence:end -->

## What the prompt asks for

- N, P, K pools and pH per field before any decision, with pH shown as an availability factor rather than a bare number.
- A fertilizer product converted into nutrient units, with N, P and K itemized.
- The crop's uptake demand over thermal time, stage by stage, with cumulative draw visible.
- Suboptimal sufficiency or pH reducing growth and yield, with the cap attributed to the nutrient that caused it.
- Applications timed before the demand curve outruns the pool, previewing the sufficiency change.
- Harvested nutrient removal reconciled against applied and remaining pools in the recap.
- Three compact sufficiency gauges with deficient/adequate/ample/excess bands, the limiting one labelled in text.
- A pH factor card with the band marker and the availability multiplier in plain words.
- A stage demand chart with thermal time, daily demand, cumulative uptake and a "you are here" marker.
- An uptake progress line comparing expected with actual and shading the gap.
- A fertilize planner whose product cards itemize N-P-K units, with a bounded rate defaulted to close the limiting gap and each gauge's expected move shown as an estimate.
- Receipts that keep the confirmed preview, empty states, honest unavailable states, kg/ha units with the element named, and a 360 px layout.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| N/P/K pools and pH before a decision | yes | partial | partial | `crop-desk.tsx:802-998`; `input-plan.ts:204-351`; the raw tool form is the Manual path, the trace the cockpit path |
| Product converted into itemized nutrient units | partial | partial | no | The fertilize action exists (`action-catalog.ts:221-229`) but no frontend surface itemizes a product's N-P-K composition |
| Stage demand curve and cumulative uptake | no | no | no | The engine applies GDD-distributed demand (`crop-nutrients.ts:191-304`); `relativeThermalTime` is published (`observe-alerts.ts:3629-3630`) and dropped by `input-plan.ts:353-359` |
| Uptake progress, expected versus actual | partial | partial | no | `crop-desk.tsx:864-881` prints actual of potential kg/ha per nutrient; there is no line or shaded gap |
| Limiting cap attributed to a nutrient | partial | partial | no | `crop-desk.tsx:900-913` badges the limiting nutrient and pH quality; no yield-cap number is attached |
| Time an application before the curve outruns the pool | partial | partial | no | The form is bounded (`action-inputs.tsx:520-638`); no stage-aware default or gauge preview exists |
| Harvest export reconciliation | no | no | no | The recap nutrition row stops at an advisory line and says yield response is not published (`season-recap.ts:453-463`) |
| Per-nutrient band states | partial | partial | no | One target band is parsed for one nutrient (`input-plan.ts:216-251`) and reused for all three gauges (`crop-desk.tsx:838-843`) |
| pH factor explained as availability | partial | partial | no | `crop-desk.tsx:905-913` shows a pH-quality badge, `crop-desk.tsx:950-960` the lime note; no "pH 5.4: phosphorus availability reduced" sentence |
| Planner preview of N-P-K, cost and gauge move | partial | partial | no | The generic preview and receipt exist (`action-dialog.tsx:422-514`); no gauge move is previewed |
| kg/ha units with the element named | no | partial | no | Gauges pass `unit=""` (`crop-desk.tsx:823-835`); the check mixes lb/ac and kg/ha (`crop-desk.tsx:915-939`) |
| Empty state | partial | n/a | n/a | `crop-desk.tsx:804-805,852-855` say no field reports values |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- `relativeThermalTime` is published in the sufficiency block (`observe-alerts.ts:3629-3630`) but `NutrientAdviceView` has no field for it (`input-plan.ts:353-388`), so the "you are here" stage marker cannot be placed.
- The demand curve and cumulative uptake are engine-internal (`crop-nutrients.ts:191-304`); nothing projects them, so the chart has no data source.
- The three gauges share one band from one nutrient (`input-plan.ts:216-251`), and the bar maximum is the farm-wide maximum across fields (`crop-desk.tsx:785-790`) - bar length changes with another field's value, which is not a target.
- The gauges carry no unit (`crop-desk.tsx:823-835`) while the check line mixes `lb/ac` and `kg/ha` (`crop-desk.tsx:915-934`) and MRTN in `lb N/ac` (`crop-desk.tsx:937-939`); the prompt's single `kg N/ha` convention is not met.
- There is no uptake line and no gap shading; actual and potential are a parenthetical.
- No harvest export card or nutrient ledger exists; the recap says per-field retention is not published (`season-recap.ts:460-462`).
- The pH card states a percent and a lime note but never explains which nutrient is less available, and the lime order lives on the Field desk, not one click from the note (`crop-desk.tsx:950-960`; `field-desk.tsx:1438-1442`).
- The fertilize planner shows no product composition and no expected gauge move; the receipt is the generic settlement ticket, not the nutrient before -> after.
- The nutrient gauges' accessible name is just "N", "P" or "K" (`crop-desk.tsx:821-824`), so a screen reader hears no value, band or status.

## Proposed UX

- Keep the Crop inputs card but split it into three earned sections: **Pools**, **Demand**, **Ledger**; the limiting nutrient leads and the other two collapse.
- **Sufficiency gauges:** one per nutrient with its own engine band (deficient, adequate, ample, excess), the percent, the element unit, and a text line "Nitrogen is limiting at 62% of demand"; the lowest gauge is expanded, the other two compact.
- **pH factor card:** the pH value, a band marker, and a sentence naming the affected nutrient ("pH 5.4 - phosphorus availability is reduced"); a "Lime this field" button opens the lime order with the field prefilled.
- **Stage demand chart:** thermal time on the x-axis, daily demand as a curve, cumulative uptake as a filled area, and a "you are here" marker from `relativeThermalTime`; the actual uptake line overlays it, with the gap shaded when the pool could not meet demand.
- **Uptake line:** expected cumulative uptake against actual, with the gap labelled in kg/ha and the limiting nutrient named on the largest gap.
- **Fertilize planner:** product cards with kg of product and kg of N, P and K; the rate is bounded and defaults to the rate that closes the limiting gauge; each gauge shows its expected move with an estimate tag and the cost sits beside Confirm.
- **Primary flow:** Office -> Crops -> field -> Nutrition -> read the limiting gauge -> "Feed this field" -> product -> rate defaulted -> preview (units, cost, N 62% -> 78% est., pH note) -> Confirm -> receipt with the same lines.
- **Receipt:** "MAP 60 kg on Home: +6 N, +14 P. P sufficiency 62% -> 78% (est.). pH 5.8 unchanged. Cost $48."
- **Harvest export card:** grain removed, residue removed and the nutrient units in each, reconciled in the recap ledger against applied and remaining pools.
- **Progressive disclosure:** N gauge and one application first; P, K and pH after the first soil report; the demand chart and uptake line at the first reproductive stage; the export ledger after the first harvest.

## Data and server needs

- Project the demand curve, cumulative demand and projected uptake per field and stage from `crop-nutrients.ts:191-304`; a bounded per-stage series is enough.
- Read `relativeThermalTime` (already published, `observe-alerts.ts:3629-3630`) and type it on `NutrientAdviceView`.
- Itemize fertilizer product composition on the product option detail (`action-catalog.ts:221-229` feeds the picker from the catalog).
- Publish harvest nutrient export (grain and residue) from settlement so the recap can reconcile it.
- Keep pH band and sufficiency status as engine values; the UI must not compute a deficient/adequate word from a UI threshold.

## Accessibility

- Keyboard path: Office -> Crops -> field -> Nutrition -> gauge -> Feed this field -> product -> rate -> Confirm.
- Each gauge's accessible name is "nitrogen sufficiency 62 percent, adequate" and the limiting one adds "limiting"; the "you are here" stage marker is text, not a dot.
- Units are always `kg N/ha`, `kg P/ha`, `kg K/ha`; pH is labelled unitless; counts use tabular figures.
- At 360 px the three gauges stack with the limiting nutrient first, the demand chart scrolls vertically only, and product cards are 44 px targets.
- Reduced motion: the uptake line draws instantly; count-ups snap to the final value.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need nutrients and that pH affects availability.
- **Likely misconception:** that one big application at planting covers the season. The stage demand chart shows demand peaking mid-season while the pool falls.
- **First success:** catching a limiting nutrient with an application before the uptake gap opens.
- **Teaching order:** pools -> sufficiency -> pH -> product conversion -> stage demand -> uptake -> export.
- **Safe practice:** Practice mode; applications are previewed, and over-application shows the excess band without a hidden penalty.

## Usability risks

- **The player chases the biggest gauge** - prevention: the limiting nutrient is named and the others are labelled ample or excess; recovery: the yield attribution names the actual cap.
- **pH is ignored** - prevention: the pH card names the nutrient it limits whenever it limits; recovery: the lime order is one click away.
- **Product units are confused with product weight** - prevention: the product card shows kg of product and kg of N-P-K; recovery: the journal repeats the nutrient units, not the bag weight.
- **Trust risk: sufficiency and yield projections look exact** - prevention: they carry an estimate tag and the measured pool they use; recovery: the recap reconciles projected and settled yield.
- **An unpublished uptake value read as zero uptake** - prevention: the chart keeps the demand curve and says "actual uptake not published for this stage"; recovery: the next published stage fills the line.

## Emotional experience and pacing

- **Before:** attention - the crop is growing and the gauges are moving.
- **During:** a satisfying puzzle while matching product, rate and stage.
- **After:** either the relief of an adequate gauge at the right stage, or a useful lesson from a gap.
- **Peak and ending:** the peak is the demand chart and the uptake line converging at the reproductive stage; the ending is the export ledger. Remove the sense that nutrients are a slot machine: every gauge has a cause.

## Juice and feedback moments

- **Uptake line advances** (level 2): the filled area grows to the stage marker and the limiting gauge ticks; reduced motion: final line and gauge; sound: none.
- **Application settles** (level 2): the three gauges move to their new values and the planner preview collapses into the receipt; reduced motion: final gauges; sound: one spreader pass, opt-in.
- **pH response returns** (level 3): the pH band marker slides into the availability zone and the phosphorus note clears; reduced motion: final marker; sound: a soft lime spread, opt-in.

## Open questions

- Are three gauges readable at once, or should only the limiting nutrient lead with the others collapsed?
- Should the demand curve be shown in thermal time units or in growth stages for students?
- How much of the export ledger belongs in the guided flow versus the recap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] N, P, K pools and pH are visible before an application.
- [ ] A product's nutrient units are itemized and visibly added to the pool.
- [ ] The stage demand curve and cumulative uptake are shown over thermal time.
- [ ] A limiting nutrient or pH factor is attributed to the growth or yield cap.
- [ ] Harvest export is reconciled against applied and remaining nutrients.
- [ ] Any uptake or sufficiency value the engine does not publish shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears on the Nutrition tab or planner; fields and products are named.
- [ ] Every nutrient figure names its element and unit (kg N/ha), pH is labelled unitless, and the rate is bounded and defaulted.
- [ ] The planner shows each gauge's expected move and the cost before Confirm, and the receipt keeps them after.
- [ ] The limiting nutrient is named in text, and an unpublished uptake value says so instead of showing zero.
- [ ] A test names the behaviour: the demand curve outruns the pool, the limiting gauge falls, and a timely application recovers it.

## Core dependencies (out of scope)

- Nutrient sufficiency, pH quality, uptake shapes, cumulative uptake and yield potential are engine systems; the UI displays their values.
- Fertilizer product composition and nutrient application remain engine authority.
- Harvest nutrient export and yield settlement remain engine authority.
