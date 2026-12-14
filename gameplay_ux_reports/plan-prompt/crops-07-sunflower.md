# Sunflowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-07-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - lots carry units and grade and the apiary desk is projected, but no surface teaches pounds-not-bushels, prices a hive against expected seed set, or warns about oilseed self-heating as a distinct storage danger.

## What the prompt asks for

- Teach that sunflowers are sold in pounds, not bushels, and keep that unit honest from yield estimate to settlement.
- Make pollination a real decision: hives cost money and change seed set.
- Show the two-year rotation and the shared Sclerotinia risk with dry beans.
- Make oilseed storage feel different: damp sunflower self-heats fast.
- Cover the full loop from planting through a specialty oil contract.
- Provide a sunflower guide, pollination card, Field card, harvest panel, bin card, lot card, market desk and empty state.
- Show hive cost and pollination boost together before commitment, and check afterwards whether the boost paid for itself.
- Warn before a bloom-time spray beside hives and explain the pollination loss afterwards.
- Never show a silent bushel conversion; every quantity is in pounds with the unit visible.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the sunflower guide | partial | partial | no | The `Crop guide` card shows name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); no pound-based unit card or pollination explainer. |
| Plant in the May 1 - Jun 15 window | partial | partial | no | `plant` is a generic form (`action-catalog.ts:44-52`) and the `Guided season` preview lists field, acres, stage, soil temp and water (`crop-season-wizard.tsx:34-82`); no crop window. |
| Arrange a hive with cost and boost | partial | partial | no | The apiary desk is projected (`protocol.ts:936`, `observation.ts:628`), pollination contracts with `hivesRequired` render in the neighbours desk (`neighbours-desk.tsx:630-665`), and `manage_bees` exists in the tool browser; the action catalog has no hive action and no expected seed-set preview. |
| Spray warning beside hives at bloom | partial | partial | no | The pest triage wizard adds a bloom/hive note (`pest-triage-wizard.tsx:186-202`) and the engine label check emits pollinator adjacency (`work-order-label-checks.ts:215-240`); the generic spray form carries no bloom warning. |
| Rotation with shared Sclerotinia risk | partial | partial | no | Rotation hint and history verdict show generic continuous-crop/pathogen reasons (`crop-plan.ts:216-247`, `crop-desk.tsx:1039-1067`); no sunflower↔dry-bean shared-pathogen chip. |
| Harvest pounds and moisture | partial | partial | no | Generic mature/GDD/15% readiness (`crop-plan.ts:292-351`); settled `qualitySplit` has moisture/test weight (`observe.ts:850-854`) but no pounds-based yield preview and no 8-10% band or 15% severe gate. |
| Store damp oilseed safely | partial | partial | no | Structure risk summary (heating/wet holding/sample grade) and lot fields are typed (`protocol.ts:819-858`), the dryer asset is projected (`protocol.ts:996-1008`) and `storage-desk.tsx:157-208` prints hints; no oilseed-specific self-heating meter or drying action in the crop desk. |
| Sell by the pound with oil gates | partial | partial | no | Price board and contracts (`market-desk.tsx:606-640`, `market-desk.tsx:707`), lot unit is typed (`protocol.ts:842`); no ¢/lb unit line or oil-contract quality gate card. |
| Season review of the hive payoff | no | no | no | The season recap is money, score and decision counts (`season-recap.ts:295-304`); no pollination or hive payback line. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No pound-based unit story: seed rate units come from the catalog (`observation.ts:1150-1167`), lots carry `unit` (`protocol.ts:842`), but nothing says "yield in lb/ac, price in ¢/lb" or prevents a reader from assuming bushels.
- Test weight is settled in the field explain block (`observe.ts:852-854`) but the lot card has no test-weight basis, so the pound basis is unverifiable at sale.
- Hive cost and seed-set boost are never shown together; the apiary desk and pollination contracts are elsewhere and read-only.
- The bloom-spray warning is trapped inside the pest triage wizard; spraying from the Field card or the Guided season flow skips it.
- Shared Sclerotinia risk is not surfaced; the dry-bean pest profile exists in the pest desk projection (`protocol.ts:986-992`) but the rotation chip does not connect it to sunflower.
- Storage risk is boolean: `siloHeatingRisk`/`heating` badges (`crop-plan.ts:391-425`) with no fast-rising oilseed meter, no temperature trend and no recommendation sentence.
- Harvest readiness uses a generic 15% gate; sunflower's 8-10% safe band and 15% severe gate are absent.
- No oil-contract gate card and no season-review hive payback.

## Proposed UX

- **Sunflower guide**: a pound-based unit card ("Yield is measured in lb/ac; price in ¢/lb"), a pollination explainer and a rotation card naming the shared Sclerotinia risk with dry beans.
- **Pollination card** at flowering: hive availability from the apiary desk, hive count, placement advice, hive cost and expected seed-set change side by side, and a warning if a spray is planned during bloom.
- **Field card**: head-development stages, pollination status, rotation-history chip, water/nitrogen stress and disease pressure.
- **Harvest panel**: moisture against the 8-10% safe band, a 15% severe gate, expected pounds (never a bushel conversion) and a header check.
- **Bin card**: oilseed self-heating warning first, then moisture, temperature, days held and aeration status with a plain recommendation (dry, aerate or sell now).
- **Lot card**: pounds, test-weight basis, moisture, grade and a repeated "price is per pound" line.
- **Market desk**: commodity channels beside the specialty oil contract with its quality gates and premium.
- **Season review**: hive cost vs seed-set boost, with a paid-for-it verdict.
- Primary flow: plan board → plant → flowering pollination card → bee-safe spray timing → harvest in pounds → bin self-heating check → oil or spot sale → hive payoff review.

## Data and server needs

- The lot unit and grade are already typed (`StorageLotView`, `protocol.ts:838-858`); add a test-weight basis and a per-pound price field to the sales projection (`protocol.ts:800-804`).
- The apiary desk is bounded (`DeskViews.apiary`, `protocol.ts:936`); add a `PollinationView` (hives, cost, expected seed-set delta) and expose `manage_bees` through a Guided Farm action.
- Project `qualitySplit.testWeight` and `pollinationPct` (`observe.ts:850-858`) into the lot and harvest surfaces.
- Shared pathogen pressure needs a rotation reason from the engine (the `RotationAcceptanceView.reasons` already exists, `protocol.ts:1074-1084`); the UI can only display it.
- A drying/aeration action is missing from `action-catalog.ts`; the storage risk flags exist but there is no verb to act on them.
- Specialty oil contract gates need term fields in the sales projection (`protocol.ts:800-804`).

## Accessibility

- Pound and cent units are always spoken and displayed; a settings toggle can show an approximate bushel equivalent for learners.
- The pollination card and charts have text alternatives.
- Bee-hazard warnings pair icon, text and color.
- Tables sort by net dollars and announce units; the self-heating meter is readable without color.

## Player mental model and learnability

- **Prerequisites:** the student has grown an oilseed or a pollinated crop and knows a lot is sold by grade and moisture.
- **Likely misconception:** sunflowers sell like grain by the bushel. The lot card and market desk keep "pounds × ¢/lb" visible from yield estimate to settlement.
- **First success:** rent one hive at flowering, see the expected seed-set boost priced against the hive cost, then sell a lot by the pound.
- **Teaching order:** pounds not bushels, pollination and hives, the two-year break and shared Sclerotinia risk with dry beans, drying and storage, then the oil contract.
- **Safe practice:** the hive preview shows cost and expected pounds before commitment, and the season review checks whether the boost paid for itself.

## Usability risks

- **Spraying during bloom beside hives** - prevention: the bee-hazard warning appears before confirmation on every spray entry point; recovery: a pollination-impact journal line explains the loss.
- **Storing damp sunflower like grain** - prevention: the bin card leads with the oilseed self-heating warning; recovery: it recommends drying, aeration or immediate sale with discounts.
- **Assuming the oil premium is banked** - prevention: the contract card lists its quality gates as met or unmet; recovery: a rejection shows the reason and the spot fallback together.
- **Reading a bushel number that isn't there** - prevention: every quantity is in pounds, with a settings-only approximate equivalent; recovery: the lot card repeats "price is per pound".

## Emotional experience and pacing

- **Before:** the visual pleasure of a flowering field.
- **During:** busy, hands-on decisions - hives, bloom spray timing, harvest settings.
- **After:** satisfaction at a heavy lot, or a sharp lesson about a damp bin.
- **Peak and ending:** the pollination card at full bloom is the peak; the oil-contract settlement is the ending. Remove the feeling that hives are a decorative purchase.

## Juice and feedback moments

- **Hives arrive** (level 2): bees drift across the head sprites and the expected seed-set number rises to its settled estimate; reduced motion: a hive icon and the number; sound: opt-in soft buzz.
- **Harvest pounds count** (level 3, milestone): the lot counter rolls up in pounds and moisture settles exactly on the engine value; reduced motion: final values highlighted; sound: opt-in rustle.
- **Bin self-heating** (level 2): the temperature line climbs in amber; reduced motion: static number; sound: none.
- **Manual and AI cockpit:** level 1 or 0 - hive and pound values appear as plain numbers in the form or log, with no buzz or celebration.

## Open questions

- Is "¢/lb" legible to a student who has only sold in bushels, or does it need a worked example?
- How strong should the pollination boost feel before hives become a no-brainer purchase?
- Does the shared Sclerotinia risk with dry beans actually change a plan decision, or is it trivia?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why sunflowers are priced by weight and not by bushel.
- [ ] The hive cost and pollination boost appear together before commitment and in the season review.
- [ ] A bloom-time spray beside hives produces a clear warning and a consequence.
- [ ] The shared Sclerotinia risk with dry beans appears in the rotation decision.
- [ ] A damp sunflower lot visibly self-heats and loses value.
- [ ] Specialty oil settlement only pays the premium when its quality gates are met.

## Core dependencies (out of scope)

- The pollination boost model and hive-density response.
- The pound-based oilseed profile and self-heating storage model.
- The shared pathogen pressure between sunflower and dry bean.
- Specialty oil contract terms and market pricing.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - No pound-based unit story: seed rate units come from the catalog (`observation.ts:1150-1167`), lots carry `unit` (`protocol.ts:842`), but nothing says "yield in lb/ac, price in ¢/lb" or prevents a reader from assuming bushels. - still open
  - Test weight is settled in the field explain block (`observe.ts:852-854`) but the lot card has no test-weight basis, so the pound basis is unverifiable at sale. - still open
  - Hive cost and seed-set boost are never shown together; the apiary desk and pollination contracts are elsewhere and read-only. - still open
  - The bloom-spray warning is trapped inside the pest triage wizard; spraying from the Field card or the Guided season flow skips it. - still open
  - Shared Sclerotinia risk is not surfaced; the dry-bean pest profile exists in the pest desk projection (`protocol.ts:986-992`) but the rotation chip does not connect it to sunflower. - still open
  - Storage risk is boolean: `siloHeatingRisk`/`heating` badges (`crop-plan.ts:391-425`) with no fast-rising oilseed meter, no temperature trend and no recommendation sentence. - still open
  - Harvest readiness uses a generic 15% gate; sunflower's 8-10% safe band and 15% severe gate are absent. - still open
  - No oil-contract gate card and no season-review hive payback. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
