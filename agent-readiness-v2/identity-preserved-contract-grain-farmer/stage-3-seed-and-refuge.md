# Stage 3 — Seed and refuge

**Agent goal:** order refuge-compliant seed, verify input delivery timing, and avoid the licence trap of saved trait seed.

**Intended behavior:** `lat.md/machinery-labor#Machinery and labor#Inputs and upkeep` (`seedOrderDepositCents`, `seedOrderRefugeCheck`, `INPUT_STOCK_CAPS`); `lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation` (saved trait seed blocked by `stewardshipAudit`); `lat.md/tools#Tools#Observations` (`pendingInputs`); `lat.md/crops#Crops and soil#Nutrients and fertilizer`.

## What works now

- `order_input` accepts the refuge attestation arguments. Probe: `order_input({product:'seed-corn', quantity:100, refugeAcres:1, refugeTotalAcres:100})` returned `OK`, scheduled `input_delivery` with `inventoryLotId:'L-PO-000003'`, and filed `NOTICE-REFUGE-PO-000003` / `SEED_REFUGE_SHORTFALL`.
- `seedOrderRefugeCheck` now calls the shared `refugeComplianceMet` helper with a 0.2 default (`src/farmbench/engine/input-market.ts:287-304`), closing the v1 drift where the two constants were independent. Fallback schemas merge common arg keys (`implementation-status.md:113-116`), so the refuge args are expressible by native callers.
- `pendingInputs` in `buildObservation` lists paid-but-undelivered orders with due day (`src/farmbench/engine/observe.ts#buildObservation`), so the agent can avoid planting before delivery.
- The saved-seed licence block exists on planting activation: a seed lot with `traitLicensed === false` is refused `LICENSE_REQUIRED` (`src/farmbench/tools/registry-work-order-activation.ts:328`, `src/farmbench/tools/registry-work-order-planting.ts:398`). `settle_specialty_contract` also refuses `savedTraitSeed:true` with `PLANTING_BLOCKED` (`src/farmbench/tools/registry/markets-specialty.ts:100-115`, probe).

## What is broken or missing now

1. **Refuge non-compliance still blocks nothing.** `seedOrderRefugeCheck` returns `{checked, compliant}` and the shortfall branch only appends a notice while charging and scheduling the order normally (`src/farmbench/engine/input-market.ts:287-304,758-800`). No planting activation code consumes a refuge-shortfall marker. **Fix:** persist `refugeAcres`/`totalAcres` on the seed lot/field at planting and gate `activate_work_order` for plant when the share is below `REFUGE_REQUIRED_PCT` (v1 stage3 F1).
2. **The stewardship audit and its fine are still dead code.** `stewardshipAudit()` and `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (`src/farmbench/engine/specialty-contracts.ts:155-183`) are referenced only by public barrels (`src/farmbench/public/engine.ts:848`, `engine-finance.ts:253`) — grep-verified. Probe: `savedTraitSeed:true` returned `PLANTING_BLOCKED` with **no 50,000c fine**. **Fix:** call `stewardshipAudit` at planting and settlement and post the fine to `marketing`/`losses` (v1 stage3 F2).
3. **Saved seed still defaults to "licence unknown", not "licence void".** `traitLicensed = options?.traitLicensed ?? (saved ? undefined : true)` (`src/farmbench/engine/input-market.ts:447`) and activation fires only on `traitLicensed === false`. An agent ordering `savedSeed:true` without explicitly passing `traitLicensed:false` can plant the lot. **Fix:** default saved seed to `traitLicensed:false` and require an affirmative relicensing action (v1 F12).
4. **No approved-SKU check for IP acres.** The `approved_seed_sku` string appears only in `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:318,340,361,382`) and `SPECIALTY_CONTRACT_DOC_ROWS` (`src/farmbench/tools/registry/observe.ts:118-127`); nothing compares a planted `seedSkuId` to a programme SKU set. **Fix:** add a per-programme approved SKU set and validate at planting activation (v1 stage3 F4).
5. **Seed SKU/refuge guidance is not agent-facing.** `REFUGE_REQUIRED_PCT` is published only in engine code (`src/farmbench/engine/specialty-contracts.ts:186`); `get_crop_guide`/`get_market_offers` publish no refuge share or SKU list. **Fix:** surface programme refuge/SKU/tolerance terms in `get_specialty_terms` and `get_market_offers.specialtyContractDocs`.

**Next:** [stage 4 — production](stage-4-production.md).
