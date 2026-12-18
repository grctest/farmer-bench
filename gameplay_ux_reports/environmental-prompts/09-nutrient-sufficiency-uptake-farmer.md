# Nutrient-sufficiency uptake - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on pools and sufficiency, not on the demand curve. `nutrientAdviceViews` projects soil N/P/K in lb/ac, pH, an optimal band, per-nutrient sufficiency (`uptakeFraction`, `status`, `actualUptakeKgHa`, `potentialUptakeKgHa`), a `limitingNutrient`, `nutrientQuality`, `phQuality` and the MRTN band (`src/_astro/src/game/input-plan.ts:355-525`); the Crop desk renders limiting-nutrient and pH-quality badges, sufficiency as a sentence with "not published - no standing crop profile", pH with band and lime note, MRTN and credits (`src/_astro/src/components/game/crop-desk.tsx:880-972`). The Nitrogen planner adds an uptake gauge and actual-vs-potential line (`src/_astro/src/components/game/crop-desk.tsx:1304-1326`). But there is no three-gauge sufficiency panel, no stage demand curve or cumulative-uptake line over thermal time, no pH availability multiplier in words at the point of application, no nutrient-unit itemization inside the fertilizer work order, and no harvest export reconciliation. The season recap explicitly says yield response is not published per field (`src/_astro/src/game/season-recap.ts:499`). The lesson — demand peaking mid-season while the pool falls — cannot yet be taught.

## What the prompt asks for

- N, P, K pools and pH per field, with pH shown as an availability factor.
- A fertilizer product converted to nutrient units with N-P-K itemized.
- The crop's uptake demand over thermal time, stage by stage, with cumulative draw.
- Suboptimal sufficiency or pH reducing growth/yield, attributed to the nutrient that caused it.
- Applications timed before demand outruns the pool, with an expected sufficiency change preview.
- Harvest nutrient export reconciled against applied and remaining pools in the recap.
- Three compact gauges with bands, limiting nutrient named in text, and a "you are here" stage marker.
- Honest unavailable states for uptake and sufficiency values.
- Accessibility: gauges with fill + band + percent, kg N/ha units, 360 px stacking, 44 px product cards, axe clean.
- Manual soil/fertilize forms and an AI cockpit view of sufficiency deltas and rejections.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a generic card/sentence; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| N/P/K pools | partial | partial | partial | `src/_astro/src/game/input-plan.ts:447-450,470-474`; `src/_astro/src/components/game/crop-desk.tsx:921-935` renders "Soil N … P … K … lb/ac". |
| pH as availability factor | partial | partial | partial | `src/_astro/src/components/game/crop-desk.tsx:957-966` shows pH, best band and lime note; `phQuality` badge at `:911-919`; no plain multiplier sentence at application. |
| Sufficiency gauges (N/P/K) | partial | partial | partial | One N uptake gauge (`src/_astro/src/components/game/crop-desk.tsx:1304-1318`); P/K appear only in a joined sentence (`crop-desk.tsx:870-887`). |
| Limiting nutrient named in text | yes | partial | partial | `limiting {nutrient}` badge (`src/_astro/src/components/game/crop-desk.tsx:906-910`); recap picks the limiting read (`src/_astro/src/game/season-recap.ts:475-487`). |
| Stage demand curve / thermal time | no | no | no | No demand curve view; `crop-plan.ts:113-121` shows only a `gddFraction` percent chip. |
| Cumulative uptake vs expected | partial | partial | partial | `actualUptakeKgHa`/`potentialUptakeKgHa` in `input-plan.ts:359-360,636-641`; rendered as "Uptake X of Y kg/ha potential" (`crop-desk.tsx:1320-1326`), not a curve. |
| Product → nutrient units | no | no | no | `fertilise_field.rate_lb_ac` is a bare number (`src/_astro/src/game/action-fields.ts:578-584`); N-P-K itemization exists only in advisory copy (`crop-desk.tsx:888-901`). |
| Expected sufficiency change preview | no | no | no | Action-dialog preview is generic (`src/_astro/src/components/game/action-dialog.tsx:477-524`); no gauge-move preview exists. |
| pH limit linked to lime | partial | partial | partial | Crop desk says "lime moves pH toward…" (`crop-desk.tsx:963-965`) and the Lime card can open (`src/_astro/src/components/game/lime-card.tsx:207-345`), but no link from the pH badge. |
| Harvest export reconciliation | no | no | no | `attributeLosses` sums loss percentages (`src/_astro/src/game/harvest-attribution.ts:239-289`); `inputRows` disclaims per-field yield response (`src/_astro/src/game/season-recap.ts:499`). |
| Unavailable uptake read honestly | partial | partial | partial | "Crop sufficiency: Not published - no standing crop profile." (`crop-desk.tsx:937-939`); `NotPublished` component (`src/_astro/src/components/common/game-ui.tsx:209-219`). |
| Units and named fields | partial | partial | partial | Pools lb/ac vs uptake kg/ha on one desk; raw field ids in font-mono (`src/_astro/src/components/game/crop-desk.tsx:905,1297`). |
| 360 px / 44 px / axe | partial | n/a | n/a | Lists wrap but wide tables exist (`crop-desk.tsx:599-691`); buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **No three-gauge panel and no bands.** Only nitrogen gets a gauge (`src/_astro/src/components/game/crop-desk.tsx:1304-1318`); `MetricGauge` supports `min`/`target` markers but not the deficient/adequate/ample/excess bands the prompt asks for (`src/_astro/src/components/common/game-ui.tsx:138-207`).
- **No demand curve.** The only development readout is a `gddFraction` percent chip (`src/_astro/src/game/crop-plan.ts:113-121`) and a season plan GDD gauge (`src/_astro/src/game/season-plan.ts:94-97`). There is no thermal-time x-axis, daily demand curve, cumulative area or "you are here" stage marker.
- **Sufficiency is a sentence, not a state.** P/K status is joined into text with no band label (`src/_astro/src/components/game/crop-desk.tsx:870-887`), so "N is limiting" is a badge while P/K are prose.
- **Product conversion is missing on the action.** `fertilise_field.rate_lb_ac` has `min: 0` and no max/step (`src/_astro/src/game/action-fields.ts:578-584`); the product's N-P-K units are nowhere in the dialog.
- **No expected gauge-move preview.** The planner's "estimate" tag exists on MRTN cost (`src/_astro/src/components/game/crop-desk.tsx:1361-1367`) but there is no per-gauge before→after preview.
- **No export ledger.** Harvest lots carry grade/dockage (`src/_astro/src/game/lot-quality.ts:119-147`), not nutrient removal; the recap disclaims the causal share (`src/_astro/src/game/season-recap.ts:499`).
- **Mixed units.** Soil N/P/K in lb/ac (`input-plan.ts:447-450`) beside uptake and flux in kg/ha (`input-plan.ts:599-641`); the prompt requires kg of each element per ha.
- **Missing glossary terms.** Sufficiency, pH availability and uptake shapes have no plain-language entry; the glossary has Nitrogen, Leaching, Split application and MRTN (`src/_astro/src/game/glossary.ts:729-760`).

## Proposed UX

- **Nutrition tab on the Crop desk, reusing existing cards.** Three compact gauges (N, P, K) with four bands and a numeric percent; the lowest is named `N is limiting` in text (`src/_astro/src/components/game/crop-desk.tsx:906-910` is the existing badge). Add a pH factor card: `pH 5.4 - phosphorus availability reduced` with the multiplier in words, a band marker and a one-click lime link.
- **Stage demand chart.** A small chart with thermal time on the x-axis, daily demand as a curve, cumulative uptake as a filled area and a text "you are here" stage marker (not a dot alone). Where actual uptake is unpublished, keep the demand curve and say "actual uptake not published for this stage" — never a zero line.
- **Fertilize planner with product conversion.** Product cards itemize N-P-K units and price; rate is a bounded stepper in kg product/ha with a default that closes the limiting gauge's gap; each gauge shows its expected move with an *estimate* tag; cost sits beside Confirm. This extends the existing action dialog stages (`src/_astro/src/components/game/action-dialog.tsx:477-524`).
- **In-dialog receipt keeps the preview.** Product, N-P-K units, cost, each gauge before→after and the pH note stay on screen with `Do another field`, replacing a summary toast (`src/_astro/src/components/game/action-dialog.tsx:1043-1102`).
- **Harvest export card.** Grain removed and residue removed with nutrient units in each, reconciled against applied and remaining pools in the season recap (`src/_astro/src/game/season-recap.ts:461-502` is the insertion point).
- **Empty state:** `No nutrient history yet. The gauges fill from the soil report.` with the report action.
- **Primary flow:** Crop desk → Nutrition → read gauges/pH → open demand chart → choose product/rate → preview → confirm → receipt → review export ledger.
- **Reused building blocks and mode treatment:** the existing Crop desk advisory list and Nitrogen planner, `MetricGauge` for the sufficiency gauges, `NotPublished` for unpublished uptake, the Lime card as the one-click pH remedy, the action dialog with schema-driven field/product pickers for the fertilizer work order, the plan queue and crew panel for the spreader pass, the journal/inbox for the posted nutrient units, Records for soil-test history and the season recap for the export ledger. Guided Farm gets the three-gauge/chart flow at level 2; Manual exposes field-status and soil-report forms plus the fertilize work order at level 1; the AI cockpit shows soil, uptake and fertilize calls with sufficiency/pool deltas and rejected codes in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may name a limiting nutrient but never choose the rate.

## Data and server needs

- Publish per-nutrient sufficiency bands (deficient/adequate/ample/excess) and a pH availability multiplier in plain words; extend `NutrientAdviceView` (`src/_astro/src/game/input-plan.ts:363-390`).
- Publish a stage demand curve over thermal time, cumulative uptake and an `actual`/`notPublished` flag per stage; do not derive the beta shape in the client.
- Publish product N-P-K units into the fertilize forecast and receipt; add an upper bound and step to `fertilise_field.rate_lb_ac` (`src/_astro/src/game/action-fields.ts:578-584`).
- Publish expected per-gauge moves as labelled estimates in the preview (`src/_elysia/app/src/sessions/preview-details.ts:20-64` bounds nested detail keys).
- Publish harvest nutrient export (grain and residue) linked to field and lot so the recap can reconcile (`src/_astro/src/game/season-recap.ts:461-502`; `src/_astro/src/game/harvest-attribution.ts:239-289`).
- Standardize on kg of each element per ha in this view, converting the lb/ac advisory once at the projection boundary.
- Keep seed redaction (`preview-details.ts:8,30`) and publish display names to replace raw ids.

## Accessibility

- Keyboard path: Crop desk → Nutrition → gauge → planner → confirm; focus/trap behaviour is `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Gauges use fill + band label + numeric percent; the limiting nutrient is named in text; accessible name e.g. `nitrogen sufficiency 62 percent, adequate`.
- Units always kg N/ha, kg P/ha, kg K/ha; pH unitless and labelled; tabular figures; estimates visually distinct (`src/_astro/src/components/common/game-ui.tsx:180-187` provides the `est.` tag).
- Reduced motion: uptake line draws instantly; count-ups snap (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: three gauges stack with limiting first; chart scrolls vertically only; 44 px product cards — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the planner open; scan `<progress>` gauges and the new chart's text alternative.
- Add glossary entries for Sufficiency, pH availability and Uptake curve (`src/_astro/src/game/glossary.ts:729-760` has no such terms).

## Player mental model and learnability

- **Prerequisites:** plants need nutrients and pH affects availability.
- **Likely misconception:** one big application at planting covers the season. The demand chart shows demand peaking mid-season while the pool falls, making timing the visible lesson.
- **First success:** catching a limiting nutrient with an application before the uptake gap opens.
- **Teaching order:** pools → sufficiency → pH → product conversion → stage demand → uptake → export.
- **Safe practice:** Practice mode; applications previewed, over-application shows the excess band without a hidden penalty.

## Usability risks

- **Chasing the biggest gauge** - prevention: name the limiting nutrient and label others ample/excess; recovery: yield attribution names the actual cap. Today only the limiting badge exists (`crop-desk.tsx:906-910`).
- **pH ignored** - prevention: state the availability effect in words and link to lime; recovery: the lime card path (`lime-card.tsx:207-345`).
- **Product units confused with bag weight** - prevention: show both kg of product and kg of N-P-K; recovery: journal repeats nutrient units, not bag weight.
- **Trust risk: sufficiency/yield look exact** - prevention: estimate tags and measured pool inputs; recovery: recap reconciles projected and settled yield. Today the recap disclaims the share (`season-recap.ts:499`).
- **Unpublished uptake read as zero uptake** - prevention: keep the demand curve and say "actual uptake not published for this stage"; recovery: the next published stage fills the line.
- **Rate past crop need applied unnoticed** - prevention: show excess band and leaching warning before Confirm; recovery: receipt shows the excess and recap reconciles it.

## Emotional experience and pacing

- **Before:** attention — the crop is growing and gauges move.
- **During:** a satisfying puzzle matching product, rate and stage.
- **After:** relief at an adequate gauge at the right stage, or a useful lesson from a gap.
- **Peak and ending:** the demand curve and uptake line converging at the reproductive stage; the ending is the export ledger. Remove the sense that nutrients are a slot machine: every gauge has a cause.

## Juice and feedback moments

- **Uptake line advances** (level 2): the filled area grows to the stage marker and the limiting gauge ticks; reduced motion: final line/gauge; sound: none.
- **Application settles** (level 2): gauges move to new values and the preview collapses into the receipt; reduced motion: final gauges; sound: one spreader pass, opt-in.
- **pH response returns** (level 3, earned): the band marker slides into the availability zone and the phosphorus note clears; reduced motion: final marker; sound: soft lime spread, opt-in.
- Decision surfaces stay at level 1 (`src/_astro/src/game/juice.ts:4-16`); no animation while the planner form is open.

## Open questions

- Are three gauges readable at once, or should only the limiting nutrient lead?
- Should the demand curve use thermal-time units or growth stages for students?
- How much of the export ledger belongs in the guided flow versus the recap?
- Can a per-gauge expected move be shown without implying a certainty the engine does not publish?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] N/P/K pools and pH are visible before an application.
- [ ] Product nutrient units are itemized and visibly added to the pool.
- [ ] Stage demand curve and cumulative uptake are shown over thermal time.
- [ ] Limiting nutrient or pH factor is attributed to the growth/yield cap.
- [ ] Harvest export is reconciled against applied and remaining nutrients.
- [ ] Unpublished uptake/sufficiency shows an unavailable state.
- [ ] No raw tool name, JSON or field id appears; fields and products are named.
- [ ] Every nutrient figure names element and unit, pH labelled unitless, rate bounded and defaulted.
- [ ] Planner shows each gauge's expected move and cost before Confirm; receipt keeps them.
- [ ] At 360 px gauges stack, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: demand outruns the pool, the limiting gauge falls and a timely application recovers it.

## Core dependencies (out of scope)

- Nutrient sufficiency, pH quality, uptake shapes, cumulative uptake and yield potential are engine systems; the UI displays their values.
- Fertilizer product composition and nutrient application remain engine authority.
- Harvest nutrient export and yield settlement remain engine authority.
- `irrigationEstimate`/`droughtBand` client helpers (`src/_astro/src/game/water-plan.ts:297-330,899-926`) must not be used to derive sufficiency or uptake.
