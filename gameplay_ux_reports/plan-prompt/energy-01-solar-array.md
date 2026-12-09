# Solar array - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-01-solar-array.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - a student can convert an empty field and settle the contract through generic tool forms, but the energy site card, generation breakdown and separately labelled export cheque the prompt builds around do not exist.

## What the prompt asks for

- Convert an eligible field into a solar site deliberately, knowing capital and the decommission obligation.
- Explain generation as capacity x performance ratio x daily solar radiation.
- Keep the annual contracted settlement and grid export as two separate, traceable income streams.
- Show weather regimes changing a season's output.
- Keep the site healthy through storms and condition loss.
- Explain ineligible fields, site caps, insufficient cash and duplicate settlement with a next action.
- Keep site NAV, cash and meter durable across save and year boundary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Convert a field to solar | partial | partial | partial | `convert_field_to_energy` specialist form with a technology enum (`src/farmbench/tools/registry/diversification.ts:191`) |
| Eligibility chip and field naming | no | no | no | Field select in `action-dialog.tsx`; ineligibility only returns a server code |
| Build preview (capital, decommission, payback) | partial | partial | no | `PreviewResults` shows changed sections and primitive details only |
| Energy site card (capacity, condition, meter) | no | no | no | No holdings card; sites appear only as ids in `records-dialog.tsx` |
| Generation breakdown with weather regime | no | no | no | `energyExport` is observed (`observe-views.ts:1267-1277`) but not projected; `WeatherView.days` carries `solarMj` |
| Settle annual contract | yes | yes | partial | `settle_energy_contracts` specialist tool |
| Sell export separately | yes | yes | partial | `sell_power_export` / `settle_power_export` tools |
| Settlement receipt / duplicate refusal | no | partial | no | Inbox text only; duplicate returns an explained code |
| Storm damage and repair path | partial | partial | no | Structure condition is in the observation, repair tools are generic |

## Gaps

- No Energy card in `shop-dialog.tsx`: the equipment tab opens `buy_machine` only, so a solar conversion is discoverable only by searching the More Tools index.
- `farm-board.tsx` has no energy overlay and no eligibility state; a converted field simply disappears from cropping without a visible site.
- `selected-entity.tsx` has no site summary: capacity, condition, performance ratio, today's solar radiation, season kWh or settlement due date.
- Generation is never explained. The `energyExport` slice and `WeatherView.days.solarMj` exist but `view-model.ts` ignores them.
- Settlement and export are two raw tools with no relationship shown; the receipt and the "already settled" state live only in inbox text.
- Storm damage is only visible indirectly through structure records; no alert or inspect action is offered in the game surfaces.

## Proposed UX

- **Shop > Energy tab** with a Solar card: icon, "12 kW/acre", capital, expected annual revenue, "requires an empty field" and a decommission note.
- **Eligibility chips** on fields in the farm map: green "Eligible - empty", amber "Has a standing crop", amber "Already an energy site", each linking to the fix.
- **Build preview dialog**: capital, decommission estimate, expected annual kWh band, payback in years, and a plain note that the site replaces crop land.
- **Energy site card** in a holdings rail: condition gauge with text value, capacity, performance ratio, today's solar (MJ/m2), season kWh, settlement due date and export meter balance, with Settle and Sell export buttons.
- **Generation breakdown popover**: "12 kW/ac x 0.8 x 14.2 MJ = X kWh today" plus the named weather regime.
- **Settlement receipt** in the inbox: metered kWh, floor applied or not (with plain words), payment, and an "already settled" state.
- Primary flow: notice an empty field -> Energy tab -> compare -> convert (preview + confirm naming the field) -> site card appears -> daily generation -> settle -> export -> receipts.

## Data and server needs

- Project energy sites (field/site id, technology, acres, capacity kW, condition, settledYear, meterKwh) from `state.extendedSystems?.diversified` and structures into `TurnContext`; add an `EnergySiteView` to `src/_elysia/app/src/protocol.ts`.
- Project the existing `energyExport` slice (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`) and the power seam (`gridUp`, cause, outage days) so the meter and outage states are honest.
- `WeatherView.days` already carries `solarMj`; reuse it for the sparkline and breakdown.
- Expose `get_power_status` as a card/record rather than a raw tool, and add named preview details for `convert_field_to_energy`.
- No new route is required: `GET /api/sessions/:sessionId` already returns the context; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- Generation is announced with units and the regime name; charts have a data table and text summary.
- Keyboard path from map to site card to settlement; condition and eligibility use text plus icon, not color alone.
- Reduced motion keeps the sparkline static; numbers are tabular.

## Acceptance criteria

- [ ] A student can convert a field and see the site on the map without reading JSON.
- [ ] The build preview shows capital, decommission liability and expected revenue before confirmation.
- [ ] Generation is explained as capacity x performance x weather, with today's value visible.
- [ ] Contract settlement and export are separate, labelled actions with receipts.
- [ ] Ineligible fields explain why and link to the fix.
- [ ] Duplicate settlement is refused with a friendly message, not a code.
- [ ] The site, its NAV and its cash survive a save and a year boundary.

## Core dependencies (out of scope)

- Solar radiation, weather regimes and the clear-sky curve must be exposed by the server.
- The contracted floor and buy price are server constants; the UI can only display the receipt.
- Site condition loss, storm damage and decommission discharge are engine-side.
- Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle.
