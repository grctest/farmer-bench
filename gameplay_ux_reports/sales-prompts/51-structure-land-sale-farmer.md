# Structure and land sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/51-structure-land-sale-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `sell_land` and `sell_structure` exist with engine quotes and a growing-crop block, but Holdings does not list parcels or structures in the Guided Farm, and there is no sale sheet, block card or net-worth effect shown.

## What the prompt asks for

- Land as a real asset: buy and sell, with gain, closing costs and cash.
- A land sale under a growing crop blocked explicitly, with the reason and the way out.
- Structures treated honestly: a sale path if one exists, otherwise a clear held-asset state that contributes to net worth, never a dead button.
- The net-worth effect of a land sale: parcel leaves the land bucket, cash arrives.
- The difference between a depreciating machine and appreciating or stable land.
- A sale sheet with gross value, basis, capital gain, closing costs and net.
- A settlement ticket reconciling to the preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Holdings list of parcels and structures | no | partial | no | Farm board shows fields only; `HoldingsCard` buildings are housings, not parcels/structures; `records-dialog.tsx` lists raw ids |
| Parcel detail with crop, soil, structures, value | no | partial | no | `get_lease_status` / `get_structure_status` are raw tools; no detail screen |
| Sale sheet with gain, costs and net | partial | partial | no | `sell_land` specialist form plus dry-run details |
| Growing-crop block with ways out | no | no | no | The engine refuses after submit; no pre-check or `Harvest`/`Abandon`/`Wait` card |
| Structure held-asset or sale state | partial | partial | no | `sell_structure` exists; no card shows whether it is sellable |
| Net-worth update | partial | partial | no | NAV badge only; no land bucket |

## Gaps

- The Guided Farm has no land or structure list: `FarmBoard` draws fields and housings, and `HoldingsCard` has no parcels section.
- The engine already publishes `sales.assetSales.parcels` (quote, basis, net cash) and `structures` (resale, condition), but nothing renders them.
- No sale sheet: gross value, basis, capital gain, closing costs and net are only dry-run details, if returned.
- The growing-crop block is not predicted; the player learns it from a refusal code, and no `Harvest` / `Abandon` / `Wait` actions are offered.
- Structures are not shown as held assets; some structures are sellable via `sell_structure` and some may not be, but the UI does not distinguish.
- No settlement ticket and no comparison with keeping the parcel.
- No capital-gain explanation or tax note.

## Proposed UX

- **Guided Farm, Holdings card.** Tabs `Land` and `Structures`.
  - Land rows: parcel id, acres, soil quality, current crop, structures count and estimated value.
  - Structure rows: type, condition, value and a saleable chip.
- **Parcel detail.** Map tile, soil, crop status, structures, estimated market value and a `Sell` button that is disabled with a visible reason when blocked.
- **Sale sheet.** Gross value, basis, capital gain with a tax note, closing costs, net proceeds and a `Keep instead` comparison with expected annual income. Confirm is explicit.
- **Growing-crop block card.** `This parcel has 42 acres of corn growing (harvest day 240). Land cannot be sold until it is harvested or abandoned.` with `Harvest`, `Abandon the crop` and `Wait`.
- **Structure card.** If sellable: resale quote, condition, gain/loss and a Sell action. If not: `Held asset - contributes to net worth, no sale available` with a `what is this worth` link instead of a dead button.
- **Settlement ticket.** Parcel or structure id, gross, costs, net and buyer.

Primary flow: Holdings -> Land -> parcel -> sale sheet -> (block -> harvest/abandon) -> confirm -> ticket -> net worth.

## Data and server needs

- Render `sales.assetSales.parcels` and `sales.assetSales.structures` from `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; add a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Add parcels and structures to the Holdings projection with acres, soil, crop, structures and value.
- Expose the growing-crop block reason and the enabling actions per parcel.
- Add a NAV bucket breakdown to the Finance strip (`get_nav_breakdown`).
- Extend `TurnResultView` with a sale receipt (gross, basis, gain, costs, net) or persist it in the inbox.
- Return `get_structure_status` and `get_lease_status` as structured data.

## Accessibility

- Keyboard path from Holdings to the parcel and sale sheet.
- The block is stated in text with a date, not only a greyed button.
- Values are tabular with acreage units and currency.
- The map has a list alternative for screen readers.
- Reduced motion removes the parcel fly-out animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A parcel can be opened and valued before selling without a tool name.
- [ ] A parcel with a growing crop is blocked with the reason and at least one way forward.
- [ ] Selling posts cash, removes the parcel and updates net worth.
- [ ] No button is offered for an action that cannot happen; unsellable structures say why.
- [ ] The ticket reconciles to the preview and shows capital gain and closing costs as line items.

## Core dependencies (out of scope)

- Land values, capital gain and closing-cost formulas are engine values; the UI displays them.
- Parcel ownership, leases and transfers come from the land/lease engine.
- NAV buckets for land and structures come from the scoring engine.
- A dedicated structure-sale path already exists as `sell_structure`; any structure that cannot be sold is a catalog/engine gap, not a UI one.
