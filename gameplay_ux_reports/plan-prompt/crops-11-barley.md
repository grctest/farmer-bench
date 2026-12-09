# Barley (spring) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-11-barley.md` against the current FarmBench dashboard.

## Verdict

Partially supported - barley can be planted, fertilized, sprayed, harvested and sold through the generic chores, but the protein gauge, the four malting gates, DON risk, the premium-at-risk storage meter and the malting/feed market split are not represented.

## What the prompt asks for

- Teach the two-market reality: malting pays more only if protein, moisture, germination and overall quality stay in spec.
- Make nitrogen a visible protein lever with an overshoot warning, not a hidden formula.
- Show Fusarium/DON as a malting-grade killer.
- Keep the 48 lb/bu test weight and the 15% severe-moisture gate honest through harvest, storage and sale.
- Reward scouting heading weather and timing the fungicide.
- Provide a barley guide with a four-gate checklist, a protein gauge, a nitrogen planner, a heading spray card, a Field card, a harvest panel, a bin card with premium at risk, a two-channel market desk and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the barley guide with malting gates | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Protein gauge responding to N rate | no | partial | no | Generic `Fertilize a field` (`action-catalog.ts:63-71`); `get_malting_n_guidance` is a tool-browser entry; no gauge |
| Plant within the window | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`) |
| Scout heading weather / DON risk | partial | partial | no | Generic `Scout a field` (`action-catalog.ts:83-90`); alerts appear in the journal without protein/DON context |
| Fungicide at heading with suppression preview | partial | partial | no | Generic `spray` chore (`action-catalog.ts:72-81`); no window or expected DON reduction |
| Harvest with test weight, germination and 15% gate | no | partial | no | `harvest_field` form (`action-catalog.ts:101-110`) |
| Bin card with premium at risk | no | partial | no | Storage tools are Manual-only; no bin state in `TurnContext` |
| Malting versus feed channel with grade reason | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`); no channel comparison |

## Gaps

- No protein gauge or projected-protein band during grain fill; the N-to-protein link is invisible.
- No four-gate malting checklist (protein 9-12.5%, moisture ≤13.5%, germination ≥95%, cumulative quality ≥0.75) and no grade-reason sentence on a lot.
- DON risk is not surfaced as its own chip or harvest preview.
- No heading spray card tying humid weather to Fusarium risk, the window, cost and expected DON reduction.
- No bin card showing the malting premium melting away over storage days.
- No two-channel market desk with malting and feed side by side.

## Proposed UX

- **Barley guide**: a dual-market hero card ("Malting premium" beside "Feed floor") with the four malting gates as a checklist.
- **Protein gauge**: a band chart with feed below, malting in the green and overshoot above; the nitrogen rate is shown as the input that moves it, with a "too much N can cost you the premium" warning.
- **Nitrogen planner**: rate slider with a projected protein readout and a split-timing hint.
- **Heading spray card**: weather-driven Fusarium risk, spray window, cost and expected DON reduction.
- **Field card**: stage timeline, N/water stress, disease pressure, projected protein and a DON risk chip.
- **Harvest panel**: moisture, test weight (48 lb/bu), germination risk, 15% severe gate and drydown forecast.
- **Bin card**: moisture, temperature, days held and a "premium at risk" meter.
- **Market desk**: malting and feed channels side by side with grade reasons and the contract fallback.
- Primary flow: plant → N plan with protein preview → heading scout → fungicide decision → harvest gates → store cool → malting or feed route.

## Data and server needs

- `TurnContext`: projected protein, DON risk, germination estimate, malting-gate status, bin premium-at-risk, and malting/feed quotes with grade reasons.
- Protocol: `ProteinGaugeView`, `MaltingGateView`, `DiseaseRiskView` (DON), `PremiumAtRiskView`, `TwoChannelMarketView`.
- Routes: `GET /api/sessions/:id/fields/:fieldId/protein`, `GET /api/sessions/:id/storage`, `GET /api/sessions/:id/market`.
- Redactions: `records.ts` skips market (`records.ts:15-29`); `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`), so seeding data needs safe naming.

## Accessibility

- The protein gauge has a numeric readout and a text description ("11.2%: inside the malting band").
- Grade explanations are sentences listing all four gates.
- Charts have table alternatives and respect reduced motion.
- Units are always shown (%, lb/bu, ¢/bu); warnings pair icon, text and color.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can list the four malting gates after one season.
- [ ] The protein gauge visibly responds to the nitrogen rate before commitment.
- [ ] A DON event is explained and changes the lot's grade.
- [ ] Storage time visibly threatens the malting premium, and feed/malting channels show their grade reason and net price.

## Core dependencies (out of scope)

- The nitrogen-to-protein conversion and malting grade model.
- Fusarium/DON disease pressure and the 48 lb/bu grain profile.
- The storage and spoilage model.
- Malting and feed market pricing.
