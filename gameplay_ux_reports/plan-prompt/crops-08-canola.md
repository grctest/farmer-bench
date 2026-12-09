# Canola / rapeseed (spring) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-08-canola.md` against the current FarmBench dashboard.

## Verdict

Partially supported - canola can be planted, scouted, harvested and sold like the other crops, but the small-seed calibration lesson, the normal-low stand explanation, the explicit "no legume credit" panel, the self-heating bin and the oil-contract gates are missing.

## What the prompt asks for

- Teach that tiny seed changes everything: calibration, crusting risk, low expected stand and careful harvest settings.
- Make pollination dependence visible at flowering.
- Teach the negative rotation lesson: canola is an oilseed and gets no legume nitrogen credit or rotation bonus.
- Show small-seed self-heating risk in storage.
- Cover the specialty oil channel and its quality gates.
- Provide a canola guide, a rotation-credit panel, a planting dialog with fine-seedbed check and stand expectation, a Field card, a harvest panel, a bin card, a market desk and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the canola guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Rotation-credit panel ("no legume credit") | no | no | no | No rotation view; `TurnContext` has no rotation projection (`protocol.ts:647-671`) |
| Plant with 5.5 lb/ac, 0.65 stand and crusting risk | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); the form shows schema fields, not stand expectations |
| Flowering pollination card | no | no | no | No flowering status or hive context in the UI |
| Harvest with small-seed loss warning | no | partial | no | `harvest_field` form only (`action-catalog.ts:101-110`) |
| Store with self-heating risk | no | partial | no | Storage tools are Manual-only; no bin state |
| Sell with oil gates | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`); specialty oil tools are tool-browser entries |

## Gaps

- No rotation panel, and no explicit statement that canola receives no legume N credit; silence currently reads as a zero or a bug.
- The planting dialog does not present the low expected stand as normal, nor the crusting risk with small seed named as the cause.
- No pollination card or hive decision.
- No bin card with self-heating risk and a concrete recommendation.
- No lot card or market desk showing oil gates and why a premium was or was not earned.
- No empty state lesson ("small seed, big care").

## Proposed UX

- **Canola guide**: a "tiny seed" card (5.5 lb/ac, 0.65 stand), a pollination note and a prominent "Oilseed is not a legume" explainer with a before/after rotation diagram.
- **Rotation-credit panel**: if the previous crop was soybean, alfalfa or a cover mix, state "No legume N credit and no legume rotation bonus for canola" and show what the next crop would get instead.
- **Planting dialog**: fine-seedbed check, crusting risk, seed-rate conversion to pounds and bags, expected stand ("0.65 is normal for canola") and cost.
- **Field card**: stage timeline, stand count with a "low stand is normal" note, pollination status, water/N stress and disease pressure.
- **Harvest panel**: moisture against the 8-9% ideal and 8-10% safe band, 13% severe gate, shatter and small-seed loss warnings and settings guidance.
- **Bin card**: self-heating warning, moisture, temperature, days held and aeration.
- **Market desk**: commodity channels plus the specialty oil contract with quality gates and a reason line.
- Primary flow: early-spring plan → rotation warning → plant with stand expectation → flowering pollination → harvest settings → dry/store → oil or commodity sale.

## Data and server needs

- `TurnContext`: rotation predicate result per field (legume previous crop), expected stand and crusting risk, pollination status, bin state for small seeds, oil quality gates, and specialty contract terms.
- Protocol: `RotationCreditView` (with an explicit `legumeCredit: none` reason), `StandExpectationView`, `OilGateView`, `BinView`.
- Routes: `GET /api/sessions/:id/fields/:fieldId/rotation`, `GET /api/sessions/:id/storage`, `GET /api/sessions/:id/market`.
- Redactions: `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`), which would remove canola seed-rate fields unless renamed/whitelisted; `records.ts` skips market (`records.ts:15-29`).

## Accessibility

- The rotation diagram has a text equivalent.
- Tiny-seed numbers use clear decimals and units (lb/ac, seeds/ac, bags).
- Pollination and self-heating warnings use icon + text + color.
- Charts have table alternatives and honor reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why canola gets no legume credit.
- [ ] The planting dialog shows the low expected stand as normal, not as a failure.
- [ ] The hive decision shows cost and benefit before commitment.
- [ ] A damp canola bin visibly self-heats and loses value, and the oil premium is paid only when gates are met.

## Core dependencies (out of scope)

- The actual legume-credit predicate in the rotation logic.
- The tiny-seed stand, crusting and shatter models.
- The small-seed storage self-heating model.
- Pollination and specialty oil terms.
