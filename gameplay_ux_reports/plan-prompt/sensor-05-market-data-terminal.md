# Market-data terminal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-05-market-data-terminal.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Market price tools and the sensor purchase exist, but there is no marketing card, advice band, coverage badge, report-day calendar or capped-shift sale preview, so the terminal's effect on decisions cannot be seen.

## What the prompt asks for

- Buy and install one farm-wide terminal with price, accuracy, focus scope, install hours and lifetime visible; no field binding.
- Tighten advice error only for covered market sources - never hidden prices, never a caller override.
- Keep advice honest: a fresh signal may shift the sale quote by a capped amount (about 1%), with the cap and an "advice, not price" disclaimer shown.
- Change at least one real marketing decision and make the active feed observable.
- Post the purchase once, persist through the year boundary, count the residual in NAV once, and never become a price authority.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Terminal Shop card | no | partial | no | `ShopDialog` has no Sensors tab; `buy_sensor` generic tool |
| Marketing advice card with band | no | partial | no | `get_market_prices` / `get_market_offers` prose in `InboxCard` |
| Terminal-backed chip / coverage matrix | no | no | no | No coverage data is projected |
| Sale preview with capped advice shift | partial | partial | no | `sell_product` form + `PreviewResults`; no advice line or cap |
| Report-day calendar | no | no | no | No report calendar anywhere |
| NAV residual counted once | no | no | no | No sensor asset in NAV breakdown |

## Gaps

- The terminal is only reachable through the tool browser; nothing in the Shop suggests it.
- Advice reads have no band, delivered date or coverage badge, so covered and uncovered sources look identical.
- The sale preview cannot show `engine quote + capped advice shift = estimate` or the disclaimer.
- No report-day calendar exists even though market rhythm tools exist.
- Sensor lifetime, status and residual are not projected.

## Proposed UX

- **Sensor Shop tab:** terminal card with price, accuracy, focus chips ("market advice"), `farm-wide`, install hours and lifetime.
- **Marketing advice card** in the plan queue / Holdings: source, crop, reported value, error band, delivered date, a `terminal-backed` badge or `not covered`, and a freshness note.
- **Coverage matrix:** market sources (price, basis, HTA, options, supply shock) with covered / not covered, so the player sees what improved.
- **Sale preview:** engine quote, advice multiplier with `+1% maximum from advice`, final estimate and the disclaimer "Advice can be wrong; the market price is set at settlement."
- **Report-day calendar:** upcoming reports and the crops they affect.
- **My sensors row:** terminal with install day, lifetime, status and no field column.
- **Primary flow:** an advice read shows a wide band → buy and install → the covered read narrows with a badge → time a sale on a report day → the preview shows the capped shift → settlement uses the engine price.

## Data and server needs

- Extend the `sensors` projection with the terminal and a `marketAdvice` projection: `{source, cropId, value, band, deliveredDay, covered, multiplier, capPct, stale}`.
- Add a `reportCalendar` projection of upcoming reports and affected crops.
- Extend the sale preview `details` with `engineQuoteCents`, `adviceShiftCents`, `capPct` and `finalEstimateCents`.
- Return structured `details` on purchase/duplicate refusals.
- Include sensor residual value in `navBreakdown`.
- Keep hidden prices, advice noise and the sale-price cap engine-side.

## Accessibility

- Prices and bands carry units and tabular figures.
- Coverage is text + icon + colour; the capped shift is written out ("+1% maximum"), not only implied.
- Advice freshness is a date plus a text status.
- Dialogs trap focus; receipts are announced.
- Reduced motion stops ticker animation.

## Acceptance criteria

- [ ] A student can buy and install a farm-wide terminal without picking a field, and without reading JSON or a tool name.
- [ ] Covered advice reads show a tighter band and a terminal-backed label; uncovered sources do not.
- [ ] The sale preview shows the capped advice shift and an "advice, not price" disclaimer.
- [ ] The terminal changes a real timing decision and the active feed is observable.
- [ ] A duplicate purchase is refused without taking cash.
- [ ] The terminal persists through the year boundary, is counted once in NAV, and never becomes a price authority.

## Core dependencies (out of scope)

- Hidden prices, advice noise, multipliers, the sale-price cap and residual valuation are engine-owned; the UI displays the published band and cap.
- Sensor catalog rows and advice sources are content; the UI reads them.
- Settlement price authority stays with the market system; the terminal only improves advice fidelity.
