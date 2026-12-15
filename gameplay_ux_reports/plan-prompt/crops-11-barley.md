# Barley (spring) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-11-barley.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine grades malting versus feed on protein, moisture, germination and DON, pays a 150 ¢/bu malting premium, applies a 48 lb/bu test weight and a 15% severe gate, and even publishes a projected protein number on the field read, but the dashboard shows none of the malting gates or the premium, the guide is a bare seed-rate row, and the protein gauge the prompt centres on does not exist.

## What the prompt asks for

- Teach the two-market reality: malting pays more, but only if protein, moisture, germination and overall quality stay in spec.
- Make nitrogen a visible protein lever with an overshoot warning, not a hidden formula.
- Show Fusarium/DON as a malting-grade killer.
- Keep the 48 lb/bu test weight and the 15% severe-moisture gate honest through harvest, storage and sale.
- Reward scouting heading weather and well-timed fungicide.
- Guided Farm: a spring plan entry, a protein gauge during grain fill, a heading spray card, a Harvest banner and a malting/feed split at the Market desk.
- Manual: the guide, nitrogen planner, Field drawer and plant/fertilize/spray/harvest/store/sell/route actions.
- AI cockpit: a Barley job card with projected protein, DON risk and malting-versus-feed reasoning.
- An N-rate slider bounded to the crop band with a split-timing option, and a harvest moisture target defaulted to the malting storage band.
- A four-gate malting checklist, a premium-at-risk storage meter, and grade reasons in sentences.
- Accessibility: a numeric protein readout with a text state, the N slider keyboard operable with a live region, all units shown, and 360 px stacking with 44 px controls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barley guide with dual-market hero card and four-gate checklist | partial | partial | no | The guide card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:1686-1740`); no malting gate, premium or feed floor is rendered anywhere; no varieties exist for barley (`varieties.json`) |
| Protein gauge during grain fill, responding to N | partial | partial | no | Projected protein and its 9-12.5% band are published on the field read (`observability.ts:746-767`); the Crop desk explicitly says protein is "on the barley field read, not this view" (`crop-desk.tsx:1363-1368`); the N planner shows MRTN and credits but no protein (`:1246-1375`) |
| Nitrogen overshoot warning with dollar loss | partial | partial | no | `maltingBarleyQuality` returns a feed grade and reason when protein leaves the band (`crop-quality.ts:1934-1978`); the harvest settles a malting factor (`crop-completion-harvest.ts:972-1015`); no pre-commit warning exists in the UI |
| DON/Fusarium risk and heading spray decision | partial | partial | no | The pest/crop-protection drawer covers labels, PHI and stage windows (`pest-desk.tsx:1380-1649`, `:1848-1868`); DON risk is stamped on the lot and can force feed (`crop-completion-harvest.ts:1170-1176`, `:1235-1236`); no heading-weather card or expected DON reduction is shown |
| 48 lb/bu test weight and 15% severe gate | partial | partial | no | Harvest readiness shows the market/safe/severe bands from the handling profile (`crop-plan.ts:758-914`, `crop-desk.tsx:2057-2149`); test weight appears in the sale wizard only if the lot carries it (`lot-quality.ts:113-116`); the grain profile is 48 lb/bu (`grain-handling.json`) |
| Malting versus feed channels with grade reason | partial | partial | no | The price board lists quotes with units (`market-desk.tsx:830-906`); the malting premium is 150 ¢/bu (`market-sale-paths.ts:733`) and the contract fallback is 0.8x (`timing-curves.ts:1111`); the malting programme terms exist (`specialty-contracts.ts:722-792`) but no lot screen says "feed: protein 13.1% above the malting band" |
| Germination gate shown as tested, not assumed | partial | partial | no | Germination is stamped on the harvest lot (`crop-completion-harvest.ts:1436`) and decays in storage (`crop-quality.ts:2191-2216`); it is not in `SaleableLotObservation` (`observe.ts:2211-2248`), so the player never sees 95% or "not tested" |
| Storage premium-at-risk meter | partial | partial | no | Storage hints show moisture, temperature and the heating gate (`storage-desk.tsx:241-366`); the bin strip shows a heating badge (`crop-desk.tsx:2187-2229`); germination decay is projected by `cropQualitySaleOverlay` (`crop-quality.ts:2510`) but dropped by the saleable-lot whitelist (`observation.ts:329-360`) |
| Harvest moisture target defaulted to the malting band | partial | partial | no | The harvest action has no moisture-target input (`action-catalog.ts:260-268`, `action-fields.ts` harvest); the readiness card shows the bands but not a target choice |
| N-rate band with split timing | partial | partial | no | `fertilise_field` exposes rate and growth stage (`action-fields.ts:566-575`); the N planner explains split staging in prose (`crop-desk.tsx:1363-1368`); `get_malting_n_guidance` publishes the response surface (`observability.ts:2142-2200`) but is never surfaced |
| AI job card with protein, DON and malting reasoning | no | no | partial | The cockpit is a generic job launcher with a strategy brief and log/timeline (`AIScreen.tsx:455-500`, `:812-860`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The malting story has no player surface: protein, the four gates, the premium, the feed discount and DON are all engine-side (`crop-quality.ts:1902-1978`, `market-sale-paths.ts:733`), while the UI shows a seed-rate row.
- Projected protein is published and then dropped: `projectedGrainProteinPct` and `projectedGrainProteinHint` ride the field read (`observability.ts:746-767`), but no component reads them; the Crop desk even prints a note pointing at a non-existent field view (`crop-desk.tsx:1363-1368`).
- The malting N guidance tool (`get_malting_n_guidance`, `observability.ts:2142-2200`) is a complete response surface, protein band and timing uplift, and the dashboard never calls it.
- Germination is invisible: it is stamped on the lot and decays over time (`crop-completion-harvest.ts:1436`, `crop-quality.ts:2191-2216`), but the saleable-lot projection drops it (`observe.ts:2211-2248`), so "not tested" and "95%" look identical to the player.
- DON risk is only discovered at settlement: it is stamped and can force feed (`crop-completion-harvest.ts:1170-1176`), with no heading-weather warning or spray benefit preview.
- The storage premium decay is computed (`crop-quality.ts:2510`) and then redacted by the Elysia whitelist (`observation.ts:329-360`).
- The harvest has no moisture-target control, so the prompt's "default to the malting storage band" cannot be expressed (`action-catalog.ts:260-268`).
- The glossary defines protein generically (`glossary.ts:123-128`) but has no malting, germination-energy or DON entry.

## Proposed UX

- **Guide card.** A dual-market header: "Malting premium" on one side, "Feed floor" on the other, with the feed bid and the malting premium as separate labelled numbers. Below it, a four-gate checklist (protein 9-12.5%, moisture ≤13.5%, germination ≥95%, cumulative quality ≥0.75), each gate showing pass, fail or "not tested" - never a green tick for missing data.
- **Protein gauge.** On the field card during grain fill: a band with feed below, malting in the middle, overshoot above, the current projected protein as a number, and a caption "11.2%: inside the malting band" or "13.1%: above the band, this lot routes feed". The N rate is named as the lever that moves it.
- **Nitrogen planner.** Rate bounded to the crop band with a step, defaulted mid-band, split timing as a choice, projected protein and malting risk updating beside it, and a "too much N can cost you the premium" warning before commitment. End in a receipt: rate applied, protein band, cost, round spent.
- **Heading spray card.** Weather-driven DON risk, the spray window, product, cost and expected DON reduction; if the window is missed, say so and show the feed exposure.
- **Harvest panel.** Moisture against 12.5-13 ideal and 15 severe, test weight against 48 lb/bu, germination risk, a moisture-target choice defaulted to the malting band, and drying cost/germination risk for the chosen target.
- **Bin card.** "Premium at risk" meter in days and dollars, germination now, moisture, temperature and days held, with a "route to malting before germination drops" recommendation.
- **Market desk.** Malting and feed channels side by side, each with its net price and grade reason in a sentence, plus the programme card with its gates and the 0.8x fallback explained.
- **Lot card.** Protein, germination (or "not tested"), moisture, test weight, DON/mycotoxin risk and the resulting channel, with the reason for every deduction.

## Data and server needs

- Add `germinationPct` and DON risk to `SaleableLotObservation` and the protocol sale-lot view (`observe.ts:2211-2248`, `protocol.ts`).
- Stop dropping `cropQualityOutlook` (germination decay) in the Elysia whitelist (`observation.ts:329-360`).
- Project the malting gate states, premium and feed price per lot; the engine has `maltingBarleyQuality` (`crop-quality.ts:1934-1978`) and `MALTING_PREMIUM_CENTS_PER_BU` (`market-sale-paths.ts:733`).
- Surface `projectedGrainProteinPct` and the band on the field card; it is already in the read (`observability.ts:746-767`).
- Add a moisture-target input to the harvest action schema, or publish the default target beside the harvest preview.
- Expose `get_malting_n_guidance`'s response surface to the N planner (`observability.ts:2142-2200`).
- The field array is `readonly unknown[]` (`protocol.ts:4214`), so a protein gauge has no typed contract.

## Accessibility

- The protein gauge reads its state as words and a number ("11.2%: inside the malting band"), not by colour.
- The N-rate slider is keyboard operable and its projected protein sits in a live region.
- Every value carries its unit (`%`, `lb/bu`, `¢/bu`, `lb/ac`), and the four-gate checklist is a list with text states.
- Charts have table alternatives and respect reduced motion.
- At 360 px the gauge, the checklist and the market split stack to one column with no horizontal overflow, and sliders and steppers meet 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a small grain and can read a moisture band, a test weight and a channel price.
- **Likely misconception:** more nitrogen is always more profit, and malting is just a better price for the same grain. The gauge must show the band and the overshoot that drops a lot to feed.
- **First success:** set an N rate, see projected protein land inside 9-12.5%, and route a lot to malting with the grade reason shown.
- **Teaching order:** two markets, the four malting gates, N as the protein lever, DON and heading weather, harvest moisture, storage risk, channel routing.
- **Safe practice:** the nitrogen planner previews protein and malting risk before the rate is committed, and the feed channel is always a fallback.

## Usability risks

- **Pushing N until protein overshoots** - prevention: the gauge turns to an overshoot state and the planner warns before commitment; recovery: the feed fallback and next-year lesson are shown.
- **Ignoring humid heading weather** - prevention: the DON risk chip rises with weather and the spray card shows expected benefit; recovery: a DON rejection explains the grade and the storage cleanup.
- **Storing malting barley too long** - prevention: the bin meter shows premium at risk in days and dollars; recovery: it recommends routing to malting before germination drops.
- **Expecting malting without all four gates** - prevention: the checklist lists every gate; recovery: the market desk names the failing gate.
- **The expected premium read as banked** - prevention: the premium is shown as potential with each failing gate marked, and the feed price sits beside it; recovery: a feed grade explains which gate failed.
- **A projected protein read as settled** - prevention: the gauge labels projections as estimates until the lot is graded; recovery: the lot card shows measured protein beside the band.
- **A missing germination test treated as passing** - prevention: an untested gate shows "not tested"; recovery: the desk holds the malting route until the test is done and says so.

## Emotional experience and pacing

- **Before:** optimism - barley looks like easy money next to corn.
- **During:** a precise, slightly tense juggle of N, heading weather and harvest timing.
- **After:** pride at a malting premium, or a fair explanation of why it went feed.
- **Peak and ending:** the protein gauge settling in the band is the peak; the malting-or-feed routing is the ending. Remove the feeling that the premium is a lottery.

## Juice and feedback moments

- **Protein gauge moves** (level 1): the needle tracks the N rate across feed, malting and overshoot bands; reduced motion: numeric readout only; sound: none.
- **Malting lot accepted** (level 3): the grade stamp lands and the premium line fills; reduced motion: stamp and premium highlighted; sound: opt-in stamp thunk.
- **Premium-at-risk meter** (level 2): the storage meter drains in amber as days pass; reduced motion: static days and dollars; sound: none.

## Open questions

- Can a student feel the protein ceiling in one season, or does it need a split-field N trial?
- Is DON best taught as weather plus spray, or as a storage surprise?
- Does the four-gate checklist overwhelm, or does it make malting feel earned?

## Acceptance criteria

- [ ] A student can list the four malting gates after one season.
- [ ] The protein gauge visibly responds to the nitrogen rate before commitment.
- [ ] A DON event is explained and changes the lot's grade.
- [ ] Storage time visibly threatens the malting premium.
- [ ] Feed and malting channels show their grade reason and net price.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or lot id appears on a player surface; grades read as words ("feed: protein 13.1% above the malting band").
- [ ] The N rate is bounded, unit-labelled (lb/ac) and defaulted, and the protein outcome is marked as an estimate until graded.
- [ ] The planner shows current protein, N applied and cash after beside the rate, and the N plan ends in a receipt.
- [ ] The malting route is disabled with a visible reason when a gate fails or a test is missing ("not tested", never a pass).
- [ ] The gauge and checklist are axe-clean, keyboard complete, and fit 360 px with 44 px controls.
- [ ] A test names the behaviour: raising N past the band shows the overshoot warning and the feed fallback before commitment.

## Core dependencies (out of scope)

- The nitrogen-to-protein conversion and malting grade model.
- Fusarium/DON disease pressure and the 48 lb/bu grain profile.
- The storage and spoilage model.
- Malting and feed market pricing.
