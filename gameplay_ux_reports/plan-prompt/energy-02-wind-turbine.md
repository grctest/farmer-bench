# Wind turbine site - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-02-wind-turbine.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - wind conversion and settlement are reachable as generic tools, but the site card, wind multiplier and solar-vs-wind comparison that make the capital decision legible are missing.

## What the prompt asks for

- Convert an eligible field into a wind site, knowing capital and decommission.
- Show output as capacity x performance ratio x the season's wind resource.
- Make the applied wind multiplier and its regime legible, not mysterious.
- Separate the annual contracted settlement from grid export revenue.
- Compare solar and wind before committing, since they are different capital and weather bets.
- Keep the site healthy through storms and condition loss.
- Refuse duplicate settlement and ineligible fields with a friendly sentence and a fix.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Convert a field to wind | partial | partial | partial | `convert_field_to_energy` with a `technology` enum (`src/farmbench/tools/registry/diversification.ts:191`) |
| Compare solar vs wind | no | no | no | No compare sheet; both are the same generic form |
| Site card with wind resource | no | no | no | No holdings card; sites are ids in `records-dialog.tsx` |
| Generation breakdown with multiplier | no | no | no | `WeatherView.days.windMs` exists; `energyExport` is not projected |
| Settle annual contract | yes | yes | partial | `settle_energy_contracts` tool |
| Sell export | yes | yes | partial | `sell_power_export` tool |
| Settlement receipt / already-settled state | no | partial | no | Inbox text only |
| Storm damage and repair | partial | partial | no | Structure condition in the observation; generic repair tools |

## Gaps

- Wind and solar are indistinguishable in `shop-dialog.tsx` and the action form except for one enum value; there is no resource-profile comparison.
- No wind site appears on `farm-board.tsx`; converted land vanishes from the crop map without a site marker.
- `selected-entity.tsx` cannot show capacity, condition, season wind multiplier, kWh, settlement due or meter balance.
- The generation formula ("6 kW/ac x 0.35 x 8,760 h x 1.05 wind") is never rendered; `view-model.ts` drops weather beyond today.
- Settlement and export are unrelated raw actions; the receipt and duplicate-settlement explanation are inbox strings.
- Storm/condition loss has no alert or inspect action in the Guided Farm or Manual screens.

## Proposed UX

- **Energy tab** with two cards side by side (solar and wind), each showing capital, expected revenue, land use and weather dependence, plus a Compare sheet.
- **Build preview** naming the field, with capital, decommission, expected kWh band, payback and "replaces crop land".
- **Wind site card**: condition, capacity, season wind multiplier with a sparkline or wind rose, kWh, settlement due, export meter, Settle and Sell export.
- **Generation breakdown**: "6 kW/ac x 0.35 x 8,760 h x 1.05 wind = X kWh" with the regime named (drought, wet, heat, cool).
- **Settlement receipt**: metered kWh, floor applied or not in plain words, payment, already-settled state.
- **Export meter card** shared with `energy-04`.
- Primary flow: Energy tab -> compare -> convert (preview + field-named confirm) -> site card -> watch wind resource -> settle -> export -> respond to a storm alert.

## Data and server needs

- Project wind sites and their season multiplier from `state.extendedSystems?.diversified`/structures into `TurnContext`; add `EnergySiteView` (technology, capacityKw, condition, windMultiplier, settledYear, meterKwh) to `src/_elysia/app/src/protocol.ts`.
- Project the `energyExport` slice and power seam already observed (`observe-views.ts:1267-1277`, `:1882-1894`).
- `WeatherView.days` already includes `windMs`; reuse it for the wind rose and regime label.
- Add named preview details for conversion and settlement in `POST /api/sessions/:sessionId/preview`.
- No new route is required; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- The wind multiplier is announced with units and regime name; charts provide a data table and text summary.
- Keyboard path from map to site to settlement; condition uses text plus color; reduced motion keeps the wind rose static.
- Units (kW, kWh, m/s, $/kWh) are explicit and tabular.

## Acceptance criteria

- [ ] A student can build a wind site and see it on the map without reading JSON.
- [ ] The build preview shows capital, decommission and expected revenue before confirmation.
- [ ] The applied wind multiplier is visible in the site status or generation breakdown.
- [ ] Settlement and export are separate, labelled actions with receipts.
- [ ] Duplicate settlement is refused with a friendly explanation.
- [ ] Storm damage is visible and repairable, never silently ignored.
- [ ] Site NAV, cash and meter survive save and year boundary.

## Core dependencies (out of scope)

- The wind resource multiplier and its regime values must be exposed by the server and applied at settlement; the UI can only show what is published.
- Contracted floor and buy price are server constants.
- Site condition, storm damage and decommission discharge are engine-side.
- Whether the power-continuity NAV bucket has a producer is a core question.
