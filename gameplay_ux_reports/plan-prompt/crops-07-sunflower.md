# Sunflowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-07-sunflower.md` against the current FarmBench dashboard.

## Verdict

Partially supported - sunflowers can be planted, sprayed, harvested and sold through the generic chores, but the pounds-based units, the hive decision, the shared Sclerotinia rotation warning, the oilseed self-heating bin and the oil-contract gates are absent.

## What the prompt asks for

- Teach that sunflowers are sold in pounds, not bushels, and keep that unit honest from yield estimate to settlement.
- Make pollination a real decision: hives cost money and change seed set.
- Show the two-year rotation and the shared Sclerotinia risk with dry beans.
- Make oilseed storage feel different: damp sunflower self-heats fast.
- Cover the full loop from planting to a specialty oil contract.
- Provide a sunflower guide with a pound-based unit card, a pollination card, a Field card, a harvest panel with an 8-10% safe band and 15% severe gate, a bin card, a lot card, a market desk and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the sunflower guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Plant with pounds-based yield context | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); no pound units or hive option in the dialog |
| Arrange hive with cost and seed-set boost | no | partial | no | Hive tools exist in the tool browser (`assess_hive_siting`, apiary tools); no pollination card or boost preview |
| Spray with bee-hazard warning at bloom | partial | partial | no | Generic `spray` chore (`action-catalog.ts:72-81`); no bloom status or hive adjacency in the UI |
| Harvest with pound yield and moisture | no | partial | no | `harvest_field` form only (`action-catalog.ts:101-110`) |
| Dry/store with self-heating risk | no | partial | no | Storage tools are Manual-only; no bin card |
| Sell by the pound with oil-contract gates | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`); specialty contracts in the tool browser |
| Rotation chip naming shared Sclerotinia risk | no | no | no | No rotation view; disease alerts lack a cause |

## Gaps

- No pound-based unit treatment: the UI shows whatever the schema says, with no consistent lb/ac and ¢/lb labels.
- No pollination card: hive availability, placement advice, expected seed-set change and the bloom-spray warning are not shown.
- No rotation-history chip and no named shared Sclerotinia risk with dry beans.
- No bin card with an oilseed self-heating warning, and no drying recommendation.
- No lot card with pounds, test-weight basis, moisture, grade and "price is per pound".
- No market desk separating commodity channels from the specialty oil contract with its quality gates.

## Proposed UX

- **Sunflower guide**: a pound-based unit card ("Yield is lb/ac; price is ¢/lb"), a pollination explainer and a rotation card naming the shared Sclerotinia risk with dry beans.
- **Pollination card** at flowering: hive availability, cost, placement advice, expected seed-set change and a warning if a spray is planned during bloom.
- **Field card**: stage timeline including head development, pollination status, water/N stress, disease pressure and a rotation-history chip.
- **Harvest panel**: moisture against the 8-10% safe band, 15% severe gate, expected pounds and a header check.
- **Bin card**: oilseed self-heating warning, moisture, temperature, days held and aeration status.
- **Lot card**: pounds, test-weight basis, moisture, grade and a "price is per pound" line.
- **Market desk**: commodity channels beside the specialty oil contract with quality gates and premium.
- Primary flow: plan board → plant → flowering pollination card → hive decision → harvest (pounds, moisture) → dry/store with self-heating meter → sell by pound or oil contract.

## Data and server needs

- `TurnContext`: hive providers and costs, pollination status and seed-set effect, pound-based yield and price units, oil-contract gates, rotation history with shared pathogen pressure, bin state for oilseeds.
- Protocol: `PollinationView`, `PoundLotView`, `OilContractView`, `BinView` with self-heating.
- Routes: `GET /api/sessions/:id/fields/:fieldId/pollination`, `GET /api/sessions/:id/storage`, `GET /api/sessions/:id/market`.
- Redactions: `records.ts` skips market and evidence (`records.ts:15-29`); `redactSeeds` would strip any key containing "seed" from the observation (`observation.ts:22-36`), so hive/seed-set fields need safe names.

## Accessibility

- Pound and cent units are always spoken and displayed; an optional approximate bushel equivalent can be shown for learners.
- Pollination card and charts have text alternatives.
- Bee-hazard warnings pair icon, text and color.
- Tables sort by net dollars and announce units; reduced motion keeps the pollination diagram static.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why sunflowers are priced by weight and not by bushel.
- [ ] The hive cost and pollination boost appear together before commitment and in the season review.
- [ ] A bloom-time spray beside hives produces a clear warning and a consequence.
- [ ] A damp sunflower lot visibly self-heats and loses value, and the oil premium is paid only when gates are met.

## Core dependencies (out of scope)

- The pollination boost model and hive-density response.
- The pound-based oilseed profile and self-heating storage model.
- Shared pathogen pressure between sunflower and dry bean.
- Specialty oil contract terms and market pricing.
