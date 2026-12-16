# Corn - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/01-corn.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk already carries stress and risk chips, stand and replant, rotation history, harvest readiness with labelled moisture, bins, alert-based loss explanations, a variety table and a labelled sale estimate, but the planting-window card, stage ribbon, tassel-stress card, harvest-window card and bin heat/aeration controls that carry the prompt's causal story are missing, and several published readings are unread.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/01-corn.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 241 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A late planting shows frost risk and the date factor before commit | gap holds | gap: C-02/C-05 - the plant form has no date control at all: no frost band and no date factor before commit; the calibrated window prices late tiers at 0.5%/day (131-140) and 1.5%/day (141+) but early planting is unpriced, and the tiers are only counted on the Needs-you board [assertion: Error: expect(locator).toBeVisible() failed] |
| Water and N stress at tassel are visible before yield is lost | gap holds | gap: there is no R1/tassel card, no Ky diagnostic and no 30 °C heat note; water and N are generic field chips, not flowering-stage stress. The engine already carries Ky 1.3 overall and 1.5 at VT_R1 (verification #9) [assertion: Error: expect(locator).toBeVisible() failed] |
| A wet lot shows moisture, heat and spoilage before the sale, not only after | gap holds | gap: C-01 - the bin strip shows no mycotoxin risk index and no spoilage to date, has no heat trend, and offers no Dry or Aerate controls; a missing moisture renders nothing instead of "not measured", and unharvested carryover is never priced [assertion: Error: expect(locator).toBeVisible() failed] |
| Every outlet consumes the same grade, moisture and mycotoxin truth | gap holds | gap: the grain sale gate has no mycotoxin row and no per-outlet view; contract, PHI, traceability, moisture, sample grade and buyer test are built engine-side but not shown together, even though settledLotPriceCents is the one pricing authority (verification #12) [assertion: Error: expect(locator).toBeVisible() failed] |
| A recovery is charged once and leaves residual damage on the record | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('AMENDMENTS') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('AMENDMENTS') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-004/consequences-crops-01-corn-4856e-idual-damage-on-the-record-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-004/consequences-crops-01-corn-4856e-idual-damage-on-the-record-/error-context.md) |
| Weed seedbank, compaction and the continuous-corn penalty survive the year boundary | gap holds | gap: C-01/C-04 - rotation history is current-run only; the weed seedbank is a hidden raw value, unharvested corn never carries over into the fitness of the next crop, and the continuous-corn penalty (5/10/15% at 2/3/4+ seasons) can be dodged by not harvesting [assertion: Error: expect(locator).toBeVisible() failed] |
| Hybrid, field, header, lot and outlet are pickers; no seed SKU, lot id or outlet id is… | gap holds | gap: no hybrid picker exists - variety is a free-text input, and machine options print raw ids like (planter_8row); seed lots on the desk are labelled by SKU (seed-corn) [assertion: Error: expect(locator).toBeVisible() failed] |
| Plant date is bounded to the window with the optimum marked and the date factor shown… | gap holds | gap: C-02 - the plant form has no date field, so there is no bounded date, no Apr 25-May 20 optimum marker and no date factor; the window only appears in the season wizard and the harvest window (Sep 20-Nov 10) is a warning rather than a gate [assertion: Error: expect(locator).toBeVisible() failed] |
| Drying target moisture is bounded and defaults to the safe-storage line; the drying… | gap holds | gap: there is no drying control and no drying receipt - bins have no Dry action, target-moisture default or shrink line; the delay penalty after maturity (0.3%/day plus the shatter curve, verification #5) is also unshown [assertion: Error: expect(locator).toBeVisible() failed] |
| The sale preview shows bushels, price, moisture discount, dockage and cash after;… | gap holds | gap: the Crops desk has no sale preview with bushels, price, moisture discount, dockage and cash after, and no settled stamp exists anywhere; the estimate ladder is shown without the settlement that replaces it [assertion: Error: expect(locator).toBeVisible() failed] |
| The field page and bin table at 360 px have no horizontal overflow; axe is… | gap holds | gap: there is no corn sale dialog on the Crops desk to open; only the generic plant form exists [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A recovery is charged once and leaves residual damage on the record` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('AMENDMENTS') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('AMENDMENTS') resolved to 2 elements:.



### Notes

- The recovery test failed before its gap marker: the `AMENDMENTS` region is absent from the farm office dialog.
- `A recovery is charged once and leaves residual damage on the record`: the `AMENDMENTS` text locator hits a strict mode violation with 2 matches - a paragraph `Nutrients, amendments, seed, and spray labels rep…` and the heading `Amendments` (`getByRole('heading', { name: 'Amendments' })`).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: field id, stand GDD and stage, plant date against the Apr 25-May 20 optimum, soil moisture, compaction, weed seedbank, N sufficiency, seed and fertiliser stock, queued work and opening NAV in one place.
- Trigger: name the omission in the player's words - planted past the window, frost at V6-VT, no spray at high leaf wetness, no harvest by Nov 10, or a wet lot binned warm.
- Immediate damage: the first persisted change - a failed or thinned stand, infection pressure, compacted ground, or a lot with moisture, grade and dockage.
- Delayed degradation: planting-date loss, frost, crusting, hail and green-snap, water and N stress at tassel, shatter and lodging, and wet-holding shrink under visible bounds.
- Spread: pressure to the next field, the shared combine and crew, the common bin, the buyer and next year's continuous-corn penalty.
- Persistence: a thin stand, compaction, weed seedbank, pathogen pressure, a wet lot and a receivable survive the year boundary.
- Observation: cause, severity, field and lot ids, deadline and the enabling action while the loss is still reversible.
- Recovery: replant, spray, drying, aeration and disposal priced honestly, charged once, residual damage kept.
- Refusal and valuation: every outlet consumes the same grade, moisture and mycotoxin truth, including contract fallback.
- Settlement: seed, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,425, stand, soil moisture, N, weeds, compaction | partial | partial | no | Stress chips `crop-plan.ts:71-174`; risk strip `crop-plan.ts:201-433`; stand card `field-stand-card.tsx:438`; N planner `crop-desk.tsx:1245`; GDD is only a percent `crop-plan.ts:111-119` |
| Planting card: window, optimum, soil-temp gate, frost outlook, date factor | partial | partial | no | Window and optimum in the season wizard `season-plan.ts:106-126`; soil-temp gauge `season-plan.ts:134-150`; late tiers only counted `farm-desk.tsx:96-112` |
| Tassel card: water-stress band at R1 with Ky, N top-dress, heat note | partial | partial | no | Soil-water gauge `crop-plan.ts:133-147`; N planner MRTN `crop-desk.tsx:1324-1334`; no R1 card, no Ky, no 30 °C note |
| Harvest card: moisture, shatter and lodging risk, Sep 20-Nov 10 window | partial | partial | no | Harvest readiness `crop-plan.ts:743-914`; moisture gauge `crop-desk.tsx:2080-2118`; no window or shatter/lodging |
| Grain bin page: moisture, safe line, mycotoxin risk, heat, days held, spoilage | partial | partial | no | Bins strip `crop-plan.ts:963-988`, `crop-desk.tsx:2187-2235`; Storage desk `storage-desk.tsx:252-312`; mycotoxin index is on the sale lot only `protocol.ts:1079` |
| Sale gate: 460¢/bu, grade, moisture discount, refusal codes, release action | partial | partial | yes | Estimate rows `sale-estimate.ts:35-143`; ordered gate `sale-estimate.ts:188-298`; `SaleGateBanner` in `grain-sale-wizard.tsx:156-163`; no mycotoxin row |
| Stage ribbon V6-VT-R1-R6 | no | no | no | `growthBand` maps stages but is used only on the farm map tile `farm-board.tsx:104-118` |
| History tab: every event with its cause and magnitude | partial | partial | no | Rotation timeline seasons only `crop-desk.tsx:1920-2040`; session History desk `history-desk.tsx:792` |
| Warnings name the cause, severity and next action | partial | partial | partial | Loss explanations from alerts `crop-plan.ts:928-952`; Needs-you board `farm-desk.tsx:40-160`; journal delta is cash and counts only `feedback.ts:13-21` |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate prop on the moisture gauge `crop-desk.tsx:2083-2092`; sale wizard's "Estimate only" note `grain-sale-wizard.tsx:152-155`; no "settled" stamp |
| Missing is not zero | partial | partial | no | `harvestReadiness` says "not published" in words `crop-plan.ts:884-894`; an absent moisture in the bin strip renders nothing `crop-desk.tsx:2203-2208` |
| Year-boundary persistence visible | partial | partial | no | Prior seasons `crop-plan.ts:1018-1087`; continuous-corn note `crop-plan.ts:521-522`; weed seedbank raw stays hidden `crop-plan.ts:289-310` |

## Gaps

- No planting-window card on the field page: `plantingWindows` is read only by the season wizard (`season-plan.ts:106-126`), and the engine's late-planting tiers with `lossPerDay` and `replantTool` (`observe.ts:2092-2100`) are only counted as "N late-planting tiers" in the Needs-you board (`farm-desk.tsx:96-112`).
- No stage ribbon: `growthProgress` exists (`growth-stage.ts:55-66`) and renders only in the farm-map tile (`farm-board.tsx:104-118`); the field page shows the stage as a chip inside a seven-chip cap (`crop-plan.ts:65`, `crop-plan.ts:166-173`).
- No tassel card: the catalog marks corn's water-sensitivity peak as tassel (`corn_early.json:52`) and `crop-nutrients.ts:86` penalises corn at VT when N is short, but the field page has no R1-specific surface, no Ky diagnostic and no heat note.
- Harvest readiness has no harvest window or required horizon, and no shatter or lodging risk (`crop-plan.ts:743-914`).
- The bin strip shows moisture, holding-window and silo-heating flags (`crop-plan.ts:963-988`) but not the mycotoxin risk index the sale lot publishes (`protocol.ts:1079`), and no spoilage-to-date.
- The grain sale gate has no mycotoxin block row: `grainSaleGate` builds contract, PHI, traceability, moisture, sample grade and buyer test (`sale-estimate.ts:193-294`), so a mycotoxin refusal arrives only from the outlet.
- N sufficiency has no target: the planner shows uptake fraction and MRTN (`crop-desk.tsx:1291-1300`) but never the 148 lb/ac reference the prompt uses.
- The variety table is read-only (`crop-desk.tsx:1078-1180`) while the plant form's variety is a free-text optional input (`action-fields.ts:521-524`); nothing links the two.
- No per-field event history with cause and magnitude; the rotation timeline lists seasons and yield only (`crop-desk.tsx:1920-2040`).
- The field-page GDD is a percentage, not accrued GDD against the 1,425 target (`crop-plan.ts:111-119`).
- A missing bin moisture renders as nothing rather than "not measured" (`crop-desk.tsx:2203-2208`).

## Proposed UX

- **Entry:** Crops desk -> field card -> Field page (the existing active-field panel `crop-desk.tsx:1542-1600`), keeping the catalog and inputs cards below it.
- **Field header:** crop badge, stage ribbon `V6 · VT · R1 · R6` with GDD markers, current stage highlighted, `GDD 780 / 1,425`, stand `0.94 of 0.955`, and one alert chip row (frost, water, N, weeds, compaction).
- **Planting card:** a date band with the Apr 15-Jun 5 window, the Apr 25-May 20 optimum shaded, today marked, the soil-temperature gate, the frost outlook band and the projected yield factor as an estimate. Past the optimum, one line per late tier: "9 days late · -2%/day · replant now or accept the thinner stand", with the replant action.
- **Tassel card (appears at R1):** water-stress band with the Ky factor and what it multiplies, a heat note against 30 °C, and a Side-dress N button carrying the MRTN rate and cost.
- **Harvest card:** the existing moisture gauge (safe storage, market, severe gate), plus shatter and lodging risk chips and the Sep 20-Nov 10 window with days left and the required harvest horizon.
- **Bin card:** per lot - moisture, safe line, heat risk, mycotoxin risk index, days held, spoilage to date - with Dry and Aerate buttons that prefill `manage_storage`.
- **Sale gate:** add Mycotoxin and Continuous-corn rows to the ordered gate; keep the estimate ladder and add a "settled" stamp when the engine ticket lands.
- **Primary flow:** field page -> planting card shows a late date and the tier loss -> replant or accept -> tassel card shows water stress -> irrigate -> harvest card shows moisture above the market band -> dry in the bin card -> sale gate prices the moisture discount -> the ticket settles once.
- **Empty state:** "No corn field yet. Plant corn from the Crops desk; you need seed and a prepared field."

## Data and server needs

- Project the stand's planting day and the crop's late-planting tiers, date factor and frost band (`observe.ts:2092-2100`) into the field block beside `gddFraction`.
- Publish the phenology stage code (V6/VT/R1/R6) or a numeric stage index so the ribbon is engine truth, not a client regex (`growth-stage.ts:20-53`).
- Expose the flowering water-stress diagnostic (the Ky factor) and the heat threshold from the engine.
- Add harvest window days, shatter and lodging risk to the field harvest block (`observe-views.ts:3060-3120`).
- Carry the mycotoxin risk index into the bin projection and a mycotoxin row in `grainSaleGate` (`sale-estimate.ts:188-298`).
- Publish the N target reference and the continuous-corn penalty factor from the rotation verdict (`crop-plan.ts:1052-1074`).

## Accessibility

- Keyboard path: Crops desk -> field button -> card tabs -> action -> confirm; the field selector is already a button with `aria-pressed` (`crop-desk.tsx:1815-1822`).
- The stage ribbon needs a text alternative (`Stage R1, tassel, day 84`) and must not rely on colour alone; the chip tones already pair words with colour (`crop-desk.tsx:170-216`).
- Estimates stay visually distinct from settled values and always carry a text label, not only a dotted style (`crop-desk.tsx:2083-2118`).
- Numbers in bu/ac, GDD, %, lb/ac, ¢/bu and bu, tabular and unit-labelled.
- Reduced motion freezes the ribbon and gauge animations; no flashing on a frost or bin-heat event.
- At 360 px the ribbon scrolls as labelled segments, the bin table stacks, and Plant and Harvest are 44 px targets.
- Axe clean on the field page with the planting and sale dialogs open; "Sell lot" includes the bushels it will sell.

## Player mental model and learnability

- **Prerequisites:** corn needs heat, water, nitrogen and a harvest before frost; grain above safe moisture spoils.
- **Likely misconception:** "a green field is a healthy field." The field card must separate canopy colour from stand, water and N stress so the invisible limits are visible.
- **First success:** planting inside the optimum window and watching the stand come up clean.
- **Teaching order:** plant window -> scout and spray -> tassel water and N -> harvest moisture -> drying and storage -> sale and refusal -> continuous-corn legacy.
- **Safe practice:** practice mode with a fixed seed; planting and spraying are previewed, and a bad lot can be fed or disposed instead of sold.

## Usability risks

- **A late planting looks fine until frost** - prevention: the planting card shows the date factor and the frost band before commit; recovery: replant or accept, both priced.
- **Wet grain is binned as if dry** - prevention: the bin entry check reads the safe-storage line and shows the gap; recovery: dry or aerate and keep the spoiled share visible.
- **A mycotoxin refusal is read as a UI bug** - prevention: the sale gate names the test, the threshold and the release path; recovery: the history tab shows the lot's chain.
- **Trust risk: a projected yield is trusted as final** - prevention: estimates carry a label and distinct style; recovery: the settled value replaces it with a visible "settled" stamp.
- **A bin at unknown moisture is treated as dry** - prevention: "not measured" is distinct from a low reading and the entry check blocks without one; recovery: measure, then dry or aerate.
- **A date past the optimum is accepted without a visible cost** - prevention: the date control marks the optimum and shows the factor at the chosen date; recovery: the preview prices the loss.

## Emotional experience and pacing

- **Before:** ownership and quiet optimism - the field is an investment.
- **During:** attention at tassel and harvest, with a knot when the forecast turns.
- **After:** relief for a clean lot, sober acceptance for a discounted one.
- **Peak and ending:** the peak is the settled harvest ticket; the ending is the December bin review. Remove shame without removing weight - the UI teaches, it does not scold.

## Juice and feedback moments

- **Stand emerges** (level 2): rows fill in over a beat with the stand fraction counting to the settled value; reduced motion: final rows; sound: soft rustle, opt-in.
- **Harvest ticket settles** (level 3): bushels, moisture discount and grade land on one ticket; reduced motion: final ticket; sound: a short mechanical thrum, opt-in.
- **Bin heat warning** (level 2): a calm amber card with the moisture gap and the aeration action; reduced motion: static card; sound: one low note, opt-in.
- **Stage passes VT** (level 2): the ribbon advances one segment and the tassel card unfolds; reduced motion: instant; sound: none.

## Open questions

- How much of the yield-factor math should a student see before it becomes a spreadsheet?
- Should a refused lot stay in the bin view or move to a dedicated problem-lot queue?
- Does the continuous-corn penalty teach rotation better as a next-season forecast or as a settled bill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A late planting shows frost risk and the date factor before commit.
- [ ] Water and N stress at tassel are visible before yield is lost.
- [ ] A wet lot shows moisture, heat and spoilage before the sale, not only after.
- [ ] Every outlet consumes the same grade, moisture and mycotoxin truth.
- [ ] A recovery is charged once and leaves residual damage on the record.
- [ ] Weed seedbank, compaction and the continuous-corn penalty survive the year boundary.
- [ ] Hybrid, field, header, lot and outlet are pickers; no seed SKU, lot id or outlet id is typed or shown as a label.
- [ ] Plant date is bounded to the window with the optimum marked and the factor shown before commit.
- [ ] Drying target moisture is bounded and defaults to the safe-storage line; the receipt shows points removed and shrink.
- [ ] The sale preview shows bushels, price, moisture discount, dockage and cash after; estimates are labelled and settled values stamped.
- [ ] The field page and bin table at 360 px have no horizontal overflow; axe is serious/critical clean with the planting and sale dialogs open.

## Core dependencies (out of scope)

- The GDD, stress, frost and disease models are engine calibration; the UI displays them and never recomputes them.
- Moisture discounts, grade bands and mycotoxin thresholds are catalog and engine truth.
- Settlement, bin spoilage and NAV are engine settlement; the UI reconciles the ticket but never mints a price.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
