# Ornamental/sunflower cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-17-ornamental-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the ornamental sunflower exists as its own bunch-unit flower crop with a real pollination mechanic and an apiary contract surface, but the field card does not distinguish it from the oilseed sunflower in most places, and the hive card, bloom meter, grade inspector and bee-safe spray warning have no dashboard representation.

## What the prompt asks for

- Grow a cut-stem sunflower crop distinct from the oilseed sunflower everywhere it appears.
- Arrange pollination at bloom: a hired hive is a real input that improves stem and bloom quality.
- Cut at the bloom stage, grade bunches (a/b/c/cull) and keep them cool.
- Sell bunches to florist channels in stems and bunches, never bushels or pounds.
- Understand the shared disease/rotation pressure with other sunflowers and dry beans.
- Provide a field card with the cut-flower label, bloom meter, pollination chip, stem-quality display and water/N chips; a hive card with cost and lift; a cut review; a grade inspector; a cooler; a florist buyer panel; and a rotation warning.
- Warn before a bloom-time spray when hives are present, with dusk-or-skip options, and explain any pollination loss afterwards.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Label the crop as cut flowers, distinct from oilseed | partial | partial | no | The catalog name is "Ornamental sunflowers (cut stems)" (`sunflower_flowers.json:2-4`) and the Crop desk resolves catalog names (`crop-desk.tsx:742-751,1008`); the map and entity card use the raw `cropId` (`view-model.ts:129-148`), and the stand, pest and finance desks show `titleCase` = "Sunflower Flowers" beside the oilseed "Sunflower" (`field-stand-card.tsx:198`, `pest-desk.tsx:545`, `finance-desk.tsx:763`). |
| Arrange a hive with cost and lift | partial | partial | no | `manage_bees` is a specialist apiary tool (`src/farmbench/tools/livestock/apiary.ts:46`); pollination contracts render in the Neighbours desk (`neighbours-desk.tsx:285-290,630-665`); no hive action in the action catalog and no cost/benefit preview. |
| Visible pollination effect on stem/bloom | no | no | no | The pollination factor is computed and published only through `get_field_status`/`get_observation` tool data (`src/farmbench/tools/registry/observability.ts:789-830,2047-2052`); `pollinationPct` (`observe-views.ts:2726-2730`) is not in `protocol.ts` or the UI. |
| Cut at bloom | partial | partial | no | `maturity_stage: flowering` and three cut windows Jul-Sep (`sunflower_flowers.json:7-20`); cut state (`cutsThisYear`, `gddToNextCut`) is published (`observe-views.ts:2798-2815`) but not shown; the harvest form is generic. |
| Grade, cool, sell bunches | partial | partial | no | Flower enterprise budget panel (`finance-desk.tsx:727-771`), `settle_florist_demand` (`action-catalog.ts:887-892`), `hold_flowers` (`storage.ts:2383`); no grade inspector, cooler card or bunch price ladder. |
| Bunches, never bushels/pounds | partial | partial | no | Bunch is the canonical unit (`flower-contract.ts:26-32`) and mass paths refuse flower lots (`flower-enterprise.ts:45-80`); the generic previews and field card never state "bunches" or "stems" up front. |
| Shared Sclerotinia rotation pressure | partial | partial | no | The host group is real (`crop-quality.ts:1612-1640`: sunflower, dry_bean, sunflower_flowers and cut_flowers share `sclerotinia`); the rotation line shows only a generic reason (`crop-plan.ts:216-247`, `crop-desk.tsx:1039-1067`). |
| Bee-hazard warning at bloom spray | partial | partial | no | The Pest triage wizard adds a bloom/hive note (`pest-triage-wizard.tsx:186-202`); the engine enforces pollinator constraints (`application-constraints.ts:447-460,618,1550`) and hive notices (`bees.ts:1209,1709`), but the generic spray form carries no warning. |
| Season review of the hive payoff | no | no | no | The season recap has money, score and decision counts only (`season-recap.ts`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- Two crops that read almost the same: "Sunflower" (oilseed, `sunflower.json:3`) and "Sunflower Flowers" (`titleCase` of `sunflower_flowers`) appear in different desks with no persistent "cut flowers, not seed oil" label; only the Crop catalog card carries the full name.
- The pollination chip does not exist. `pollinationFactor` and hive shortfall live in a tool response, not on the field card, so the hive's effect is invisible at the moment of decision.
- The hive is a specialist tool: `manage_bees` is not in the Guided action catalog, and the apiary contracts are in the Neighbours desk with no cost-versus-stem-quality framing.
- Bee hazard is enforced but barely explained: only the Pest triage wizard mentions hives, while spraying from the field card or guided season flow skips the warning.
- No bloom meter or stem-quality display; `flowerCutting` is published and dropped, and stem length (`flower-quality.ts:88-100`, sunflower base 65 cm) is only visible if a lot happens to show it.
- The shared Sclerotinia host group raises a silent quality penalty (`refinedRotationQualityFactor`, `crop-quality.ts:658-680`) but the rotation chip never says "sunflower/dry bean share Sclerotinia".
- No grade ladder or bunch-count preview, and no cooler freshness; the flower enterprise panel shows margin and cuts but not bunches on hand or culls per crop (`finance-desk.tsx:761-769` vs `protocol.ts:1120-1135`).
- No season-review hive payoff, so the hive purchase is never judged against the stem quality it bought.

## Proposed UX

- **Field card** for `sunflower_flowers`: a "Cut flowers - not seed oil" subtitle with a sunflower-head glyph distinct from the oilseed icon, a bloom meter with stage and %, stem-quality stars with a number, pollination chip ("Hive nearby · +X%" / "No hive"), water and nitrogen stress chips, and days to the next cut.
- **Hive card** at first bloom: hive source (owned colony or pollination contract), cost, density, expected stem/bloom lift, and a "place before bloom" deadline. Place and Skip both recorded.
- **Cut review dialog**: bunch estimate, grade range, stem length, rain/wind risk, cooler-space check, and a hint that cuts are bunch-only.
- **Bee-safe spray prompt**: whenever a spray targets a blooming field with hives on or near it, the confirm dialog offers "Spray at dusk" or "Skip", and a later line explains any pollination impact.
- **Grade inspector** and **cooler card** shared with the cut-flower surface: a/b/c/cull descriptions, freshness shelf.
- **Florist buyer panel**: standing orders and $/bunch by grade; quantities always "bunches" or "stems".
- **Rotation warning** when planning after sunflower, ornamental sunflower or dry bean: a Sclerotinia chip with the shared-host explanation and the years-since count.
- Primary flow: plant → watch bloom → hive (or skip) → cut review → cut → grade → cool → sell → season review of the hive payoff.

## Data and server needs

- Project `pollinationFactor`, hive need and shortfall from the field observation into `FieldView`; expose `sunflower_flowers` cut windows from the catalog.
- Add a `PollinationView` (hives on farm, nearby colonies, contract offers, cost, expected factor) to `TurnContext` from the apiary projection (`protocol.ts:936`).
- Include `pollinationPct` and `flowerCutting` in the harvest explain block that the protocol already carries for other crops.
- Expose the rotation host group in `RotationAcceptanceView.reasons` (e.g. "shared Sclerotinia host: sunflower 2 seasons ago") from `ROTATION_PATHOGEN_HOST_GROUPS`.
- Typed bunch-unit fields in the sale and harvest previews; keep the `FLOWER_BUNCH_ONLY` refusal text.
- Surface a bee-hazard flag on spray previews from `pollinatorAllowed`/`pollinatorNoticeActive`.

## Accessibility

- Bloom and stem quality show numbers and words, not just icons; stars come with a numeric value.
- Bee-hazard warnings pair an icon, text and colour and are announced when the spray dialog opens.
- Keyboard path through hive, spray, cut, grade, cool and sell; all quantity labels read "bunches".
- Units are always spelled out; reduced motion keeps the bloom meter readable as a number.

## Player mental model and learnability

- **Prerequisites:** the student has grown a cut flower or a pollinated crop and knows a bunch lot can carry a grade.
- **Likely misconception:** this is the oilseed sunflower. The label "Ornamental sunflowers - cut flowers, not seed oil" must appear wherever the crop does, and every quantity must be stems or bunches.
- **First success:** place a hive before bloom, see stem quality improve, cut one bunch lot at open bloom and sell it to a florist.
- **Teaching order:** cut flowers versus seed oil, hives and stem quality, bloom-stage cutting, grading, the cooler, florist orders, shared Sclerotinia rotation pressure.
- **Safe practice:** the first block is guided - plant, watch, cut one bunch lot, sell - and the hive card shows cost and expected lift before placement.

## Usability risks

- **Spraying at bloom with hives present** - prevention: the bee-hazard warning appears on every spray entry point and offers "Spray at dusk or skip"; recovery: a pollination-impact line explains any grade loss.
- **Mixing the crop up with oilseed sunflower** - prevention: the cut-flower label and stem/bunch units everywhere; recovery: the lot card confirms the crop id and channel.
- **Cutting too early** - prevention: the bloom meter and cut review warn of short stems and tight blooms; recovery: the grade inspector explains the result.
- **Expecting a premium without pollination** - prevention: the pollination chip reads "No hive" beside the stem-quality outlook; recovery: a late hive is offered if the window allows.

## Emotional experience and pacing

- **Before:** cheerful ambition - growing sunshine by the stem.
- **During:** a bright, busy bloom-and-cut stretch with hives and weather to watch.
- **After:** pride in a full, tall bunch, or a clean lesson about timing.
- **Peak and ending:** the opened hive lifting stem quality is the peak; the florist sale ticket is the ending. Remove the feeling that these are just small oilseeds.

## Juice and feedback moments

- **Hive arrives** (Guided Farm level 2): bee glyphs cross the blooms and the stem-quality stars fill; reduced motion: stars and number; sound: opt-in buzz.
- **Bunch cut** (Guided Farm level 2): stems line up into a bunch with a grade preview; reduced motion: the bunch card appears; sound: opt-in snip.
- **Florist sale** (Guided Farm level 3 on the first sale, level 2 after): the price per bunch counts up by grade and ends on the settled value; reduced motion: final numbers highlighted; sound: opt-in register chime.

## Open questions

- Will a distinct label be enough to stop confusion with the oilseed crop across a whole season?
- Does the stem-quality star display communicate more than a single letter grade?
- How early must the hive deadline be stated so a missed hive feels fair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The crop is clearly labelled as cut flowers, distinct from oilseed sunflower, everywhere it appears.
- [ ] Pollination has a visible, explained effect on stem or bloom quality.
- [ ] All quantities are in stems or bunches, never bushels or pounds.
- [ ] Cutting is gated on the bloom stage and the reason for a block is shown.
- [ ] Cooler capacity and freshness are visible before and after a cut.
- [ ] Grades and prices are inspectable before sale.
- [ ] A bloom-time spray beside hives produces a clear warning and a consequence.
- [ ] The shared Sclerotinia rotation pressure appears in the rotation decision.
- [ ] Keyboard-only play completes the loop.

## Core dependencies (out of scope)

- A distinct crop id, stem/bunch unit and florist grades must exist in the catalog and server (`sunflower_flowers.json`, `flower-contract.ts`).
- The pollination-boost response and the bloom-stage cut gate must be live mechanics, not notices (`bees.ts`, `phenology.ts`).
- The cooler asset, bunch capacity and nightly stem decay are server-side systems (`infrastructure-assets.ts`, `flower-enterprise.ts`).
- The shared pathogen/rotation group must be exposed at plan time; the UI can only display the reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - Two crops that read almost the same: "Sunflower" (oilseed, `sunflower.json:3`) and "Sunflower Flowers" (`titleCase` of `sunflower_flowers`) appear in different desks with no persistent "cut flowers, not seed oil" label; only the Crop catalog card carries the full name. - still open
  - The pollination chip does not exist. `pollinationFactor` and hive shortfall live in a tool response, not on the field card, so the hive's effect is invisible at the moment of decision. - still open
  - The hive is a specialist tool: `manage_bees` is not in the Guided action catalog, and the apiary contracts are in the Neighbours desk with no cost-versus-stem-quality framing. - still open
  - Bee hazard is enforced but barely explained: only the Pest triage wizard mentions hives, while spraying from the field card or guided season flow skips the warning. - still open
  - No bloom meter or stem-quality display; `flowerCutting` is published and dropped, and stem length (`flower-quality.ts:88-100`, sunflower base 65 cm) is only visible if a lot happens to show it. - still open
  - The shared Sclerotinia host group raises a silent quality penalty (`refinedRotationQualityFactor`, `crop-quality.ts:658-680`) but the rotation chip never says "sunflower/dry bean share Sclerotinia". - still open
  - No grade ladder or bunch-count preview, and no cooler freshness; the flower enterprise panel shows margin and cuts but not bunches on hand or culls per crop (`finance-desk.tsx:761-769` vs `protocol.ts:1120-1135`). - still open
  - No season-review hive payoff, so the hive purchase is never judged against the stem quality it bought. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
