# Moisture, shrink and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/14-moisture-shrink-drying-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - lots carry moisture, wet-holding clocks and heat-damage stamps, and the engine settles elevator shrink and drying fees, but the dashboard shows no moisture gauge, bin card, dryer workspace or wet-versus-dry comparison; drying and selling are generic tool forms.

## What the prompt asks for

- Moisture as a number the player understands: gauge, safe-storage band and market band.
- Shrink taught as plain math: wet bushels become fewer dry bushels, and the ticket pays on dry bushels.
- Two real routes compared side by side: sell wet now versus dry and sell later, each with costs and risks.
- Dryer capacity and queue shown honestly, with the spoilage cost of waiting.
- A transparent ticket: shrink weight and drying fees as separate lines.
- A warning before a wet lot becomes a hot, moldy lot.
- A moisture card, dry-or-sell card, dryer workspace, bin card and grain-handling history.
- A spoilage clock with a next action, and the same moisture number on the lot and in the sale preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Moisture gauge with bands | no | no | no | `TurnContext.inventory` drops `moisturePct`; `HoldingsCard` shows quantity and value only (`components/play/holdings-card.tsx`). |
| Bin card (contents, moisture, temperature, days held) | no | no | no | No bin view; `RecordsDialog` lists ids. |
| Dry-or-sell comparison | no | no | no | No projection exists. |
| Dry a lot | no | partial | partial | Drying tools as specialist forms; guided catalog has no drying chore (`game/action-catalog.ts#DEFINITIONS`). |
| Sell wet with shrink/fee preview | partial | partial | partial | Generic sale chores/forms; `PreviewResults` shows envelope details (`components/play/preview-results.tsx`). |
| Spoilage clock and alert | no | no | no | Wet-holding limits are engine-side (`engine/market-system.ts`); no UI reads them. |
| Settlement ticket with shrink and drying lines | no | partial | no | No ticket model; engine settlement lines are not projected. |
| Handling history | no | no | no | No records view. |

## Gaps

- Moisture, wet-holding hours/limit, grain temperature and humidity are on the lot but not in `TurnContext.inventory`, so no card can show a gauge or a spoilage clock.
- There is no bin-level view; storage structures and lot-to-bin links never reach the UI.
- The dryer is only a tool: no batch card, queue, fuel accrual, ETA or operator assignment.
- The sale preview does not separate wet bushels, shrink bushels, dry bushels, price, drying fee, other deductions and net.
- The wet-versus-dry net comparison and break-even moisture do not exist.
- A hot/wet bin produces no visible red-flag card with emergency actions.
- Moisture discounts can appear in tool details and in the ticket as different numbers with no reconciliation rule.

## Proposed UX

- **Moisture card** on each bin/lot in Holdings: gauge with a numeric value, safe-storage band, market band, status sentence ("above the safe storage band") and days-to-risk estimate.
- **Dry-or-sell comparison** opened from the card: two columns with gross, shrink, drying fee, fuel, queue cost and net, plus a break-even moisture line explaining when drying wins; both columns labelled as estimates.
- **Dryer workspace** (a `DryerDialog` or a Market desk tab): batch cards with lot, start moisture, target, progress, fuel used, ETA, queue position and a start/stop control with operator assignment.
- **Bin card**: contents, moisture, temperature, days held, aeration status and spoilage risk.
- **Sell-wet preview**: wet bushels, shrink bushels, dry bushels, price, drying fee, other deductions, net; the same moisture number as the lot card.
- **Spoilage alert card**: when a bin is hot/wet, show `Sell now at a discount` and `Dry now` side by side with costs, plus a clock.
- **Handling history** tab: tests, batches, sales and costs by date.
- Empty state: "The dryer is empty. Harvest a wet lot to start a batch."

Primary flow: harvest a wet lot → moisture card shows band and clock → open dry-or-sell → compare nets → book drying or sell wet → confirm with preview → batch progress → ticket with shrink and drying lines → history.

## Data and server needs

- Project per-lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grainTemperatureC`, `grainHumidityPct`, `storageStructureId` into `TurnContext.inventory` (see report 01).
- Add bin/structure state: capacity, condition, holding temperature/humidity and contents.
- Add dryer state: capacity, queue, batches, fuel cost, operator requirement.
- Extend `PreviewResult` for wet sales and drying with `wetBu`, `shrinkBu`, `dryBu`, `dryingFeeCents`, `fuelCents`, `netCents`, `breakEvenMoisturePct`.
- Emit wet-holding warnings into alerts or the Inbox with days remaining and two next actions.
- Surface moisture reads and drying batch results as structured data, not only text.
- Keep the harvest-moisture and drydown model server-side; the UI displays, never invents, moisture.

## Accessibility

- The gauge always shows its numeric value and a text status; colour is secondary.
- Shrink is explained with a worked example ("1,000 bu at 20% → about 940 bu at 15%").
- Tables use headers and a keyboard path.
- Units are labelled (°C, %, bu, $/bu).
- Reduced motion disables the gauge sweep.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The wet-versus-dry comparison shows every cost and the break-even moisture.
- [ ] The settlement ticket separates shrink bushels, drying fees and net.
- [ ] A wet lot shows a spoilage clock and a next action.
- [ ] The moisture number on the lot matches the one used in the sale preview.
- [ ] The same seed produces the same moisture, dryer capacity and settlement.

## Core dependencies (out of scope)

- The harvest-moisture and drydown model, dryer capacity and fuel economics.
- Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount.
- Elevator shrink and drying fee calculation in settlement.
- Whether drying actually regrades the lot in the engine.
