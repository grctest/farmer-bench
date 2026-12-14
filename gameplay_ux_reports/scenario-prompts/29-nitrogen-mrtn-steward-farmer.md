# Nitrogen-MRTN steward farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - N/P/K gauges with a target band, soil pH with a target, amendment slots and spray-label checks already live in the Crop inputs card, and manure has a dedicated desk with a spread wizard, but there is no Nitrogen desk, no MRTN band readout, no credit stack, no timing card, no uptake curve and no mass balance.

## What the prompt asks for

- Read the soil honestly: N, P and K pools, nitrate versus total N, pH, lime status, and the history that earns credits.
- Choose a rate with reasons: a corn MRTN band after soybean versus after corn, soybean guidance, alfalfa or rye adjustments, and which credits were reported versus actually subtracted.
- Apply precisely: product, rate, acres, nutrient-basis conversion and inventory consumption shown.
- Respect timing: fall anhydrous blocked by soil temperature, wet-spring retention, split-N efficiency and top-dress cutoffs.
- Follow the uptake: beta-shaped demand, quality and protein response, and harvest export capped by the pools that exist.
- Avoid double credit: compare a manure credit with the MRTN readout before stacking them.
- Close the year with a nutrient mass balance that reconciles applied, taken up, exported, mineralized, denitrified and leached.
- A Nitrogen desk with a field N card, credit stack, timing card, application ticket, uptake curve and harvest export receipt.
- Suggestion cards when a test is pending or a timing window closes; journal and inbox lines for every application.
- Manual parity through soil test, read MRTN, order fertilizer, fertilise, lime, manure and harvest with field and product pickers.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field N card (pools, nitrate vs total N, pH, lime, OM, last crop, history) | partial | partial | no | `crop-desk.tsx:350-409` N/P/K gauges with target band, pH gauge and target, amendment slots and label checks; `field-desk.tsx:85-95` groups "Nutrients" hints; no nitrate-vs-total split, OM, lime need or credit history |
| Credit stack with source date and reported/subtracted state | no | no | no | No component reads a credit list; `input-plan.ts:120-255` models only a single band per nutrient |
| MRTN band guidance | no | partial | no | `get_corn_mrtn_n_rate_band` is a real tool (`lifecycle-chains.ts:124`); catalog bands exist (`provisional.ts:136-146`, `source-register.ts:209-238`); no dashboard readout, no glossary entry |
| Soybean / alfalfa / rye guidance | no | partial | no | No guidance card; only the raw action form would expose the tool |
| Timing card (fall anhydrous, wet spring, split N, top-dress cutoff) | no | partial | no | `hints.ts:7-8` gives one generic fertilize hint; no timing surface reads soil temperature or windows |
| Application ticket (product, analysis, lb N/ac, acres, total, inventory, cash, machine, operator) | partial | partial | no | `fertilize` in the action catalog (`action-catalog.ts:97-101`); `settlement-preview.ts:148-198` can itemize settlement keys, but no N-specific ticket exists |
| Uptake curve with today's stage | no | no | no | No uptake model or curve in `crop-plan.ts` or any component |
| Harvest export receipt (yield, lb N removed, credits returned, pools left) | partial | partial | no | `harvest` action (`action-catalog.ts:135-139`); `season-recap.tsx:100-115` has generic money rows; no N export receipt |
| Balance table with mass-balance check | no | no | no | No balance view anywhere |
| Manure credit compared with the MRTN readout | partial | partial | no | `manure-spread-wizard.tsx:32-120`; `manure-plan.ts:154-180` nutrient preview and `181-221` setbacks/window; no MRTN comparison |
| Timing and setback warnings | partial | partial | no | `manure-plan.ts:209-221` snow/frozen ground; `spreadWindow` has no N timing; `suggestions.ts` has no N card |
| Units explicit (lb/ac vs kg/ha, one toggle) | no | partial | no | `crop-desk.tsx:363,392,498` render nutrient and pH gauges with `unit=""`; `manure-plan.ts:160-179` prints "per unit" with no unit; no unit toggle |
| Journal/inbox for applications with a plain code | partial | partial | no | Local journal (`language.ts:117-153`); `language.ts:3-30` has no nitrogen, timing or inventory code |
| AI nitrogen view with rejected calls | no | no | partial | `AIScreen.tsx:98-101` log/timeline only |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Nitrogen desk or tab: `office-dialog.tsx:192-215` registers Fields, Crops, Manure, Water, Pests and others, but the N story is split across Crop inputs and the Manure desk with no home.
- `input-plan.ts:204-255` collapses every N-like key into one `n` value (`input-plan.ts:93-104` matches nitrate, ammonium and nitrogen alike), so nitrate N and total N can never be shown separately.
- The MRTN tool and its catalog bands are invisible in the dashboard; `glossary.ts` has no MRTN, credit, immobilization, denitrification or export entry.
- No credit stack exists, so the prompt's central lesson - each credit subtracted exactly once, with its source date - cannot be taught or checked.
- The application form is the generic schema form; there is no ticket that shows nutrient analysis, lb N/ac, total lb, inventory consumed, cash, operator and machine together.
- No timing surface reads soil temperature for fall anhydrous, and no top-dress cutoff is shown; the only N-aware warning is the generic fertilize hint (`hints.ts:7-8`).
- There is no uptake curve, no harvest export receipt and no balance table, so the season cannot close its nitrogen loop.
- `crop-desk.tsx:363` prints N/P/K gauge values with an empty unit string, and `manure-plan.ts:160-179` prints nutrient previews as "per unit" - the exact ambiguity the prompt forbids.
- Manure nutrients are previewed (`manure-spread-wizard.tsx:57-68`) but never compared with the MRTN band, so the double-credit risk is neither shown nor prevented.
- `suggestions.ts:102-333` has no "test pending" or "timing window closing" card.

## Proposed UX

- **Nitrogen desk** (Office tab "Nitrogen") with a persistent header: per selected field - nitrate N, total N, P, K, pH, lime need, last crop, and a credit total chip. Tabs: Field, Timing, Apply, Balance.
- **Field N card:** two separate N rows, "Nitrate N 18 lb/ac" and "Total N 46 lb/ac", each with a unit; P/K as gauges against the published band; pH with target and a lime-need sentence; a history strip of last crops with the credit each earned.
- **Credit stack:** one row per credit (previous soybean, alfalfa, manure, soil-test nitrate) with source date, an amount, a `reported` or `subtracted` chip, and a single "credits applied once" total. When a manure credit is selected, the MRTN readout appears beside it with "stacking these would double-count X lb/ac".
- **Guidance card:** the MRTN band as a range with a recommended point, "after soybean" vs "after corn" as two named rows, a soybean guidance card, and an honest "final credited rate unavailable" state with the manual path.
- **Timing card:** four rows - fall anhydrous (allowed/blocked with soil temperature), wet-spring retention, split-N windows, top-dress cutoff - each with a status word, the reason and the next window.
- **Application ticket:** product, analysis, lb N/ac, acres, total lb, inventory consumed, cash, operator and machine; an "over the band" warning that allows a deliberate choice; confirm only after the ticket.
- **Uptake curve:** the beta shape with today's stage marked and a text summary per stage, plus a table toggle.
- **Harvest export receipt:** yield, lb N removed, credits returned and pools left, compared with the plan ("planned 148 lb/ac, removed 131").
- **Balance table:** inputs, outputs and losses, with a plain "checks / does not check" line.
- **Empty state:** "No nitrogen plan yet. Take a soil test, then read the band for this field." with two numbered actions.

## Data and server needs

- Publish a typed `NitrogenDeskView` (none exists in `protocol.ts`): nitrate N, total N, P, K, pH, lime need, OM, last crop, target band and the source of each value.
- Publish the credit stack with `source`, `date`, `amountLb`, `state: reported|subtracted`, and the MRTN band with its low/high/point and the rotation it assumes.
- Project timing windows (fall anhydrous, split N, top-dress cutoff) with `open`, `reason` and `nextWindowDay` from the engine, never re-derived in the UI.
- Project the application ticket fields from the dry-run result (product analysis, lb N/ac, acres, total, inventory, cash) and the harvest export from settlement.
- Publish the mass-balance rows (applied, uptake, export, mineralized, denitrified, leached) and the engine's own check line.
- Add a unit system field (lb/ac or kg/ha) to the session or UI state, and print the unit on every nutrient value including `crop-desk.tsx:363` and `manure-plan.ts:160-179`.
- Add nitrogen codes to `language.ts` (timing blocked, inventory short, band exceeded).

## Accessibility

- Keyboard path: map -> field -> Nitrogen desk -> tab -> dialog -> confirm, with focus trapped and restored.
- No colour-only sufficiency: low, optimum and high carry words and numbers, not only the gauge tone (`crop-desk.tsx:370-385`).
- Units on every number, one unit system at a time, with a one-time toggle and a conversion tooltip.
- The uptake curve has a text summary at each stage and a table toggle; the balance table is readable line by line.
- Reduced motion removes the curve draw; the final point appears.
- 8th-grade copy; MRTN, credit, immobilization, denitrification and export get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need nitrogen and that fertilizer costs money.
- **Likely misconception:** that more nitrogen means more yield, or that a credit is applied automatically. The band and the credit stack correct both: the rate is a recommendation and each credit must be visibly subtracted once.
- **First success:** applying a rate that includes a credit and seeing the cost fall with no yield drop.
- **Teaching order:** read the card, test, read the band, apply, respect timing, follow uptake, harvest, balance.
- **Safe practice:** practice mode with one field; a rate can be changed before the work order activates, and the balance shows what would have happened.

## Usability risks

- **The band is read as a target** - prevention: the card says "recommended range", not "goal", and shows the cost of exceeding it; recovery: the ticket explains the yield assumption.
- **A credit is double-counted** - prevention: the credit stack shows one source and one subtraction, and a manure credit is compared with the MRTN readout; recovery: the balance shows the double entry.
- **lb/ac and kg/ha are mixed up** - prevention: one unit system with the unit printed on every number; recovery: a toggle and a conversion tooltip.
- **Trust risk - the final credited rate is assumed to be the band midpoint** - prevention: show the builder's final rate when published, otherwise "unavailable"; recovery: the soil report and extension table path.

## Emotional experience and pacing

- **Before:** curiosity about what the field actually needs.
- **During:** precision - small decisions with real cost and real consequences.
- **After:** vindication at harvest, or a lesson if the pools were overdrawn.
- **Peak and ending:** the peak is the harvest receipt matching the plan; the ending is the balance table closing. Remove the anxiety of invisible chemistry: every loss term has a name and a number.

## Juice and feedback moments

- **Soil test returns** (level 1): the pending chip turns into values and the credit stack updates; reduced motion: final values; sound: none.
- **Application completes** (level 2): the pool and the cost lines settle together; reduced motion: final numbers; sound: a soft spreader pass, opt-in.
- **Harvest export receipt** (level 3): the yield and lb N removed count to their values, then the remaining pools; reduced motion: final receipt; sound: a short combine wind-down, opt-in.
- **Timing block** (level 1): the apply button turns to "blocked - next window 3 days" with a reason; reduced motion: static; sound: none.

## Open questions

- How much soil chemistry is teachable before the desk overwhelms a student?
- Should the game ever reveal the hidden N pools, or only the test-derived estimates?
- Is a mass balance the best end-of-year proof, or is the harvest receipt enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each credit is listed with its source and subtracted at most once.
- [ ] Nitrate N and total N are shown separately.
- [ ] A timing block is explained and offers the next valid window.
- [ ] Units are explicit on every number, with no mixed lb/ac and kg/ha.
- [ ] Harvest export is capped by the available pools and appears in the balance.
- [ ] A manure credit is compared with the MRTN readout before stacking.
- [ ] When guidance or the final credited rate is not published, the UI says "unavailable" instead of guessing.

## Core dependencies (out of scope)

- MRTN bands, legume credits, immobilization and recommendation math are engine models; the UI displays their published output.
- Uptake shapes, mineralization, denitrification and leaching are engine rules; the UI shows the resulting balance.
- Soil-test timing, validity and nitrate credit are engine rules; the UI shows pending and available states.
- Fertilizer product analysis, inventory and application settlement are engine and catalog authority; the UI shows the ticket.
- Harvest export settlement and crop quality are engine authority; the UI reconciles the receipt.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Nitrogen desk or tab: `office-dialog.tsx:192-215` registers Fields, Crops, Manure, Water, Pests and others, but the N story is split across Crop inputs and the Manure desk with no home.
  - `input-plan.ts:204-255` collapses every N-like key into one `n` value (`input-plan.ts:93-104` matches nitrate, ammonium and nitrogen alike), so nitrate N and total N can never be shown separately.
  - The MRTN tool and its catalog bands are invisible in the dashboard; `glossary.ts` has no MRTN, credit, immobilization, denitrification or export entry.
  - No credit stack exists, so the prompt's central lesson - each credit subtracted exactly once, with its source date - cannot be taught or checked.
  - The application form is the generic schema form; there is no ticket that shows nutrient analysis, lb N/ac, total lb, inventory consumed, cash, operator and machine together.
  - No timing surface reads soil temperature for fall anhydrous, and no top-dress cutoff is shown; the only N-aware warning is the generic fertilize hint (`hints.ts:7-8`).
  - There is no uptake curve, no harvest export receipt and no balance table, so the season cannot close its nitrogen loop.
  - `crop-desk.tsx:363` prints N/P/K gauge values with an empty unit string, and `manure-plan.ts:160-179` prints nutrient previews as "per unit" - the exact ambiguity the prompt forbids.
  - Manure nutrients are previewed (`manure-spread-wizard.tsx:57-68`) but never compared with the MRTN band, so the double-credit risk is neither shown nor prevented.
  - `suggestions.ts:102-333` has no "test pending" or "timing window closing" card.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
