# Milk components and SCC - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/18-milk-components-scc-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - dairy herds can be milked, collected and their product sold through existing guided chores and generic forms, but the dashboard has no bulk tank card, milk check preview, SCC trend, cold-chain alert or milk-versus-block comparison.

## What the prompt asks for

- A legible milk check: volume, butterfat, protein, other solids, SCC tier, grade and final price per hundredweight.
- SCC taught as a herd-health signal with a price consequence, not a random tax.
- A tangible cold chain: bulk tank temperature, hours out of range and the spoilage share that follows.
- Daily levers: milking hygiene, cow comfort, cooling, vet calls and culling.
- Two real outlets compared: raw milk to the buyer versus a storable block product.
- Every deduction on the statement; a spoiled load never silently pays full price.
- A Dairy desk card, Bulk tank card, morning milk check preview, cold-chain alert, SCC trend, herd health card and buyer card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bulk tank card (volume, temperature, grade) | no | no | no | `HoldingsCard` animal rows show species and head only (`components/play/holdings-card.tsx#animalRows`). |
| Milk check preview with components | no | partial | no | `milk_test` returns per-cow and tank fat, protein, SCC and residue as Inbox text (`tools/registry/observability.ts`); no component renders a priced check, and the sale is generic. |
| SCC trend with herd events | no | no | no | No SCC data reaches the UI. |
| Cold-chain alert and spoilage estimate | no | no | no | Engine-side dairy operations only (`engine/dairy-operations.ts`); no UI. |
| Collect milk | partial | partial | partial | Guided `collect` chore uses `manage_livestock` with `action: collect` (`game/action-catalog.ts#DEFINITIONS`). |
| Sell milk | partial | partial | partial | Generic `sell` chore / `sell_product` form; no component or grade lines. |
| Make block | no | partial | no | Value-added processing lines exist as specialist forms (`value-added-processing.ts`); no milk-versus-block comparison. |
| Treat or cull | partial | partial | partial | `treat` chore exists; culling is a generic livestock form. |
| Read history | no | no | no | No records view. |

## Gaps

- The herd card shows only species and head; tank volume, temperature, hours out of range, SCC and grade are invisible.
- Component pricing exists in the engine but never reaches the sale preview or a statement; the player sees a single cash delta.
- No cold-chain state is projected, so a temperature excursion cannot be shown before it becomes a loss.
- SCC has no trend, tier band, or attribution to herd events.
- Milk and block cannot be compared because block value, processing time and fees are not projected.
- The buyer card (co-op or processor, standing, pickup schedule, contract terms) does not exist.
- A spoiled load's discount or dump is not itemized anywhere.

## Proposed UX

- **Dairy desk** tab in `MarketDeskDialog` (and a `DairyCard` in Holdings): bulk tank volume, temperature gauge with safe band, hours out of range, grade and `Sell` / `Dump` actions.
- **Milk check preview**: a build-up table - pounds of milk × base price, butterfat +/−, protein +/−, other solids, SCC adjustment, grade multiplier, hauling, net per cwt and total - with a plain note on which line moved.
- **SCC trend** chart with tier bands and the herd events that moved it ("rose after 3 cows showed mastitis"), plus a text summary.
- **Cold-chain alert**: a timeline of excursions, the estimated spoilage share, and two actions `Dump` or `Sell at a discount`.
- **Herd health card**: cows with high SCC, `Treat`, `Cull` and the expected price effect.
- **Milk versus block** comparison: immediate milk value versus block value after processing time and fees, with a storage-risk note.
- **Buyer card**: co-op or processor, standing, pickup schedule and contract terms.
- Empty state: "No milk in the tank. Milk the herd or check the milking schedule."

Primary flow: morning tank card → collect milk → read tank and SCC → preview the check → decide sell / block / dump → confirm → statement with component lines → set a cooling alert.

## Data and server needs

- Project dairy tank and herd marketing state into `TurnContext`: tank volume, temperature, hours out of range, SCC, component percentages, grade, pickup day.
- Add a milk-check computation view (server-side) with each price line and the unit (`$/cwt`), or expose the engine's component pricing result.
- Project block processing economics: output quantity, processing time, fees and storage risk.
- Extend `PreviewResult` for milk sales and block production with component lines, SCC adjustment, grade multiplier, hauling and net.
- Emit cold-chain excursion events into alerts/Inbox with spoilage share and two options.
- Project SCC trend points or a bounded history with attribution tags.
- Keep herd-health, component and SCC models server-side; the UI reads them.

## Accessibility

- The temperature gauge has a numeric value and a text status.
- Components always show units (%, lb, $/cwt) with the same precision.
- SCC tiers are words plus numbers, not a colour band alone.
- The statement is a real table with headers and a keyboard path.
- Reduced motion disables gauge animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The milk check preview itemizes components, SCC, grade, hauling and net.
- [ ] A cold-chain break shows the spoilage estimate before the player sells or dumps.
- [ ] SCC changes show a cause and a trend, not just a number.
- [ ] Milk and block are both presented as saleable routes with their costs.
- [ ] A spoiled load cannot silently pay full price.
- [ ] The same seed produces the same components, SCC and settlement.

## Core dependencies (out of scope)

- The component pricing, grade multiplier and SCC price adjustment reaching the live sale.
- The spoilage share from cold-chain breaks and whether it reduces settled cash.
- Herd-health and milk-production models that set components and SCC.
- Block processing economics and storage.
