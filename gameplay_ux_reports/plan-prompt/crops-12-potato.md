# Potatoes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-12-potato.md` against the current FarmBench dashboard.

## Verdict

Needs core work - the generic field chores can plant and harvest potatoes, but crop-scoped machine enforcement, the blight alert card, the cure countdown, the cellar loss clock and the next-season plow obligation have no representation, so the demanding storage chain cannot be played or learned.

## What the prompt asks for

- Teach the whole potato chain: plant, protect, harvest gently, cure, store cold, deliver on contract.
- Make crop-scoped machines a real requirement, not a recommendation.
- Show blight, PVY and blackleg pressure as weather-driven risks with spray windows.
- Make the cure and cellar clock legible: 10-14 days at 13-16 °C, then 4-10 °C at 90-95% RH, with 1-12% loss per 30 days.
- Show the mandatory next-season plow as a planned obligation.
- Grade honestly: US No.1 / US No.2 / sample.
- Provide a potato guide, blight alert card, machine gate, harvest panel, cure countdown, cellar dashboard, lot card/market desk, next-season obligation card and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the potato guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Plant with crop-scoped planter gate | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); machine is a schema field, and the UI does not explain a scope refusal |
| Blight alert card with spray window | partial | partial | no | Disease alerts can appear in the journal (`journal-panel.tsx:243-259`); no blight pressure, leaf-wetness hours or cost/benefit |
| Scout blight/PVY/blackleg | partial | partial | no | Generic `Scout a field` (`action-catalog.ts:83-90`) |
| Harvest with bruise/stone preview | no | partial | no | `harvest_field` form (`action-catalog.ts:101-110`) |
| Cure countdown (10-14 days, 13-16 °C) | no | partial | no | Cellar tools are tool-browser entries; no cure state or timer |
| Cellar dashboard with 30-day loss projection | no | partial | no | Storage tools exist but no cellar projection in `TurnContext` |
| Grade US No.1/No.2/sample on a lot card | no | partial | no | Inbox text or generic sell form; no structured lot card |
| Next-season plow obligation | no | no | no | No obligation card; deadlines exist but no potato-specific entry |

## Gaps

- The machine gate is invisible: a generic planter can be attempted, and a scope refusal arrives as an error code rather than an explanation with the correct machine and a hire option.
- No blight pressure model in the UI, no leaf-wetness hours, no spray-window cost/benefit.
- No cure timer or "why cure?" note, and no cellar dashboard with temperature, humidity, days in store, projected loss, grade trend and a deliver-now recommendation.
- No bruise/stone damage preview or cwt estimate at harvest.
- No next-season obligation card in the autumn plan.
- No lot card explaining the three grades.

## Proposed UX

- **Potato guide**: a "most demanding crop" card with the 200 lb/ac N reference, crop-scoped machine requirement, cure/cellar profile and contract gate.
- **Blight alert card**: weather-driven pressure, leaf-wetness hours, spray window and cost/benefit, with a **Spray now** action.
- **Machine gate**: the planter and harvester pickers accept only the potato machines; a generic machine is greyed out with a reason and a **Hire one** option.
- **Harvest panel**: expected cwt, stone/bruise warning, moisture and a vine-kill readiness check.
- **Cure countdown**: a 10-14 day timer at 13-16 °C with a "why cure?" note; finishing early raises projected rot.
- **Cellar dashboard**: temperature, humidity, days in store, projected 30-day loss, grade trend and a **Deliver now** recommendation.
- **Lot card / market desk**: US No.1 / No.2 / sample, bruise, blight, value and contract settlement.
- **Next-season obligation card**: the mandatory plow as a scheduled task in the autumn plan.
- Primary flow: plan board → machine gate → plant → blight scouting/spray → vine kill → harvest with bruise preview → cure → cellar dashboard → deliver on contract → plow obligation.

## Data and server needs

- `TurnContext`: blight/PVY/blackleg pressure, leaf-wetness hours, cure state and days, cellar temperature/humidity/days/loss projection, grade factors, machine scope and hire options, next-season obligation.
- Protocol: `BlightPressureView`, `CureView`, `CellarView`, `MachineGateView`, `PotatoLotView`, `ObligationView`.
- Routes: `GET /api/sessions/:id/fields/:fieldId/disease`, `GET /api/sessions/:id/storage/cellar`, `GET /api/sessions/:id/machinery`, `GET /api/sessions/:id/obligations`.
- Redactions: `records.ts` skips market and evidence (`records.ts:15-29`); cellar and contract state must be explicit projections.

## Accessibility

- Cure and cellar clocks are text plus a bar, with units (°C, %, days, % loss) spelled out.
- Machine gates explain themselves in plain language, not just a disabled button.
- Blight alerts pair icon, text and color.
- Charts have table alternatives and honor reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can state why potatoes must be cured before storage.
- [ ] A generic planter or harvester is refused with the correct machine named.
- [ ] Blight pressure is visible and a timely spray changes the outcome.
- [ ] The cellar dashboard projects the 30-day loss and recommends an action.
- [ ] Grade US No.1/No.2/sample is explained on the lot card, and the next-season plow appears as a real obligation.

## Core dependencies (out of scope)

- The blight/PVY/blackleg disease model and the cure/storability curve.
- Crop-scoped machine enforcement in the equipment catalog.
- Contract-gated settlement and potato market pricing.
- The mandatory next-season tillage rule in the engine.
