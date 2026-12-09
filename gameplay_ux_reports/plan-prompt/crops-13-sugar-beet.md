# Sugar beets - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-13-sugar-beet.md` against the current FarmBench dashboard.

## Verdict

Needs core work - the field can be planted, irrigated and lifted with generic tools, but the cooperative contract gate, clamp dashboard, sugar/tare delivery ticket, value-factor explainer and crop-scoped lifter have no UI, so the coop season cannot be understood or managed.

## What the prompt asks for

- Teach the cooperative contract: one buyer, fixed terms, grade is sugar versus tare.
- Make the long season and 1,550 GDD commitment legible, with the second-highest heat need and a late harvest.
- Show the clamp as a living store: 10-30 days with frost protection, quality falling over time.
- Make the crop-scoped defoliator-lifter a real requirement and the next-season plow a real obligation.
- Explain the 0.75-1.2 value factor and why a high value factor may not lift cash if the coop price caps settlement.
- Provide a coop-only guide, contract card, defoliation scheduler, Field card with sugar/tare estimates, lift panel with machine scope, clamp dashboard, delivery ticket, next-season plow card and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the beet guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Coop contract gate before planting | no | no | no | `Plant` is enabled by tool availability only (`action-catalog.ts:44-52`); no buyer check or explanation |
| Defoliation scheduler with sugar trade-off | no | partial | no | Defoliation tools exist in the tool browser; no date picker with sugar trade-off or frost overlay |
| Field card with sugar and tare estimates | partial | partial | no | Tile shows crop/stage only (`view-model.ts:72-88`); no sugar or tare projection |
| Lift with crop-scoped lifter check | partial | partial | no | Generic `harvest_field` (`action-catalog.ts:101-110`); a scope refusal would be an error code |
| Clamp dashboard with frost protection | no | partial | no | Storage tools exist; no clamp days, temperature, cover, frost status or sugar/tare trend |
| Delivery ticket with value factor | no | partial | no | Settlement appears as inbox text if at all; no structured ticket or "why this value factor" expander |
| Next-season plow obligation | no | no | no | No obligation card in the UI |

## Gaps

- No coop contract card or planting gate: a student can plant without a buyer and only meet the problem at delivery.
- No long-season strip or GDD progress, no sugar/tare estimates, no frost-risk overlay.
- No clamp dashboard: days held, temperature, cover, frost protection, projected sugar decline and tare rise are invisible.
- No delivery ticket showing sugar %, tare %, value factor, grade and the settled check, and no explanation of the capped price.
- The crop-scoped lifter is not explained; the next-season plow is not scheduled.
- No empty state ("coop season" lesson).

## Proposed UX

- **Sugar-beet guide**: a coop-only hero card ("One buyer, one contract"), a 1,550 GDD long-season strip, a clamp profile card and a plow obligation note.
- **Contract card**: fixed terms, volume and delivery window; the gate explains that planting beets needs a coop buyer and links to the market desk.
- **Defoliation scheduler**: date picker with a sugar-build trade-off, machine/hire choice and a frost-risk overlay.
- **Field card**: stage timeline (planted → emergence → vegetative → root bulking → mature), water/N stress, sugar estimate, tare estimate and frost risk.
- **Lift panel**: expected tonnes, root breakage, tare and a machine-scope check for the defoliator-lifter.
- **Clamp dashboard**: days held, temperature and cover, frost-protection status, projected sugar and tare change, and a **Deliver now** recommendation.
- **Delivery ticket**: sugar %, tare %, value factor, grade and settled check with a "why this value factor" expander that explains the cap.
- **Next-season plow card**: a scheduled obligation in the autumn plan.
- Primary flow: plan board → coop contract → plant → season strip and estimates → defoliate → lift with scope check → clamp with frost watch → delivery ticket → plow obligation.

## Data and server needs

- `TurnContext`: coop contract state and terms, GDD progress, sugar/tare estimates, clamp state (days, temperature, cover, frost, projected quality), value factor and settlement, machine scope and hire option, next-season obligation.
- Protocol: `CoopContractView`, `BeetQualityView`, `ClampView`, `DeliveryTicketView`, `MachineScopeView`.
- Routes: `GET /api/sessions/:id/contracts`, `GET /api/sessions/:id/fields/:fieldId/quality`, `GET /api/sessions/:id/storage/clamp`, `GET /api/sessions/:id/market/settlement`.
- Redactions: `records.ts` skips market and evidence (`records.ts:15-29`); settlement data must be an explicit projection.

## Accessibility

- Sugar and tare are shown with units and explained in plain language.
- The clamp countdown is text plus a bar, not color alone.
- Machine gates explain themselves in plain language.
- Charts have table alternatives and respect reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that sugar beets are sold only through the cooperative.
- [ ] Sugar and tare are visible and explained before delivery.
- [ ] The clamp shows holding days, frost protection and quality decline.
- [ ] The value factor is explained on the delivery ticket.
- [ ] The crop-scoped lifter is enforced with a clear reason and a hire option, and the next-season plow is a real obligation.

## Core dependencies (out of scope)

- The sugar/tare quality model and clamp storability.
- Cooperative contract settlement and the value-factor cap.
- Crop-scoped machine enforcement.
- The mandatory next-season plow rule.
