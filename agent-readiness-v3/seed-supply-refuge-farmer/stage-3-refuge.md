# Stage 3 - Refuge

**Is the refuge share checked at order time, and does compliance matter at audit?**

## Intended behavior

`lat.md/compliance-trade.md#Specialty contracts and identity preservation` states that `refugeComplianceMet` enforces the `REFUGE_REQUIRED_PCT` refuge share and that `stewardshipAudit` blocks saved trait seed. `lat.md/machinery-labor.md#Inputs and upkeep` names `seedOrderRefugeCheck` as the order-side check. The intended loop: the agent attests a 20% refuge when ordering trait seed, sees a shortfall notice, and carries that evidence through to the settlement audit so a non-compliant lot is downgraded or fined.

## What works now (probe/code verified, seed 1)

- `seedOrderRefugeCheck` (`src/farmbench/engine/input-market.ts#seedOrderRefugeCheck:288-305`) checks `refugeAcres/totalAcres` against a default `requiredPct = 0.2` and delegates to `refugeComplianceMet`. Probe: an order with `refugeAcres:8, refugeTotalAcres:40` returned `refugeChecked:true, refugeCompliant:true`; one with `2/40` returned `refugeCompliant:false` and a `SEED_REFUGE_SHORTFALL` notice (`input-market.ts:781-823`). The check is report-only by design; the block belongs to planting activation.
- The attestation is persisted on the order's specialty identity (`approvedSkuId`, `refugeAcres`, `refugeTotalAcres`, `stewardshipAuditPassed`) and copied into the delivered inventory lot (`input-market.ts:704-725`, `:754-767`, `:925-936`). Probe: the delivered `seed-corn` lot carried `specialtyIdentity: {approvedSkuId:'seed-corn', refugeAcres:8, refugeTotalAcres:40, stewardshipAuditPassed:true}`.
- The numeric gate itself is correct and bounded: `refugeComplianceMet` computes `refugeAc/totalAc >= requiredPct` and rejects non-finite/negative/over-1 inputs (`src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet:227-242`, constant at `:224`).
- The saved-trait-seed half of the stewardship audit is live and settles cash (`stage-6-stewardship.md`).

## What is broken or missing now

- **F-05 (Medium): the refuge gate is waived at audit when no record exists.** `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates:580-630`) computes `refuge = record.refugeTotalAcres === undefined || (record.refugeAcres !== undefined && refugeComplianceMet(...))` at `:615-618`. A lot planted with no refuge attestation therefore passes the refuge gate as if compliant. All five entries in `SPECIALTY_PROGRAMME_TERMS` (`:430-529`) list `approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample` (and `malting_spec` for barley) but no refuge document, so filing programme paperwork never forces a refuge record to exist. (This matches advisory N-02 in the related `identity-preserved-contract-grain-farmer` v3 audit.)
- **F-04 (Medium): a zero-acre attestation is a harness error**, not a validation rejection (see `stage-2-ordering.md`). An agent probing the boundary gets `HARNESS_ERROR` rather than a useful correction.
- `get_specialty_terms` only returns programme ids (`ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `ethanol_processor`) in the probe; it does not surface the required 20% refuge share or an `enablingTool` before the order, so the agent cannot discover the rule from the tool surface alone.

## Exact fixes

1. In `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:615-618`), fail closed for programmes that require refuge: when the programme's documents include a refuge/stewardship row (or unconditionally for trait programmes), require a persisted `refugeTotalAcres` and `refugeAcres` and call `refugeComplianceMet`. Add a `refuge_record` row to the applicable `SPECIALTY_PROGRAMME_TERMS.documents` arrays (`:430-529`) so filing forces the evidence.
2. Publish the required share and the ordering action in `get_specialty_terms` output (`src/farmbench/tools/registry/markets-specialty.ts`), e.g. `requiredRefugePct: 0.2, enablingTool: 'order_input'`; return `enablingTool: 'order_input'` on a missing-refuge settlement failure.
3. Validate refuge inputs at `src/farmbench/tools/registry/inputs.ts:161-244` (F-04) so a zero/negative total is a `VALIDATION_ERROR` with the accepted band in `data`.
