# Stage 3 - Seed and refuge

## Intended behavior

An agent orders approved seed with a refuge percentage attestation, observes the refuge check and delivery ETA via `pendingInputs`, and cannot plant patented trait seed without relicensing. `lat.md/machinery-labor#Inputs and upkeep` documents `seedOrderDepositCents` and `seedOrderRefugeCheck`; `lat.md/compliance-trade#Specialty contracts and identity preservation` describes the steward audit and saved-trait-seed licence fine.

## What works now (probe/code verified on seed 1)

- `order_input` with refuge arguments is accepted by the fallback schemas and writes an order-side refuge record and notice. `seedOrderRefugeCheck` calls `refugeComplianceMet` with the published `REFUGE_REQUIRED_PCT = 0.2` default (`src/farmbench/engine/input-market.ts:288-305`, `:783-789`; `src/farmbench/engine/specialty-contracts.ts:224-242`). The refuge acres/total are stored on the seed lot's specialty identity (`src/farmbench/engine/input-market.ts:716-721, 784-789`) and reach the derived identity record through `seedChainForLot` (`src/farmbench/tools/registry/markets-specialty.ts:266-271`). **v2 F-18 stays fixed.**
- Seed-lot quality is real: `mintOrderedSeedLot` stamps germination, vigor, purity, storage condition, certification and trait licence from options (`src/farmbench/engine/input-market.ts:422-476`). Default non-saved purity 0.99 derives an off-type share of 1% (inside the 2% tolerance); saved-seed purity 0.95 derives 5% (outside it). Probe P3 confirmed both outcomes through `sample_lot`.
- Saved seed now defaults to `traitLicensed: false` (`src/farmbench/engine/input-market.ts:457`: `options?.traitLicensed ?? !saved`), so the previously permissive default is gone. **v2 F-15 is FIXED.**
- `relicense_seed` clears the licence breach on a farm-saved trait seed lot (`src/farmbench/tools/registry/inputs.ts:326-359`), giving the agent an affirmative recovery action.
- `postStewardshipFine` posts the 50,000c `SAVED_TRAIT_SEED_FINE_CENTS` to `losses`/`cash` (`src/farmbench/engine/specialty-contracts.ts:193-221, 396-423`). Probe P5: `plant_field` with a `traitLicensed:false` lot returned `LICENSE_REQUIRED`, `fineCents: 50000`, and cash dropped by exactly 50,000c. Planting activation enforces the same gate (`src/farmbench/tools/registry-work-order-planting.ts:408-419`, `src/farmbench/tools/registry-work-order-activation.ts:335-351`). **This closes the fine half of v2 F-07.**
- `pendingInputs` lists scheduled, undelivered orders (shared input system). Seed orders pay a 10% deposit (`seedOrderDepositCents`, `src/farmbench/engine/input-market.ts:271-281`).

## What is broken or missing now

- NEW N-02 (Medium): the refuge gate is only evaluated when a refuge record exists. `specialtyIdentityGates` waives `refuge` when `refugeTotalAcres === undefined` (`src/farmbench/engine/specialty-contracts.ts:615-618`), so a lot planted without a refuge attestation settles as if refuge-compliant. The malting programme's document list does not include a refuge record, so filing paperwork does not force the gate to be evidenced.
- The approved-SKU check is enforced at planting (`seedSkuGateMet`, `src/farmbench/tools/registry-work-order-activation.ts:352-358`; `src/farmbench/engine/specialty-contracts.ts:384-394, 349-359`) and at settlement through the derived identity record (`src/farmbench/tools/registry/markets-specialty.ts:592-595`), so **v2 F-17 is FIXED**. However, `approved_seed_sku` is a paperwork row; the agent must still choose the correct catalog SKU themselves - `get_specialty_terms` publishes it but no planting tool auto-selects or validates it before work-order creation (validation happens at activation).
- `file_acreage_report` exists (`src/farmbench/tools/registry/finance.ts:1287`) but is a finance seam, not tied to IP acreage certification.

## Exact fixes

1. Make the refuge gate fail closed for programmes that require a refuge: in `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:615-618`), require a persisted refuge record whenever the programme's documents include a refuge/stewardship row, and add such a row to `malting_barley` if the persona is expected to attest refuge on malting acres.
2. Surface refuge compliance in `get_malting_n_guidance`/`get_specialty_terms` output so an agent can see the required 20% share before ordering, and return `enablingTool:'order_input'` on a missing-refuge settlement failure (a `sample_lot`/settle path already returns `enablingTool:'sample_lot'` for other failed gates).
