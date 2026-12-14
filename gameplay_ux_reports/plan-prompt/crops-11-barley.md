# Barley (spring) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-11-barley.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - barley plants, stresses, harvests, stores and sells through the generic desks, and the engine already grades malting against protein, moisture, germination and DON, but the dashboard shows protein with no band, never shows germination or the heading-weather window, has no N planner, no malting-versus-feed gate and no premium-at-risk meter.

## What the prompt asks for

- Teach the two-market reality: malting pays more, but only inside protein, moisture, germination and quality specs.
- Make nitrogen a visible protein lever with an overshoot warning, not a hidden formula.
- Show Fusarium/DON as a malting-grade killer tied to heading weather and fungicide timing.
- Keep the 48 lb/bu test weight and the 15% severe-moisture gate honest through harvest, storage and sale.
- Reward scouting heading weather and timing the fungicide.
- Provide a barley guide with a dual-market hero card and the four-gate checklist, a protein gauge, an N planner, a heading spray card, a Field card, a Harvest panel, a bin card, a Market desk and an empty state.
- Every lot must show why it graded malting or feed.
- Keep Guided Farm teaching, Manual exact, and the AI cockpit honest about malting-versus-feed reasoning.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the barley guide with the four gates | partial | partial | no | The Crop guide card shows name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the dual-market card and gate checklist are absent even though the engine defines them (`crop-quality.ts:1866-1868,1892-1941`). |
| Protein gauge that responds to N | partial | partial | no | Protein appears only on a saleable lot's quality detail (`lot-quality.ts:123-125`) from `proteinPct` (`observation.ts:202`); there is no gauge, band or pre-plant N preview, and fertilize is a generic form (`action-catalog.ts:97-104`). |
| Nitrogen planner with overshoot warning | no | no | no | No surface shows a projected protein from a nitrogen rate; the engine converts N to protein at harvest (`crop-completion-harvest.ts:749-790`) but nothing previews it. |
| Heading spray and DON risk | partial | partial | no | Pest triage and spray are generic (`action-catalog.ts:106-114`, `pest-triage-wizard.tsx`), and mycotoxin risk appears only after the fact in lot quality (`lot-quality.ts:149-156`); the DON reject index is settled in the engine (`crop-completion-harvest.ts:960-1000`, `crop-quality.ts:1868`). |
| Harvest moisture, test weight and 15% gate | partial | partial | no | Harvest readiness uses one generic 15% rule (`crop-plan.ts:292-351`); test weight is printed on the lot (`lot-quality.ts:117-122`) but the 12.5-13% ideal band and the 48 lb/bu profile (`grain-handling.json:101-113`) are not in the harvest panel. |
| Store without melting the premium | partial | partial | no | Bins & dryer shows moisture and boolean heating badges (`crop-plan.ts:391-425`, `crop-desk.tsx:1180-1222`); holding days and window are in the passport (`lot-quality.ts:411-433`) but germination decline and premium at risk are not shown. |
| Route malting versus feed with a grade reason | partial | partial | no | Saleable lots show grade and net quote (`market-depth.tsx:52-250`) and the sale wizard is generic (`grain-sale-wizard.tsx:13-173`); the engine has separate malting premium and feed discount constants (`market-sale-paths.ts:713-714`) and a malting contract claim validator (`specialty-contracts.ts:449-472`) but no channel card shows them. |
| Empty state and season review | no | no | no | The catalog empty text is generic (`crop-desk.tsx:845-848`); the recap is money, score and decision counts with no malting line (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- Protein is shown as a bare number after the lot exists, with no 9-12.5% malting band, no feed/malting/overshoot zones and no link to the nitrogen that moved it (`lot-quality.ts:123-125`; `crop-quality.ts:1866`).
- No N planner: a student cannot see a projected protein before committing the rate, so the overshoot lesson happens only after the harvest (`crop-completion-harvest.ts:749-790`).
- Germination is never shown even though it is a settlement gate (`crop-quality.ts:1929-1930`) and decays in storage; it is not in `SALEABLE_LOT_KEYS` (`observation.ts:186-216`).
- DON risk is a post-hoc lot line, not a heading-weather forecast; the spray card does not show expected DON reduction (`crop-completion-harvest.ts:960-1000`).
- Test weight is on the lot but not in the harvest panel, and the 15% severe gate is not distinguished from the 12.5-13% ideal (`grain-handling.json:101-103`).
- No malting or feed channel card with the four gates as met/unmet, and no "why this grade" sentence listing protein, moisture, germination, quality or DON (`crop-quality.ts:1915-1938`).
- The malting premium and feed discount are engine constants (`market-sale-paths.ts:713-714`) that no UI compares, so routing feels like a lottery.
- No premium-at-risk meter for storage days, and no straw lot despite the `straw_yielding` flag (`crops/barley.json:72`).

## Proposed UX

- **Barley guide:** a dual-market hero card, "Malting premium" beside "Feed floor", with a four-gate checklist (protein 9-12.5%, moisture ≤13.5%, germination ≥95%, quality ≥0.75) each tagged met, unmet or unknown.
- **Protein gauge:** a band chart with feed below, malting in the green and overshoot above, the current projection marked as an estimate, and the nitrogen rate named as the input that moves it.
- **Nitrogen planner:** a rate slider with a projected protein readout, a "too much N can cost you the premium" warning and a split-timing hint, previewed before the fertilize form commits.
- **Heading spray card:** weather-driven Fusarium risk, the spray window, cost and expected DON reduction, with a clear no-spray consequence.
- **Field card:** stage timeline, nitrogen/water stress, disease pressure, projected protein and a DON risk chip.
- **Harvest panel:** moisture against 12.5-13%, test weight against 48 lb/bu, germination risk, the 15% severe gate and a drydown forecast.
- **Bin card:** moisture, temperature, days held and a premium-at-risk meter in days and dollars with a route-to-malting recommendation.
- **Market desk:** malting and feed channels side by side with the grade reason and the contract fallback; the lot line repeats ¢/bu.
- **Empty state:** "No barley yet - grow for a premium" with a plant link.
- Primary flow: plan board → N plan with protein preview → heading scout and spray → harvest panel → bin premium meter → route malting or feed → settlement.

## Data and server needs

- Project `proteinPct`, `germinationPct`, test weight and the malting grade reason onto the saleable lot and a dedicated malting view (`observation.ts:186-216`; `crop-quality.ts:1915-1938`).
- Expose the N-to-protein projection used at harvest (`crop-completion-harvest.ts:749-790`) as a read-only estimate in the fertilize preview.
- Add DON risk from the head-blight block (`crop-completion-harvest.ts:960-1000`) to the field card and spray preview.
- Carry the handling profile's ideal and severe moisture bands and test weight (`grain-handling.json:94-114`) into harvest readiness instead of the 15% constant (`crop-plan.ts:338-344`).
- Add malting and feed outlet data to the market projection (`SalesDeskView`, `protocol.ts:797-817`), show the premium and discount constants (`market-sale-paths.ts:713-714`) as labelled terms, and surface the malting claim status (`specialty-contracts.ts:449-472`).
- Project storage germination decline and premium at risk into `StorageLotView` (`protocol.ts:838-858`), which already carries storability, hold days and mycotoxin risk.

## Accessibility

- The protein gauge has a numeric readout and a sentence ("11.2%: inside the malting band"), not colour alone.
- Grade explanations are full sentences listing all four gates and which one failed.
- Units are always shown (%, lb/bu, ¢/bu), with tabular figures.
- Charts have table alternatives and respect reduced motion; the gauge needle falls back to the number.
- The N slider is keyboard-operable with a numeric input as the primary control.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a small grain and can read a moisture band, a test weight and a channel price.
- **Likely misconception:** more nitrogen is always more profit. The gauge must show the malting band and the overshoot that drops the lot to feed.
- **First success:** set an N rate, see protein land inside 9-12.5%, and route a lot to malting with the grade reason shown.
- **Teaching order:** two markets, the four gates, N as the protein lever, DON and heading weather, harvest moisture, storage risk, then channel routing.
- **Safe practice:** the N planner previews protein and malting risk before the rate is committed, and the feed channel is always a visible fallback.

## Usability risks

- **Pushing N until protein overshoots** - prevention: the gauge turns red and the planner warns before commitment; recovery: the feed fallback and next-year lesson are shown.
- **Ignoring humid heading weather** - prevention: the DON chip rises with the weather and the spray card shows expected benefit; recovery: a rejection explains the grade and the storage clean-up.
- **Storing malting barley too long** - prevention: the bin card's premium-at-risk meter shows days and dollars; recovery: it recommends routing to malting before germination drops.
- **Expecting malting without all four gates** - prevention: the guide checklist lists protein, moisture, germination and quality; recovery: the market desk names the failing gate.

## Emotional experience and pacing

- **Before:** optimistic - barley looks like easy money next to corn.
- **During:** a precise, slightly tense juggle of N, heading weather and harvest timing.
- **After:** pride at a malting premium, or a fair explanation of why it went feed.
- **Peak and ending:** the protein gauge settling in the green band is the peak; the malting-or-feed routing is the ending. Remove the feeling that the premium is a lottery.

## Juice and feedback moments

- **Protein gauge moves** (level 1): the needle tracks the N rate across feed, malting and overshoot bands; reduced motion: numeric readout only; sound: none.
- **Malting lot accepted** (level 3, milestone): the grade stamp lands and the premium line fills to the settled check; reduced motion: stamp and premium highlighted; sound: opt-in stamp thunk.
- **Premium-at-risk meter** (level 2): the storage meter drains in amber as days pass; reduced motion: static days and dollars; sound: none.

## Open questions

- Can a student feel the protein ceiling in one season, or does it need a split-field N trial?
- Is DON best taught as weather plus spray, or as a storage surprise?
- Does the four-gate checklist overwhelm, or does it make malting feel earned?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can list the four malting gates after one season.
- [ ] The protein gauge visibly responds to the nitrogen rate before commitment.
- [ ] A DON event is explained and changes the lot's grade.
- [ ] Storage time visibly threatens the malting premium.
- [ ] Feed and malting channels show their grade reason and net price.

## Core dependencies (out of scope)

- The nitrogen-to-protein conversion and malting grade model.
- Fusarium/DON disease pressure and the 48 lb/bu grain profile.
- The storage and spoilage model.
- Malting and feed market pricing.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - field risk chips
  - handling profile
- **Still open** (this report's own Gaps):
  - Protein is shown as a bare number after the lot exists, with no 9-12.5% malting band, no feed/malting/overshoot zones and no link to the nitrogen that moved it (`lot-quality.ts:123-125`; `crop-quality.ts:1866`). - still open
  - No N planner: a student cannot see a projected protein before committing the rate, so the overshoot lesson happens only after the harvest (`crop-completion-harvest.ts:749-790`). - still open
  - Germination is never shown even though it is a settlement gate (`crop-quality.ts:1929-1930`) and decays in storage; it is not in `SALEABLE_LOT_KEYS` (`observation.ts:186-216`). - still open
  - DON risk is a post-hoc lot line, not a heading-weather forecast; the spray card does not show expected DON reduction (`crop-completion-harvest.ts:960-1000`). - still open
  - Test weight is on the lot but not in the harvest panel, and the 15% severe gate is not distinguished from the 12.5-13% ideal (`grain-handling.json:101-103`). - still open
  - No malting or feed channel card with the four gates as met/unmet, and no "why this grade" sentence listing protein, moisture, germination, quality or DON (`crop-quality.ts:1915-1938`). - still open
  - The malting premium and feed discount are engine constants (`market-sale-paths.ts:713-714`) that no UI compares, so routing feels like a lottery. - still open
  - No premium-at-risk meter for storage days, and no straw lot despite the `straw_yielding` flag (`crops/barley.json:72`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
