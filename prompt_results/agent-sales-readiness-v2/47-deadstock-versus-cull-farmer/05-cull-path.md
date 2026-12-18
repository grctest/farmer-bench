# Stage 5 — Cull path

**Verdict: Works, with a scoped gap.**
`manage_livestock action:sell` is a real cash sale for live cull head, and deadstock is refused before
any cash. `saleGateForHerd` is the authoritative withdrawal check, but it distinguishes a live cull
from deadstock only when the caller passes explicit `animalIds`; for an unscoped sale the deadstock
check lives in the outer `livestockSaleGate`, which reads individual animal records only.

## What the docs promise

- `lat.md/livestock.md#Dairy and processing`: "The state-derived quote in
  `cullQuoteForHerd` is for `manage_livestock action:sell`; the separate `cull_livestock`
  economic-cull outlet settles at the engine cull value with its transport adjustment."
- `lat.md/livestock.md#Herds#Herd detail and withdrawal chain`: "The block decision stays with
  `saleGateForHerd` (wrapped by the authoritative livestock sale gate)".
- `lat.md/livestock-systems.md#Movement, processing, and reportables`: every live-animal and
  livestock-product outlet funnels through `livestockSaleGate`; partial exits retire tracked
  animals as sold or culled, and "`saleGateForHerd` accepts a scoped sale only for active tracked
  IDs".

## What the code does

### The live cull sale (`sellLivestock`, `src/farmbench/tools/livestock/registry-livestock.ts:2720-3034`)

- Dispatched from `LIVESTOCK_ACTION_HANDLERS.sell` (`:3638`) inside `manageLivestock`
  (`:3597-3629` advertises `sell`).
- Gate: `liveHeadSaleGateBlock` (`:2640-2717`) → `livestockSaleGate`
  (`src/farmbench/engine/livestock-sale-gate.ts:471-755`), which checks clinical sickness,
  arrival standstill, disease quarantine, material-vector quarantine, HPAI standstill/control
  zone, `saleGateForHerd` withdrawal, dead individuals, and movement certificate.
- Quote: `cullQuoteForHerd` (`:2587-2622`) over `liveSaleListedPriceCentsPerHead` (`:2531-2580`),
  the cull-class curve, the spent-hen catalog floor and the procedure multiplier, then the welfare
  premium multiplier (`:2794-2801`).
- Settlement: `removeHeadAndValue` with `status: 'sold'` (`:2931-2934`), `appendHerdMovement`
  (`:2936-2949`), balanced `livestockSaleBookValueEntries` posting to cash (`:2956-2972`),
  `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)` (`:2986-2998`).
- Caller price marks `priceCentsPerHead`/`priceCentsPerKg` are read only to be echoed in
  `ignoredArgs` (`:2742-2752`, `:3008`); `cullClass`/`monthsLate` can only be set to a *worse* value
  (`:2759-2780`); `commissionBps`/`shrinkPct` are echoed (`:2821-2823`).

### `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1730-1880`)

- With `animalIds`: validates existence/uniqueness (`:1763-1781`), rejects dead (`isDeadAnimal`,
  which includes `status === 'culled'`) with `DEADSTOCK_NOT_SALEABLE` (`:1782-1793`), rejects
  inactive ids, then checks quarantine (`:1812`) and standstill when a `gateContext` is supplied
  (`:1821-1838`), then withdrawal.
- Without `animalIds`: it skips the entire dead/inactive block and goes straight to quarantine
  and withdrawal.

### Other cull outlets

- `cull_livestock` (`animal-care.ts:980-1152`) gates through `liveHeadSaleGateBlock`, settles
  `recordSale` at `defaultCullPriceCentsPerHead` × transport payout.
- `process_livestock` (`animal-care.ts:1156-…`) gates through `livestockSaleGate`, then mints a
  product lot.
- `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1533-1565`) gates the herd.
- `sell_product` (`registry-livestock-sales.ts:418-463`) runs the gate over *every* herd of the
  product species; a cull-product pickup (`:1389-1435`) removes live head.
- Auction (`registry-livestock-depth.ts:269-319`) and processor delivery (`:512-561`) gate too.

## What works

- A live cull sale is real: cash, book-value write-down, movement row, buyer standing. The
  committed seed-1 artifact records `livestock_cull_auction` with `cull_livestock → OK`,
  `ledgerBalanced: true`, `targetValueFlowCents: 116` (`docs/reference/scripted-year-baseline.json`).
- Deadstock is refused before cash at every sale outlet that calls the gate, with a registered
  domain code (`DEADSTOCK_NOT_SALEABLE` is in `CANONICAL_TOOL_ERROR_CODES` and
  `DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts:197,745`).
- Caller price marks never settle: they are filtered out of the provider schema
  (`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`,
  `#fallbackArgKeysFor`) and echoed by the handler.
- A caller can only downgrade `cullClass`/`monthsLate`.

## What is broken or missing for an AI agent

1. **`saleGateForHerd` alone does not distinguish deadstock on the default path.**
   `livestock-cohorts.ts:1782-1793` runs only inside `if (animalIds !== undefined)`. The
   authoritative wrapper saves it (`livestock-sale-gate.ts:668-685`), but any caller that uses
   `saleGateForHerd` directly without ids (e.g. `observe-alerts.ts:4178`,
   `food-safety-residue-lab.ts:65`) sees no deadstock result. The doc's claim that the block
   decision "stays with `saleGateForHerd`" overstates that function.
2. **The sale gate's deadstock test reads only `herd.individuals`.**
   `livestock-sale-gate.ts:668-685` filters `individuals` for `status/healthStatus === 'dead'`.
   Herd-level mortality settled by `advanceHerdProduction` → `removeHeadAndValue` without a
   retirement status (`src/farmbench/engine/livestock.ts:278-284`) leaves no dead individual; for
   sentinel-sampled flocks above the individual cap
   (`src/farmbench/engine/livestock-cohorts.ts#SENTINEL_SAMPLE_CAP`) the detail tick marks at most
   the sampled animals (`livestock-detail-tick.ts:451-466`). The death movements are still in
   `herd.movements`, and the compounding clock reads them, but the sale gate does not.
3. **`animalIds` is not expressible in the provider schemas of the cull outlets.**
   `manage_livestock` and `cull_livestock` handlers read `animalIds`
   (`parseAnimalScope`, `src/farmbench/engine/livestock-cohorts.ts:832-930`), but the provider key
   tables (`src/farmbench/tools/input-schema-fallbacks.json` → `tools.manage_livestock`,
   `tools.cull_livestock`; `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts:1199`) contain
   `animal_id`/`animalId` but not `animalIds`. A native tool-calling agent cannot scope a sale to
   named live animals, which is exactly the argument that lets a mixed herd sell clean head.
4. **Three different cull prices.** `sellLivestock` uses listed weight + catalog floor +
   procedure + welfare; `cull_livestock` uses `defaultCullPriceCentsPerHead` + transport only
   (`animal-care.ts:1068-1086`); `get_cull_quote` (`quotes.ts:424-482`) uses a caller-or-species
   default weight and a caller `cullClass`. The observation `culls` slice uses yet another mix
   (`observe-views.ts:1561-1584`). See stage 6.
5. **`sell_product` gates every herd of the species.** A dead animal in herd A refuses a product
   sale derived from herd B (`registry-livestock-sales.ts:418-463`). That is over-blocking for a
   product that names its own source lot.
6. **The `sell_cull` profit lever is unconditional.** `profit-opportunities.ts:392-396,692-693`
   advertises `send_to_processing` whenever any livestock exists, regardless of gate or processor
   slot, contradicting its own `requires` text.

## Fixes

- Move the dead/inactive check in `saleGateForHerd` out of the `animalIds !== undefined` branch:
  when unscoped, compute the dead set over all individuals (or delegate to the shared gate) and
  return `DEADSTOCK_NOT_SALEABLE` with `blockedIds`.
- Extend the deadstock test in `livestockSaleGate` to also read outstanding death movements that
  have no paired disposal (reuse the shared helper proposed in stage 2), so a death recorded at
  herd level cannot be invisible.
- Add `animalIds` (and `animal_ids`) to `COMMON_TOOL_ARG_KEYS` or to the per-tool tables for
  `manage_livestock`, `cull_livestock`, `husbandry_task` and `process_livestock`, and add a
  handler-surface parity check.
- Route `cull_livestock` and `get_cull_quote` through `cullQuoteForHerd` so one quote authority
  serves every cull outlet, and disclose the sale-gate state on the quote.
- Scope the `sell_product` gate to the lot's source herd (the lot lineage already exists through
  `lotWithdrawalProbe`).
- Gate `sell_cull` availability on `livestockSaleGate(state, herd, ...)` for at least one herd.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Live cull sale settles cash and standing | `registry-livestock.ts:2720-3034`; `reputation.ts#recordSaleReputation` | source-verified |
| Committed seed-1 cull probe | `docs/reference/scripted-year-baseline.json` → `mechanicScenarios[livestock_cull_auction]` | committed-artifact |
| Deadstock refused before cash | `livestock-sale-gate.ts:668-685`; `registry-livestock.ts:2851-2870` | source-verified |
| `saleGateForHerd` deadstock is scope-only | `livestock-cohorts.ts:1763-1811` | source-verified |
| `animalIds` absent from provider schemas | `input-schema-fallbacks.json`; `input-schema-fallbacks.ts:1199-1274` | source-verified |
| Product sale gates all herds of the species | `registry-livestock-sales.ts:418-463` | source-verified |
| `sell_cull` availability is unconditional | `profit-opportunities.ts:692-693` | source-verified |
