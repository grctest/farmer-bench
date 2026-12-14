# Drought well-capacity irrigation supply - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk and irrigation wizard give a real pass flow with volume, energy and cost estimates against the season limit, but the drought-discounted well capacity, severity band, per-pass capacity check, clamp/refusal receipt and stage/priority readouts never reach the player.

## What the prompt asks for

- Make the drought visible as a supply curve: well capacity discounted by severity, pumping energy per megalitre and the annual limit left - three numbers that must not merge.
- Turn every irrigation order into a weighable decision: litres needed against litres available, which field, which stage, and the energy cost.
- Refuse honestly and usefully: a pass over capacity is refused with the shortfall and an enabling action - smaller depth, another source, or a field with a bigger well.
- Carry the refusal into yield: a field left dry shows the stress and the yield consequence, attributed rather than averaged away.
- Show the right as a ledger: priority year, seniority, curtailment risk and remaining volume, without pretending the well can be argued upward.
- Accessibility: keyboard path, capacity/limit/energy as text plus bars, the drought band as a word not just amber, consistent mm/ML/LPM/kWh/cents, reduced motion, one-time tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card: right, limit used/left, well capacity, drought band, energy | partial | partial | no | Season gauge and limit line from records (`water-desk.tsx:487-515`, `water-plan.ts:173-232`); well gauge reads `fieldBudgets.wellCapacityLpm` (`water-desk.tsx:331-346`) but `projectFieldBlocks` never publishes `waterBudget` (`observe-views.ts:2732-2840`, declared optional at `observe.ts:1166-1180`) |
| Drought severity band and capacity discount | no | no | no | `droughtBand` reads `pctOfNormal`/`drought` keys from field rows (`water-plan.ts:819-846`), which no projection writes; no "Severe - 75% of normal" copy exists |
| Well capacity in mm and LPM | partial | partial | no | `wellCapacityMm` exists in the engine (`water-rights.ts:286-308`); the desk shows LPM only when a source record carries it (`water-plan.ts:100-170`) |
| Per-pass litres needed vs available | no | no | no | Wizard estimates litres from mm x acres (`water-plan.ts:235-285`) but never compares with capacity; `checkIrrigationFeasibility` (`water-rights.ts:606-780`) is not called by the UI |
| Annual-limit check per pass | partial | partial | no | The wizard only checks `leftMl > 0` (`irrigation-pass-wizard.tsx:181-184`); the engine gate and remaining volume are in `water-rights.ts:643-780` |
| Energy cost preview | partial | partial | no | `irrigationEstimate` computes kWh and cents (`water-plan.ts:250-285`) from source tariff and `energyRate`; no drought explanation and no receipt match |
| Clamp or refusal receipt with shortfall | no | partial | no | Engine returns feasibility and clamps; the dashboard has no refusal card, only the generic tool result in the journal (`journal-panel.tsx:346-361`) |
| Enabling actions: reduce depth, another field, read rights | partial | partial | no | Wizard can change depth and field (`irrigation-pass-wizard.tsx:350-430`); no shortfall-driven suggestion and no rights link from the refusal |
| Field water row and peak-stage window | no | partial | no | `stageWindow` reads `irrigationWindowAdvice` (`water-plan.ts:287-350`) but the field row lacks it; `irrigationStageWeight` (`water-rights.ts:831-863`) is engine-only |
| Priority year, seniority, curtailment risk | partial | partial | no | `waterPriorityAdvisory` (`water-rights.ts:2076-2100`) is not projected; the rights card shows renewals and expiry (`water-desk.tsx:696-830`, `water-plan.ts:479-566`) |
| Season summary: delivered ML, energy, refusals, attribution | no | no | no | No component aggregates passes; the water desk shows today's energy only (`water-desk.tsx:235-268,535-544`) |
| Accessibility: band as word, units, reduced motion | partial | partial | no | Units appear in wizard labels (`irrigation-pass-wizard.tsx:290-320`); the drought gauge has no word band, and there is no band when data is absent |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The drought-discounted capacity is engine truth (`water-rights.ts:286-325`, `catalog/water.ts:60-100`) but the desk's well gauge depends on a `waterBudget` field that is never projected, so it never renders.
- The drought gauge is dead data: `droughtBand` (`water-plan.ts:819-846`) has no source on `context.fields`.
- The wizard never compares required litres with deliverable litres, so the clamp is a surprise at settlement instead of a preview (`irrigation-pass-wizard.tsx:235-345` versus `water-rights.ts:606-780`).
- The annual-limit check is a boolean `leftMl > 0`, not the per-pass gate with shortfall.
- No refusal card quotes intended versus applied ML, the capacity at the time, or the enabling action.
- Energy is shown as a raw estimate with no statement about whether drought raises it or whether the price is flat.
- Stage weight and the peak window are computed (`water-rights.ts:831-905`) but not shown, so the player cannot weigh where scarce water goes.
- Priority year, seniority and curtailment risk are absent from the rights card (`water-desk.tsx:696-830`).
- No season summary reconciles delivered ML, energy paid, refusals and harvest attribution.

## Proposed UX

- **Water card** with four separate rows: Right (annual limit used/left, bar), Well (LPM now, condition, capacity after the drought cut), Drought (a named band plus "well capacity 75% of normal"), Energy (kWh/ML and cents/kWh). Each row carries one line of "what this means".
- **Irrigation wizard receipt** in three blocks: "Field 2 needs 41 ML for 25 mm. Well delivers 31 ML today. 10 ML short." then the energy line and the annual-limit line, each with its own ok/short state.
- **Clamp notice** after settlement: "Your pass was reduced to 31 ML because of the drought-discounted well. 31 ML applied and charged."
- **Refusal card:** the reason in plain words, the drought band, and three buttons - Reduce depth, Choose another field, Read the rights.
- **Field water row:** rights, used ML, well capacity and a peak-stage chip ("flowering - peak water window, weight 1.3").
- **Season summary:** delivered ML, energy paid, refused or clamped passes, and the harvest attribution.
- **Empty state:** "No water right on this field yet. Acquire one from the Water desk to plan a pass."
- **Primary flow:** notice the drought on the Water card -> open the wizard -> pick field and depth -> read the shortfall -> reduce depth or switch field -> confirm with energy and limit -> see the applied depth and charge -> check the season summary.

## Data and server needs

- Project `fieldWaterBudgetView` (`water-rights.ts:2059-2140`) into the field row or a Water desk slice: `rightsMl`, `usedMl`, `remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, `lastIrrigationDay`, `windowAdvice`, `waterPriorityAdvisory`.
- Surface the severity band and its source from `droughtSeverityForState` (`water-rights.ts:310-325`) and `waterSourceDroughtAvailability` (`catalog/water.ts:60-82`), labelling the capacity an estimate derived from LPM x condition x severity.
- Call `checkIrrigationFeasibility` (`water-rights.ts:643-780`) from the preview and return `requiredMl`, `deliverableMl`, `shortfallMl`, clamp flag, energy cents and remaining limit.
- Return a refusal/clamp receipt from `irrigate_field` with intended and applied ML, the capacity at the time and the enabling action.
- Expose `irrigationStageWeight` and `irrigationWindowAdvice` (`water-rights.ts:831-905`) on the field row.
- Match the energy receipt to `irrigationEnergyKwh`/`irrigationEnergyCostCents` (`water-rights.ts:793-830`), and show a flat price honestly when drought does not raise it.
- Aggregate the season summary from irrigation events (delivered ML, energy, refusals) and the harvest attribution.

## Accessibility

- Units are consistent everywhere: mm for depth, ML for volume, LPM for flow, kWh and cents for energy, with tabular figures.
- The drought band is a word ("Severe") plus a gauge, never an amber colour alone; the capacity discount is written beside it.
- Keyboard path: Water card -> wizard -> preview -> confirm, with focus returning to the card.
- Reduced motion: the capacity bar snaps and the field moisture gauge settles without animation.
- One-time tooltips for "megalitre", "priority year" and "curtailment".

## Player mental model and learnability

- **Prerequisites:** plants need water, irrigation exists, and a water right is a permission.
- **Likely misconception:** "a valid right means the water will flow" - the right sets the annual limit, the well sets the flow, and the drought discounts the well.
- **First success:** the wizard says exactly how many megalitres short the pass is, then reducing the depth yields a clean pass.
- **Teaching order:** right -> limit -> well capacity -> drought discount -> energy -> stage timing -> yield.
- **Safe practice:** practice mode with a shallow pass on a low-value field; the clamp is visible and the energy cost small.

## Usability risks

- **The drought blamed on the right** - prevention: the card labels the discount "well capacity, due to drought" beside the untouched annual limit; recovery: the refusal card names the well.
- **Capacity mm confused with the annual limit ML** - prevention: separate rows with different units and a one-line meaning; recovery: the wizard shows both checks separately.
- **Trust risk: well capacity read as exact** - prevention: show it as derived from LPM x condition x severity, with inputs on expand; recovery: the rights panel lists the inputs.
- **A clamped pass mistaken for theft or a bug** - prevention: the notice quotes applied and intended volumes and the charge; recovery: the journal links to the drought notice.

## Emotional experience and pacing

- **Before:** dry worry - the crop is thirsty and the sky is empty.
- **During:** concentrated stewardship while allocating litres between fields.
- **After:** relief when the pass lands, or a fair frustration when it clamps - never confusion.
- **Peak and ending:** the peak is a well-timed pass saved at flowering; the ending is the season summary showing the drought's cost honestly. Remove helplessness: there is always a next valid move.

## Juice and feedback moments

- **Irrigation pass settles** (level 2): the field moisture gauge rises to the delivered depth and the energy cost posts; reduced motion: final gauge and cost; sound: soft water flow, opt-in.
- **Capacity clamp** (level 2): the wizard's needed bar stops at the well bar and the shortfall is labelled; reduced motion: static bars with the shortfall text; sound: one low note, opt-in.
- **Peak-window reminder** (level 1): the field row shows "flowering - peak water window" with the stage weight; reduced motion: static label; sound: none.

## Open questions

- Should the drought severity be a named band, a percentage, or both?
- Does the player understand well capacity better as flow (LPM) or as depth per day (mm)?
- When energy is not higher in drought, what honest copy explains the cost the player actually pays?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Water card shows drought severity, discounted well capacity and pumping energy before an order is planned.
- [ ] The wizard checks required litres against discounted capacity, the annual limit and the energy cost separately, each with its own state.
- [ ] A pass over capacity is refused or clamped with the shortfall and an enabling action, and the notice names the drought.
- [ ] Severity is derived from the active event, and the UI labels capacity an estimate derived from its inputs.
- [ ] The energy charged matches the receipt, and a mismatch would be visibly reconciled in the season summary.
- [ ] A field left dry in drought shows water stress and the yield consequence at harvest.

## Core dependencies (out of scope)

- Drought severity derivation, the 25% well-capacity discount, pumping efficiency and the 12 cents/kWh price are engine calibration (`water-rights.ts`, `catalog/water.ts`); the UI displays them.
- Feasibility and the annual-limit gate are engine authority; the UI renders the decision and its inputs.
- Where the engine does not raise pumping energy in drought, the UI shows the flat price honestly rather than implying a surcharge.
- Yield loss from water stress and NAV settlement remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The drought-discounted capacity is engine truth (`water-rights.ts:286-325`, `catalog/water.ts:60-100`) but the desk's well gauge depends on a `waterBudget` field that is never projected, so it never renders.
  - The drought gauge is dead data: `droughtBand` (`water-plan.ts:819-846`) has no source on `context.fields`.
  - The wizard never compares required litres with deliverable litres, so the clamp is a surprise at settlement instead of a preview (`irrigation-pass-wizard.tsx:235-345` versus `water-rights.ts:606-780`).
  - The annual-limit check is a boolean `leftMl > 0`, not the per-pass gate with shortfall.
  - No refusal card quotes intended versus applied ML, the capacity at the time, or the enabling action.
  - Energy is shown as a raw estimate with no statement about whether drought raises it or whether the price is flat.
  - Stage weight and the peak window are computed (`water-rights.ts:831-905`) but not shown, so the player cannot weigh where scarce water goes.
  - Priority year, seniority and curtailment risk are absent from the rights card (`water-desk.tsx:696-830`).
  - No season summary reconciles delivered ML, energy paid, refusals and harvest attribution.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
