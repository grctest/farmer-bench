# Barley (spring) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-11-barley.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Barley has more scaffolding than most specialty crops: a nitrogen planner with soil-N pool, MRTN estimate and price per pound (`src/_astro/src/game/input-plan.ts:560-579`; `src/_astro/src/components/game/crop-desk.tsx:1361-1374`), a malting-aware sale gate ("That buyer needs malting-grade specs. Test the lot or pick another channel.", `src/_astro/src/game/language.ts:738`), protein on the grade ticket (`src/_astro/src/game/lot-quality.ts:125-126`) and a glossary that explains protein bands (`:124-128`). But the central lesson — the protein gauge with feed/malting/overshoot bands and four malting gates — is not a surface. The nitrogen planner explicitly defers protein to "the barley field read" (`input-plan.ts:560-565`), and no band chart, overshoot warning or malting/feed split exists on the market desk. Projected protein is not marked as an estimate on a gauge because there is no gauge.

## What the prompt asks for

- Teach the two-market reality: malting pays more only if protein, moisture, germination and quality stay in spec.
- Make nitrogen a visible protein lever with an overshoot warning.
- Show Fusarium/DON as a malting-grade killer.
- Keep the 48 lb/bu test weight and 15% severe-moisture gate honest.
- Reward scouting heading weather and timing the fungicide.
- Guided Farm: spring plan board, protein gauge, heading spray card, harvest banner, malting/feed split.
- Manual: crop guide, nitrogen planner, field drawer, plant/fertilize/spray/harvest/store/sell/route actions.
- AI cockpit: job card with projected protein, DON risk and malting-versus-feed reasoning.
- N-rate slider and number field bounded to the crop band, defaulted to mid-point, with split timing.
- Harvest moisture target slider bounded to the harvest band, showing drying cost and germination risk.
- Accessibility: numeric protein readout in words, four-gate checklist, tabular units, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barley guide with two markets and malting gates | no | no | no | Crop guide is generic (`crop-desk.tsx:1690-1744`); no malting hero card or four-gate checklist |
| Nitrogen planner with rate and MRTN estimate | partial | partial | no | Soil N, MRTN estimate and N price shown (`crop-desk.tsx:1361-1374`; `input-plan.ts:560-579`) |
| Protein gauge with feed/malting/overshoot bands | no | no | no | Planner defers protein to "the barley field read" (`input-plan.ts:560-565`); no band chart |
| Overshoot warning / "too much N can cost you the premium" | no | no | no | No overshoot logic on the planner; glossary only says bands pay premiums/discounts (`glossary.ts:124-128`) |
| Protein on the settled lot ticket | partial | partial | no | `lotQuality` adds a Protein line (`lot-quality.ts:125-126`); sale estimate labels factors (`sale-estimate.ts:28-44`) |
| Test weight 48 lb/bu | partial | partial | no | Test-weight line exists (`lot-quality.ts:119-124`); display scale comment uses the catalog value (`:301-302`) |
| Severe-moisture gate 15% | partial | partial | no | Moisture >15% flagged "high moisture: dry or aerate" (`lot-quality.ts:94-106`); no 15% severe gate named |
| DON / Fusarium risk and heading spray | no | no | no | Disease glossary defines DON (`glossary.ts:163`); field risk chip covers generic pest pressure (`crop-plan.ts:207-260`) |
| Malting-grade specs gate on sale | partial | partial | no | Human copy requires a test before a malting buyer (`language.ts:738`) |
| Storage premium-at-risk meter | partial | partial | no | Storage guidance shows moisture/temperature risks and action hints (`storage-desk.tsx:240-361`); no dollar meter |
| Malting/feed channel split on market desk | no | no | no | Contracts and lots are listed (`contract-book.tsx:131-229`) but no channel comparison |
| Empty state / grow-for-a-premium lesson | no | no | no | Crop guide empty state only (`crop-desk.tsx:1698-1702`) |

## Gaps

- **No protein gauge.** The nitrogen planner says projected protein is "on the barley field read, not this view" (`input-plan.ts:560-565`), but no band chart with feed, malting and overshoot zones exists. The N lever cannot be seen moving protein before commitment.
- **No four-gate malting model.** Protein, moisture ≤13.5%, germination ≥95% and cumulative quality ≥0.75 are not surfaced as a checklist; the sale gate only says a malting buyer needs specs (`language.ts:738`).
- **No overshoot warning or premium-at-risk math.** The planner shows MRTN cost (`crop-desk.tsx:1361-1374`) but never translates N into a lost premium.
- **DON is a definition, not a mechanic.** The glossary names mould toxins (`glossary.ts:163`); field risk covers generic pest pressure (`crop-plan.ts:207-260`) with no heading-weather/DON chip or spray-window benefit.
- **Projected protein is not labelled.** The settled ticket has protein (`lot-quality.ts:125-126`), but nothing marks a projection as an estimate on a gauge.
- **No malting/feed channel split** on the market desk.

## Proposed UX

- **Barley guide.** Dual-market hero card: "Malting premium" beside "Feed floor", with the four gates as a checklist (protein 9-12.5%, moisture ≤13.5%, germination ≥95%, quality ≥0.75). Each gate explains what fails it.
- **Protein gauge.** A band chart with feed below, malting in the middle and overshoot above, plus a numeric readout in words ("11.2%: inside the malting band"). The N-rate slider and number field are bounded to the crop band, defaulted to the mid-point, with a split-timing toggle; projected protein updates live as an **estimate until graded**. The existing nitrogen planner (`crop-desk.tsx:1361-1374`) becomes the input side of this card.
- **Heading spray card.** Weather-driven DON risk chip, spray window, cost and expected DON reduction; reuse the field pest-pressure chip pattern (`crop-plan.ts:207-260`) and the spray action's why/watch help (`action-fields.ts` spray entry).
- **Harvest panel.** Moisture target slider bounded to the harvest band and defaulted to the malting storage band; test weight (48 lb/bu) and the 15% severe gate named; drying cost and germination risk shown beside the setting. Reuse the harvest action help (`action-fields.ts:1163-1165`).
- **Bin card and market desk.** "Premium at risk" meter in days and dollars; malting and feed channels side by side with the failing gate named in a sentence, and the malting route disabled with "not tested" when a gate is missing (`language.ts:738` supplies the existing refusal copy).
- **N-plan receipt.** Rate applied, projected protein band, cost, round spent, "Plan another field" beside "Done". Reuse the **action dialog** preview/receipt stages (`action-dialog.tsx:115,1043-1082`), **Records/Crop guide**, **field card**, **storage desk**, **market desk**, **suggestions** and the **AI cockpit**; no new desk. In Manual the gauge stays level 1; in Guided Farm the gauge settling in the malting band can reach level 2-3.

## Data and server needs

- Publish projected protein and its band on the field read so the gauge can render; the planner already points to this source (`input-plan.ts:560-565`).
- Publish the four malting gates and per-gate status (including "not tested" vs failed) on saleable lots; today only protein and grade discount are on the ticket (`lot-quality.ts:57-126`).
- Publish heading-weather DON risk and expected fungicide benefit; the field observation currently publishes generic pest pressure (`crop-plan.ts:207-260`).
- Publish germination test state and storage premium-loss in dollars.
- Redaction: missing test values must read "not tested" / "not published", never a green tick or zero.

## Accessibility

- The protein gauge has a numeric readout and text description; N-rate slider is keyboard operable with projected protein in a live region.
- The four-gate checklist is a semantic list; grade explanations are sentences naming each gate; charts have table alternatives and respect reduced motion.
- Units always shown (%, lb/bu, ¢/bu); tabular figures.
- At 360 px gauge, checklist and market split stack to one column with no horizontal overflow, sliders/steppers 44 px, axe clean.

## Player mental model and learnability

- **Prerequisites:** harvested a small grain; can read a moisture band, test weight and channel price.
- **Likely misconception:** more nitrogen is always more profit. The gauge shows the malting band and the overshoot that drops a lot to feed.
- **First success:** set an N rate, see projected protein land in 9-12.5%, route a lot to malting with the reason shown.
- **Teaching order:** two markets, the four gates, N as protein lever, DON and heading weather, harvest moisture, storage risk, channel routing.
- **Safe practice:** the planner previews protein and risk before the rate is committed; the feed channel is always a fallback.

## Usability risks

- **Pushing N until protein overshoots** - prevention: gauge turns red and planner warns before commitment; recovery: feed fallback and next-year lesson.
- **Ignoring humid heading weather** - prevention: DON risk chip rises with weather and spray card shows benefit; recovery: a DON rejection explains the grade.
- **Expected premium read as banked** - prevention: premium shown as potential with each failing gate marked; recovery: feed grade names the failed gate.
- **Projected protein read as settled** - prevention: gauge labels it an estimate; recovery: lot card shows measured protein beside the band.
- **Missing germination test treated as passing** - prevention: "not tested", never a pass; recovery: malting route held with an explanation.

## Emotional experience and pacing

- **Before:** optimistic — barley looks like easy money next to corn.
- **During:** a precise juggle of N, heading weather and harvest timing.
- **After:** pride at a malting premium, or a fair explanation of why it went feed.
- **Peak and ending:** protein settling in the green band is the peak; malting-or-feed routing is the ending. Remove the lottery feeling.

## Juice and feedback moments

- **Gauge moves** (level 1): needle tracks N against the bands; reduced motion: numeric readout; sound: none.
- **Malting lot accepted** (level 3): grade stamp lands and premium line fills; reduced motion: stamp and premium highlighted; sound: opt-in thunk.
- **Premium-at-risk meter** (level 2): meter drains in amber; reduced motion: days and dollars; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Can a student feel the protein ceiling in one season, or does it need a split-field N trial?
- Is DON best taught as weather plus spray, or as a storage surprise?
- Does the four-gate checklist overwhelm, or make malting feel earned?

## Acceptance criteria

- [ ] A student can list the four malting gates after one season.
- [ ] The protein gauge visibly responds to the N rate before commitment.
- [ ] A DON event is explained and changes the lot's grade.
- [ ] Storage time visibly threatens the premium.
- [ ] Feed and malting channels show grade reason and net price.
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, JSON or lot id appears on a player surface; grades read as words.
- [ ] N rate is bounded, unit-labelled (lb/ac), defaulted, and protein is marked an estimate until graded.
- [ ] The planner shows current protein, N applied and cash after beside the rate and ends in a receipt.
- [ ] Malting route is disabled with "not tested" when a gate is missing.
- [ ] Gauge and checklist are axe-clean, keyboard complete, fit 360 px with 44 px controls.

## Core dependencies (out of scope)

- Nitrogen-to-protein conversion and malting grade model.
- Fusarium/DON pressure and the 48 lb/bu grain profile.
- Storage and spoilage model and publishing premium-at-risk in dollars.
- Malting/feed pricing and per-gate status on saleable lots.
