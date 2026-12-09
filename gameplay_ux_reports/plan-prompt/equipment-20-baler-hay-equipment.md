# Baler + hay equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-20-baler-hay-equipment.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - baling is only a raw work-order operation in Manual, with no moisture gauge, bale-lot quality, combustion alert or contractor comparison.

## What the prompt asks for

- Make moisture the star: cut at 20-30%, bale at 15-18%, and mark the danger zone above that.
- Make spontaneous combustion an understandable, preventable Night risk with a visible consequence.
- Make the contractor alternative an honest economic comparison, not a hidden default.
- Make bale quality, storage capacity and feed value visible downstream.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every bale job traceable by field, moisture and lot quality.
- Provide a "Hay is ready?" card, Baling Planner, combustion alert, contractor compare, bale-lot quality card, storage panel and bale log.
- Support a moisture policy for crew execution and an AI decision view comparing cautious and eager models.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bale a field | no | partial | no | `bale_straw` / `bale_forage` are work-order operations (`work-orders.ts:83-92`); no Guided action maps them |
| Test moisture / gauge | no | no | no | No moisture test tool or gauge is registered in the UI |
| Safe-band teaching | no | no | no | 15-18% and 20-30% are not stated anywhere |
| Bale-lot quality card | no | no | no | Forage lots appear only as inventory aggregates (`holdings-card.tsx:119-138`) |
| Combustion alert with actions | no | partial | no | Engine notices surface as generic alerts/inbox text (`evidence-lists.tsx:143-239`) |
| Contractor compare | no | partial | no | Contractor tools exist elsewhere but no own-vs-hire comparison is rendered |
| Storage capacity / full notice | no | partial | no | Inventory totals are listed; no capacity bar or full-store notice |
| Baler condition / repair / lay-up | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`); separate tool forms |
| Bale log by field and lot | partial | partial | no | Local journal and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No baling entry point in Guided Farm.** The only path is Manual: search the tool browser for a work-order tool, then fill the operation by hand.
- **No moisture surface.** There is no gauge, no pre-bale reading and no verdict; the engine computes lot moisture (`forage.ts:214-235`) but it is not projected to the UI.
- **Lots are invisible.** Bale count, average moisture, grade, feed value, storage location and combustion badge never reach a card; inventory only shows product totals.
- **Combustion is a log line.** A heating lot produces a generic notice, not an alert with open/move/discard actions and their costs.
- **No contractor compare.** The player cannot see own cost (diesel, hours, wear) versus the contractor fee with a recommendation.
- **Storage-full handling is hidden.** The job may queue or fail, but there is no capacity bar or "clear storage / sell bales" next step.
- **Rain haircut is invisible.** A rained-on windrow does not warn before baling.
- **AI review is absent.** Moisture at decision time, bales made and combustion outcome are not inspectable per step.

## Proposed UX

- **"Hay is ready?" card** on a field with a curing windrow: moisture gauge with three labelled bands (too wet / safe 15-18% / still curing), weather forecast and a bale-now / wait verdict.
- **Baling Planner:** windrow picker, moisture gauge, forecast, contractor price, operation toggle (forage or straw), bale size/density if exposed, and a live preview with bales, acres, hours, diesel, cost, expected lot quality and a combustion-risk badge.
- **Bale-lot card:** bales, average moisture, quality grade, feed value, storage location, combustion-risk badge, and sell / feed / discard actions.
- **Combustion alert:** "Lot A is heating - 41 °C. Open the stack or move it before it smolders." with actions and costs.
- **Contractor compare:** own cost versus fee, with an explained recommendation.
- **Storage panel:** capacity bars, lot table with sortable columns and a full-store notice.
- **Primary flow:** field card "Cut 2 days ago - moisture 22%, rain tomorrow" -> test -> planner verdict -> preview -> Bale -> bales enter storage with a grade -> Night risk flag if wet.

## Data and server needs

- Expose forage/bale lots with id, kg, bales, moisture, grade, storage location and combustion risk in `TurnContext.inventory` (currently aggregated, `observation.ts:112-148`).
- Promote the baler's stored moisture/quality data and the combustion notice into a typed `BaleLotView`.
- Add a moisture-read verb or a pre-bale estimate from the engine; if only post-bale moisture is known, label the gauge as an estimate and do not pretend it is measured.
- Add storage capacity and used space to the context.
- Return typed `bale_forage` / `bale_straw` preview details (bales, moisture verdict, quality drop, combustion risk, diesel, hours, cost).
- Include contractor fee and avoided hours/wear in the preview when the contractor path is chosen.

## Accessibility

- Moisture test and bale actions are reachable in order; the gauge has a text verdict.
- The gauge uses labels and patterns, not red/green alone.
- Combustion alerts are not colour-only and persist until resolved.
- Reduced motion removes windrow and gauge animation.
- Units are shown (%, bales, ac, h, L, hp, m); moisture is explained ("lower is drier").
- Storage lots are a table with sortable columns.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The safe band (15-18%) and harvest range (20-30%) are explained in the UI.
- [ ] Baling above the safe band previews a quality drop and combustion risk.
- [ ] A wet lot produces a visible Night consequence with recovery actions.
- [ ] The contractor alternative shows its fee and the costs it avoids.
- [ ] Bales, quality, storage and cash each change exactly once.
- [ ] Full storage blocks the job with a clear next step.
- [ ] The bale log is inspectable per field and lot.

## Core dependencies (out of scope)

- The exact moisture-to-quality, combustion probability, feed value and contractor pricing math are engine-owned.
- Working width, tractor requirement and bale sizes come from the catalog/engine.
- A moisture-test verb and pre-bale moisture signal must come from the engine; if they are not live, show post-bale moisture and quality as read-only feedback instead of a fake gauge.
- A baler calibration control should exist only if the engine consumes it.
- Repair quotes, downtime and auction economics are engine numbers.
