# Winter wheat - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-04-winter-wheat.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the year-boundary carryover panel exists on the finance desk and the field observation already publishes vernalization fraction and straw fate, but no crop surface shows the two-year commitment, the vernalization meter, Feekes stages, the Fusarium window or a separate straw lot.

## What the prompt asks for

- Teach the two defining facts: winter wheat must overwinter to vernalize, and its harvest belongs to the next year.
- Make the long commitment safe to manage: always know what is in the ground, what it has cost and when it pays back.
- Turn the Day-365 boundary into a clear, non-scary transition with a carry-over recap rather than a silent reset.
- Show the Fusarium spray at heading as a real, timed decision with a suppression estimate.
- Give straw its own visible lot instead of letting it vanish.
- Provide a wheat guide, vernalization panel, Feekes growth strip, two-year commitment banner, year-boundary recap, dormant Field card, harvest panel and DON-aware market desk.
- Explain a warm-winter failure in plant terms and offer salvage options.
- Keep straw and grain income separate in the ledger, never blended.
- Keep the cash-flow split across years legible at planting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the winter wheat guide | partial | partial | no | The `Crop guide` card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); catalog traits beyond those are not projected (`observation.ts:1150-1167`). |
| See the two-year commitment at planting | partial | partial | no | The `Guided season` preview lists field, acres, stage, soil temp, water and GDD progress (`crop-season-wizard.tsx:34-82`); nothing states that harvest lands in the next year or splits cash flow. |
| Check vernalization | no | no | no | The field observation carries `vernalizationFraction` and `photoperiodFactor` (`observe-views.ts:2759-2767`), but no component reads them; `fieldStress` has no such chip (`crop-plan.ts:71-174`). |
| Survive the year boundary | partial | partial | no | The finance desk has a `Year boundary` panel with carryover groups and an opening-change table (`finance-desk.tsx:808-910`, `carryover-plan.ts`); there is no field-level recap. |
| Feekes stages and the Fusarium window | no | no | no | Field chips show a raw stage string only (`crop-plan.ts:166-171`); no stage strip and no heading spray window exists. The Fusarium pest profile is projected generically (`protocol.ts:986-992`). |
| Harvest with moisture and sprout preview | partial | partial | no | Generic mature-stage/GDD/15% readiness (`crop-plan.ts:292-351`); the settled quality split exposes moisture, test weight and damage (`observe.ts:850-854`); no 18-23% band, 16% severe gate or sprout warning. |
| Handle straw as its own lot | partial | partial | no | The field observation publishes `strawFate` (`observe-views.ts:2837`) and the equipment desk lists `ForageLotView`s with moisture, quality and combustion risk (`protocol.ts:1138-1150`); no straw toggle or straw card beside grain. |
| Store and sell with DON | partial | partial | no | Storage lot passport has mycotoxin risk index and sample-grade suspicion (`protocol.ts:838-858`, `storage-desk.tsx:364-440`); the market desk shows prices and contracts (`market-desk.tsx:606-640`) but no DON/protein/test-weight channel notes. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No "Still growing next year" tag, carried-cost line or year-boundary field recap: the finance carryover panel is the only boundary surface (`finance-desk.tsx:808-910`), and it does not mention fields.
- Vernalization data exists in the observation (`observe-views.ts:2759-2762`) but is invisible to the player - a pure presentation gap, not an engine gap.
- The harvest panel treats wheat like every other crop with a 15% gate; winter wheat's 18-23% band, 16% severe gate and sprout damage have no representation.
- Straw is only a raw field attribute and a forage-lot list; nothing on the harvest screen offers bale/leave or shows the two ledger lines.
- The Feekes 10.5.1 spray window is absent; the generic spray form cannot say "this is the heading window" or estimate suppression.
- Dormant-state copy and art do not exist; the Field conditions card looks the same in January as in June.
- The season recap shows `Year N` but has no cross-year cash flow or field asset line (`season-recap.ts:105-137`).
- The market desk has no per-crop grain channel notes (DON, protein, test weight), so a wet-year downgrade has nowhere to land.

## Proposed UX

- **Two-year commitment banner** at the top of the Field conditions card and in the planting dialog: "Planted this autumn, harvested next July. Costs now, revenue next year." A compact cash-flow strip splits autumn inputs, spring top-dress and harvest income by year.
- **Vernalization panel** on the Field card: a cold-hours meter with three plain states (needs more cold, satisfied, at risk after a warm winter), the current fraction, and a sentence describing what happens if it is not met.
- **Feekes growth strip**: named stages from emergence through tillering, dormancy, stem elongation, boot, heading, anthesis and grain fill, with the heading spray window highlighted and a suppression estimate when a product is selected.
- **Year-boundary recap card** at rollover: a dismissible inbox/modal card listing winter wheat still growing, its accumulated cost, expected harvest window and next step; the field stays on the map and the card is revisitable from the journal.
- **Dormant Field card** state: muted art and copy ("Dormant under winter cover; vernalization 62%"), winterkill/frost-heave chips, spring stress chips and harvest readiness.
- **Harvest panel**: moisture against the 18-23% band, a 16% severe gate, sprout-damage warning, DON note, and a straw toggle that creates the second lot.
- **Straw lot card** next to the grain lot: quantity, channel, price, clearly separate.
- Primary flow: autumn plan board → plant with two-year preview → dormant card with vernalization meter → boundary recap → spring top-dress → Feekes 10.5.1 spray → harvest with straw toggle → separate straw and grain sales → recap.

## Data and server needs

- Vernalization and photoperiod are already projected (`observe-views.ts:2759-2767`); add them to a typed `FieldDetailView` instead of only the raw field array.
- The carryover desk projection exists (`DeskViews.carryover`, `protocol.ts:954`) and powers `finance-desk.tsx:808-910`; extend it with a growing-crop group (field id, crop, carried cost, expected harvest) or add `YearBoundaryView` to `CropDeskView` (`protocol.ts:964-966`).
- Add harvest quality detail from `FieldExplainObservation` (`observe.ts:845-860`) to the crop desk so DON/sprout effects can be shown per field.
- Straw: `strawFate` is on the field (`observe-views.ts:2837`) and forage lots are typed (`protocol.ts:1138-1150`); the harvest form needs a straw argument and the ledger needs a second lot line.
- The market desk needs per-product channel terms (DON, protein, test weight) in the sales projection (`protocol.ts:800-804`).

## Accessibility

- The two-year timeline has a text summary and a table alternative, not just the cash-flow strip.
- The vernalization meter uses a label and a number, not only a color or fill.
- Year-boundary recaps are announced to screen readers and can be revisited from the journal.
- Dormant-state visuals respect reduced motion and stay readable in high contrast; units (°C, %, bu/ac, $) are consistent.

## Player mental model and learnability

- **Prerequisites:** the student has finished one summer crop year, knows a season boundary exists, and can read a growth-stage strip.
- **Likely misconception:** the crop is lost at Day 365. The year-boundary recap must count the field as an asset with its carried cost and harvest window, and the field tag must persist through the boundary.
- **First success:** plant in the Aug 25 - Oct 5 window, watch the vernalization meter fill through winter, and bring the field through the boundary intact.
- **Teaching order:** the two-year commitment, autumn planting, dormancy and vernalization, spring top-dress, the Feekes 10.5.1 spray, harvest, straw, then DON.
- **Safe practice:** the two-year cash-flow strip and the recap card rehearse the boundary before it happens, and field history stays inspectable all winter.

## Usability risks

- **Thinking the field vanished at the year boundary** - prevention: the "Still growing next year" tag and carried-cost line stay on the Field card; recovery: the recap card is revisitable from the journal.
- **Missing the heading spray window** - prevention: the Feekes strip highlights 10.5.1 and a spring reminder can be set; recovery: a Fusarium/DON explanation shows what the miss cost.
- **Confusing straw and grain income** - prevention: the straw toggle sits in the harvest panel and the lots stay separate; recovery: the ledger shows two lines, never one blended number.
- **Trusting a warm winter** - prevention: the vernalization meter warns early with three plain states; recovery: it explains poor heading and offers salvage forage, terminate or wait for a cold snap.

## Emotional experience and pacing

- **Before:** the long-game curiosity of sowing into next year.
- **During:** patience - a quiet dormant field, then a compressed spring of decisions.
- **After:** payoff or an honest lesson, with the boundary feeling like a milestone rather than a reset.
- **Peak and ending:** the summer harvest after a full year on the books is the peak; the next boundary's recap card is the ending. Remove anxiety about the Day-365 transition.

## Juice and feedback moments

- **Year-boundary recap** (level 3, milestone): the card sweeps through the field's carried cost and expected harvest, then dismisses to the field still on the map; reduced motion: static recap with the field highlighted; sound: opt-in page turn.
- **Vernalization meter** (level 1): cold hours tick up through winter with a state label that ends on the exact fraction; reduced motion: the same numbers; sound: none.
- **Heading spray window** (level 2): the Feekes strip pulses once at 10.5.1 with the suppression estimate; reduced motion: a static marker; sound: none.
- **Manual and AI cockpit:** level 1 or 0 - the same stage and window data as plain text in the form or log; no ceremony.

## Open questions

- Does the two-year cash-flow strip make the commitment clearer, or add a second thing to read at planting?
- Is a warm-winter failure best framed as salvage, or should the player be allowed to gamble on a cold snap by default?
- How much DON detail is useful before a wet year actually happens?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that winter wheat harvests in the next year.
- [ ] The year-boundary recap shows the growing field, its cost so far and its expected harvest.
- [ ] The Field card survives the boundary with its stand, stage and history intact.
- [ ] Vernalization appears as a progress meter with a plain-language explanation of failure.
- [ ] The Feekes 10.5.1 spray window is discoverable and its effect on Fusarium/DON is explained.
- [ ] Straw and grain appear as separate lots and separate ledger lines.
- [ ] A wet harvest shows sprout damage and DON as grade and dollar effects.

## Core dependencies (out of scope)

- The vernalization gating and cross-year stand persistence in the engine.
- The `year_offset` harvest scheduling and Day-365 save semantics.
- The Fusarium/DON disease model and straw byproduct registration.
- The grain-handling profile and market pricing.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - handling profile
- **Still open** (this report's own Gaps):
  - No "Still growing next year" tag, carried-cost line or year-boundary field recap: the finance carryover panel is the only boundary surface (`finance-desk.tsx:808-910`), and it does not mention fields. - still open
  - Vernalization data exists in the observation (`observe-views.ts:2759-2762`) but is invisible to the player - a pure presentation gap, not an engine gap. - still open
  - The harvest panel treats wheat like every other crop with a 15% gate; winter wheat's 18-23% band, 16% severe gate and sprout damage have no representation. - still open
  - Straw is only a raw field attribute and a forage-lot list; nothing on the harvest screen offers bale/leave or shows the two ledger lines. - still open
  - The Feekes 10.5.1 spray window is absent; the generic spray form cannot say "this is the heading window" or estimate suppression. - still open
  - Dormant-state copy and art do not exist; the Field conditions card looks the same in January as in June. - still open
  - The season recap shows `Year N` but has no cross-year cash flow or field asset line (`season-recap.ts:105-137`). - still open
  - The market desk has no per-crop grain channel notes (DON, protein, test weight), so a wet-year downgrade has nowhere to land. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
