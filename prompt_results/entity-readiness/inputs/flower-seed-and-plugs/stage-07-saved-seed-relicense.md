# Stage 7 — Saved seed and relicensing

**Result: partially functional.** `SAVED_SEED_PRICE_SHARE` and
`relicenseSeedLot` are live, but there is no flower saved-seed/hybrid guard
(FLW-03, Medium) and the flower SKUs carry no hybrid flag.

Gates: **E/R/X/F/O pass; S partial; P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `SAVED_SEED_PRICE_SHARE = 0.3`; `placeInputOrder` prices saved seed at 30% of gross and mints an uncertified, untested, ambient-shed lot with 0.8 vigour and 75% germination defaults | `engine/input-market.ts#SAVED_SEED_PRICE_SHARE` (303), `#placeInputOrder` (821–832), `#mintOrderedSeedLot` (544–592) | source-verified |
| `relicenseSeedLot` returns a new lot with `traitLicensed: true`; `relicense_seed` tool charges the published stewardship fine once via `receiptKey = seed_receipt:<lotId>` | `engine/input-market.ts#relicenseSeedLot` (529–531); `tools/registry/inputs.ts#inputsToolEntries` relicense branch (520–592) | source-verified |
| Planting refuses an unlicensed saved trait lot (`seedLotPlantingEligibility`) and checks trait/identity at plant order | `tools/registry-work-order-planting.ts` (1180–1193); `engine/specialty-contracts.ts#stewardshipAudit` | source-verified |
| `order_input` accepts `savedSeed`/`saved_seed`/`farmSaved` for **any** `category: 'seed'` product; flower SKUs are `category: 'seed'`, so saved flower seed is purchasable with no hybrid/trait flag | `tools/registry/inputs.ts#inputsToolEntries` (269–275, 345–375); `catalog/data/products/seed.json` flower rows | source-verified |
| No flower SKU carries a hybrid/f1 flag; `InputProductSchema` and `SeedLotState` have no hybrid field | `catalog/products.ts#InputProductSchema`, `engine/state/foundation-seams.ts#SeedLotState` | source-verified |
| Saved flower seed would still mint a lot with product id `seed-cut_flowers`/`seed-sunflower_flowers` and be consumed/expensed at planting — identity and expense are not bypassed, but true-to-type quality is unguarded | `input-market.ts#placeInputOrder` (851–878), `#consumeSeedInventoryForPlantOrder` | source-verified |
| Refuge requirement is checked at order via `refugeOrderGate` (20%) and only binds products with a signed refuge programme; no flower-specific refuge obligation exists in current catalog | `input-market.ts#refugeOrderGate` (1253–1333), `#refugeRequirementForSeedProduct` (1167+) | source-verified |

## Complete trace

- **Public tool/action and schema.** `order_input` accepts `savedSeed`, `germTested`, `traitLicensed`, `vigor`, `purity`, `storageCondition`, `harvestYear`; `relicense_seed` accepts `seedLotId`. Schemas from `inputActionSchema`.
- **Registration and availability.** Both in `inputsToolEntries`; `M/A/E` phase.
- **Handler → engine mutation.** Saved order → 30% price, named uncertified lot, `SAVED_SEED_PRICE_SHARE` applied to gross; relicensing → fine posting + new `traitLicensed: true` lot + licensing receipt. Unlicensed saved trait lot is refused at plant order with an enabling tool.
- **Scheduler/Night caller.** No Night caller for saved seed; eligibility is checked at plant booking and dispatch (the same identity gate as stage 5).
- **Persisted state and invariants.** `lot.seedLot` fields, `specialtyIdentity.licensingReceipt`, program marker for the fine, ledger posting.
- **Observation/alert.** `get_inventory` exposes seed-lot quality; refusal codes name the enabling tool (`order_input` / `relicense_seed`).
- **Ledger/NAV settlement.** Saved-price discount is an order-time cash saving; relicensing fine posts to `losses`/`cash`. Expense still posts once at planting (stage 6).
- **Exact source symbols.** As in the evidence matrix.

## Finding

**FLW-03 (Medium).** There is no guard that marks a cut-flower or ornamental
sunflower SKU as hybrid and refuses saved seed / relicensing for it. A generic
`savedSeed: true` order can buy cheap bin-run flower seed and a
`relicense_seed` call can clear a trait breach for any flower lot. Exact fix
and regressions: `findings-and-fixes.md#FLW-03`.
