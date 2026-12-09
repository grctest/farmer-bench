# Pumpkins - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-09-pumpkin.md` against the current FarmBench dashboard.

## Verdict

Needs core work - the generic plant/scout/harvest/sell chores exist, but the contract gate, hand-harvest crew costing, pollination card and cool-holding clock that make pumpkins a specialty crop have no representation in the dashboard.

## What the prompt asks for

- Teach that pumpkins are contract-gated, hand-harvested and pollination-critical, not a grain.
- Make the strongest pollination effect in the game legible: bloom, pollinators, fruit set.
- Show hand harvest as real labour: crew size, hours, cost.
- Make the holding window urgent: 7-14 days at 10-13 °C, chilling injury below 10 °C, no grain-bin logic.
- Cover the contract gate and the direct-market fallback.
- Provide a specialty guide with contract/hand-harvest/pollination badges and a holding profile, a contract gate card, a pollination card, a hand-harvest dialog, a cool-holding panel with shelf life, a lot card, a market desk and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the pumpkin guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Contract gate before planting | no | no | no | `Plant` is available whenever the tool is; no buyer check in `action-catalog.ts` or the dialog |
| Arrange pollination with fruit-set estimate | no | partial | no | Hive/apiary tools exist in the tool browser; no bloom status or fruit-set preview |
| Hand harvest with crew size, hours and cost | no | partial | no | `harvest_field` form (`action-catalog.ts:101-110`); no crew cost preview |
| Cool holding with shelf-life countdown | no | partial | no | `manage_storage`/`store_root_crop` are tool-browser entries; no holding panel or chilling-injury warning |
| Sell/deliver on contract with grade and bruising | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`); contract tools in the browser |
| Direct-market fallback after rejection | no | no | no | No contract or fallback surface |

## Gaps

- The planting action does not enforce or explain the buyer requirement, even though the engine has contract gating; a student can plant without a contract and discover the problem later.
- No hand-harvest dialog with crew, hours, cost per acre, expected pounds and weather window.
- No pollination card with hive coverage, bloom status, fruit-set estimate or bloom-spray warning.
- No cool-holding panel: shelf life, temperature setting, chilling-injury warning and days remaining are absent.
- No lot card with pounds, grade, bruising, holding age and contract/spot channel.
- No market desk or contract-rejection fallback.

## Proposed UX

- **Pumpkin guide**: a specialty-crop card with contract-gated, hand-harvest and pollination badges, plus a holding-profile card (10-13 °C, 70-75% RH, 7-14 days, no chilling below 10 °C).
- **Contract gate card**: when no buyer is signed, the Plant action is replaced by an explanation and a **Go to market desk** button.
- **Pollination card** at bloom: hive coverage, bloom status, fruit-set estimate and a warning if a spray is planned during bloom.
- **Hand-harvest dialog**: crew size with steppers, hours, cost per acre, expected pounds and the weather window.
- **Cool-holding panel**: shelf-life bar with a numeric countdown, temperature setting, chilling-injury warning below 10 °C and a **Deliver now** recommendation.
- **Lot card**: pounds, grade, bruising, holding age and the contract or spot channel.
- **Market desk**: contract delivery, direct/CSA and food hub, with the contract fallback explained.
- Primary flow: plan board → contract gate → sign buyer → plant → bloom pollination → hand harvest with crew cost → cool holding countdown → deliver or direct-market fallback.

## Data and server needs

- `TurnContext`: contract state per crop, bloom/fruit-set status, hive coverage, hand-labour capacity and crew cost, holding space with temperature/humidity/days, grade and bruising, direct-market prices.
- Protocol: `ContractGateView`, `PollinationView`, `HarvestCrewPreviewView`, `HoldingView` with shelf life and chilling risk, `ProduceLotView`.
- Routes: `GET /api/sessions/:id/contracts`, `GET /api/sessions/:id/fields/:fieldId/pollination`, `GET /api/sessions/:id/storage/holding`, `GET /api/sessions/:id/market`.
- Redactions: `records.ts` skips market and evidence (`records.ts:15-29`); contracts exist there only as ids, so terms must be projected explicitly.

## Accessibility

- The holding countdown is text plus a bar, never color alone.
- The crew dialog uses a plain number input with steppers and clear units.
- Temperature is shown in the player's chosen unit with the safety threshold named.
- Hand-harvest animation respects reduced motion; focus is trapped in the crew and holding dialogs.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that pumpkins need a buyer and hand labour.
- [ ] Pollination status and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds.
- [ ] Holding past the window or below 10 °C produces a clear, explained loss.
- [ ] A contract rejection offers a direct-market fallback.

## Core dependencies (out of scope)

- The strongest-pollination yield model.
- The produce holding and chilling-injury model.
- Contract-gated settlement and direct-market pricing.
- Hand-labour capacity and crew costing in the scheduler.
