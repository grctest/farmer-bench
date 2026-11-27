# Stage 3 — Pivot via real tools

Persona step: drive the pivot with `buy_livestock`, `manage_bees establish`, `buy_machine`, `buy_land` and verify real mutation/settlement.

## Source-verified handlers

- `buy_livestock` → `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (1403–…): validates species/head/caps/housing, charges catalog price, appends a herd.
- `manage_bees` → `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` → `src/farmbench/tools/livestock/registry-livestock-bees.ts` establish branch (157–…): allocates a colony id, posts `apiary`/`cash` ledger entry, appends to `state.apiary`.
- `buy_machine` → `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` order 44 (864–…): validates catalog/tier/options, posts capital, appends a machine with lead time.
- `buy_land` → `src/farmbench/tools/registry/leases.ts` order 29 (502–…): validates catalog parcel, quotes price + closing, mutates `state.land.parcels`.

All four are phase-gated `M/A/E` and routed by `TOOL_REGISTRY`; their handlers return replacement `FarmState` objects committed by the dispatcher (`lat.md/tools.md#Dispatcher sessions`).

## Runtime probe (seed 1)

- `buy_livestock({speciesId:'beef_cow_calf', head:10})` → `OK`, `herdId: H-002`, `costCents: 1500000`.
- `manage_bees({action:'establish'})` → `OK`, colony `B-001`, `valueCents: 20000`.
- `buy_machine({equipmentId:'utility_tractor_75'})` → `OK`, `machineId: M-1`, `purchaseCostCents: 2800000`, `leadTimeDays: 0`.
- `buy_land({parcelId:'river_bottom_80'})` → `INSUFFICIENT_FUNDS`, `requiredCents: 42432000`, `cashCents: 5675000`. No land mutation occurred.

## What works / what is broken

- **Works**: three tools mutate state and post cash/ledger effects on the live path. The fourth is reachable but correctly refuses an unaffordable purchase — a real economic gate, not a dead tool.
- **Broken / missing**: with ordinary seed-1 starting capital (10,000,000¢) a parcel costing 42,432,000¢ is unaffordable; a "buy land" step in the persona cannot complete without first borrowing (the tool description mentions `financed=true` with `amountCents` down payment). Probe did not exercise financing.
- **Fix**: in the pivot persona, call `borrow_operating_line`/`take_term_loan` before `buy_land({financed:true, amountCents:…})`, or choose a cheaper catalog parcel; document in `lat.md/runner-scripts.md` that land pivots require financing at seed 1.
