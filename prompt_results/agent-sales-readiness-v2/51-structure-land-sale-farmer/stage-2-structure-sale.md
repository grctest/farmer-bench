# Stage 2 — Structure sale

## Scope

Call `sell_structure` from `src/farmbench/tools/registry/structures.ts` through
the dispatcher; confirm it is exposed, reachable and settles structure resale at
condition-scaled value, and record what blocks it.

## Source chain

- Registration: `structuresToolEntries` in
  `src/farmbench/tools/registry/structures.ts` (order 46.6, domain `machinery`,
  action `sell_structure`, phase `M/A/E`). Documented in
  `lat.md/tool-plumbing.md` ("Structure sale and build tools").
- Engine quote: `structureSaleGrossCents` = `min(structureResaleValueAtCondition(structure), structureSaleBasisCents(structure))`
  (`src/farmbench/engine/machinery.ts#structureResaleValueAtCondition`,
  `src/farmbench/engine/infrastructure-assets.ts#structureSaleBasisCents`).
- Settlement: `auctionSettlement(grossCents, AUCTION_TRANSPORT_CENTS)` with
  `AUCTION_COMMISSION_RATE = 0.03` and `AUCTION_TRANSPORT_CENTS = 15_000`
  (`src/farmbench/engine/machinery.ts`).
- Ledger: cash debit, `structures` credit capped at the live account balance
  (`structure.costBasisCents ?? 0`), `other_income` gain or `losses` loss.
- Gates: `structureInUse` (occupancy, herds, laid-up machines, energy sites,
  digesters, active work orders) and `lienSaleGuard`
  (`src/farmbench/engine/lender.ts`). Refusals name the enabling tool.

## Runtime evidence (seed 1)

Selling `perimeter_fence` (condition 60, `resaleValueCents` 400,000,
`fullResaleValueCents` 666,667, no recorded basis):

| Field | Value |
|---|---|
| code | `OK` |
| grossCents | 400,000 (condition-scaled, not full basis) |
| commissionCents | 12,000 (3%) |
| transportCents | 15,000 |
| proceedsCents | 373,000 |
| cash delta | +373,000 |
| NAV `structures` delta | −666,667 |
| NAV `environmentalQuality` delta | +266,667 (condition write-down removed) |
| NAV total delta | −27,000 (= commission + transport) |
| `ignoredArgs` | `["priceCents","transportCents"]` |

Other observed behaviours:

- Repeat call → `UNKNOWN_STRUCTURE`.
- `water_system` while a herd is live → `PRECONDITION_FAILED` with an
  `enablingTool`; the herd supply gate works.
- `grain_bin_hopper` sale → `retiredInfrastructureAssetIds: ["grain_bin"]`,
  infrastructure NAV −332,500, structures −1,142,857, cash +761,000
  (800,000 − 24,000 commission − 15,000 transport).
- Opening structures have `costBasisCents` undefined, so `bookValueCents` is 0
  and the full proceeds are booked as `other_income` gain. This is the
  documented intention in `lat.md/tool-plumbing.md`; the sale still reduces
  total NAV by the commission + transport.
- `sell_structure` is not advertised in the observation (see Stage 1).

## What works

- Exposed, reachable, dispatcher-invoked, engine-quoted.
- Condition scaling, commission, transport, ledger postings and linked-asset
  retirement all settle with real state mutation.
- In-use and lien refusals are explicit and name the enabling tool.
- Caller prices are rejected and echoed.

## What is broken or missing for an AI agent

- The structure sale is not discoverable from the opening observation
  (`opportunities` slice, `assetSales.structures[].enablingTool`).
- `get_structure_status` points worn structures at `repair_structure` only.
- Two of six structures never project into the observation because of the
  four-row slice cap.

## How to fix

- Advertise `sell_structure` in `sales.assetSales.structures[].enablingTool`
  and in the opportunity slice (`observe-views.ts`, `observe.ts`).
- Have `get_structure_status` publish both `repair_structure` and
  `sell_structure` (sale is valid at any condition).
- Remove or paginate the `SALES_SLICE_LIMIT = 4` truncation for structures.

