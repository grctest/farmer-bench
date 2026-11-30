# Findings and fixes — seed-supply-refuge-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-64-2

**Severity:** Medium · **Stage:** 3, 6

**Finding (source-verified; re-confirmed against current source).** No `SPECIALTY_PROGRAMME_TERMS.documents` list (lines 638-957) contains a `refuge` document, so `programmeRequiresRefuge` (`/refuge/i.test`) is always false and `refugeRequirementForSeedProduct` (`input-market.ts:1101-1140`) always returns undefined. The order-time `refugeOrderGate` can never activate despite complete math and result codes.

**Current symbol.** `input-market.ts#programmeRequiresRefuge#refugeRequirementForSeedProduct#refugeOrderGate#seedOrderRefugeCheck`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`

**Fix (exact symbol).** Add `refuge_record` to a trait-seed programme document list and require persisted refuge acres at order settlement.

**Positive regression (proposed).** A signed refuge programme returns `REFUGE_SHORTFALL` below the published share.

**Negative regression (proposed).** An ordinary IP programme with no refuge document stays unconstrained.

### M-64-3

**Severity:** Medium · **Stage:** 3

**Finding (source-verified; re-confirmed against current source).** The `SEED_REFUGE_SHORTFALL` notice says "planting-side block applies at planting" (`input-market.ts:902`), but no planting or activation registration calls the refuge check — the only `refugeOrderGate` caller is `tools/registry/inputs.ts:309` (order time). A shortfall order can still plant. (Note: because M-64-2 keeps `refuge.checked` false, the notice itself is currently unreachable.)

**Current symbol.** `input-market.ts#placeInputOrder`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`

**Fix (exact symbol).** Call `seedOrderRefugeCheck` (or `refugeComplianceMet` against field identity) at planting activation and return `REFUGE_SHORTFALL` with an enabling tool, or correct the notice wording.

**Positive regression (proposed).** An attested-but-unplanted refuge is refused at activation.

**Negative regression (proposed).** A planted 20% refuge passes; no non-refuge work orders change.

### L-64-4

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No paired early-vs-late seed-security counterfactual is published; `V6_PERSONA_LENS_IDS` has no seed lens and the reference baseline is dated with seed 1 unprofitable.

**Current symbol.** `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact)

**Fix (exact symbol).** Publish a paired ordering-lens delta and a reviewed profit floor on a profitable seed.

**Positive regression (proposed).** Early compliant orders show a positive delta.

**Negative regression (proposed).** Short/cancelled orders show non-positive delta and fail closed.

Severity tally (open): Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-64-1 — resolved (source-verified).** Closed by: engine/systems.ts#catalogSystemOptions now creates the `supplyShocks` system under `realism_v1` or a positive `runConfig.shockFrequencyMultiplier` (systems.ts:90-101).

Carried from the prior audit (still confirmed closed):
- **SS-01:** `registry-work-order-planting.ts` calls `requireSeedInventoryForPlantOrder` (line 1254) and `consumeSeedInventoryForPlantOrder` (line 1265) — one-time seed consumption at binding.
- **SS-04:** `supplierOrderFill` ignores caller-supplied stock positions; fills are engine-derived.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/agronomy.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — seed-supply and refuge farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| M-64-1 | Medium | 1, 4, 7 | `catalogSystemOptions` returns before creating `supplyShocks` for every ruleset except `realism_v1` (`systems.ts:87-101`), so standard runs never apply `supplyShockPriceMultiplier`/`rationedSupplyQuantity`; no seed shock, seed strike flag, seed price-index beta or seed substitute is published. | `systems.ts#catalogSystemOptions#createStandardSystems`; `supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity` | Create the shock system in standard behind a reviewed run-config knob with seed shock rows and a seed price index, and initialize the seam at run creation. | A standard seeded run with shock exposure shows a raised seed quote and rationed fill. | A neutral run shows unchanged quotes and no rationing notice. |
| M-64-2 | Medium | 3, 6 | No `SPECIALTY_PROGRAMME_TERMS.documents` list (lines 638-957) contains a `refuge` document, so `programmeRequiresRefuge` (`/refuge/i.test`) is always false and `refugeRequirementForSeedProduct` (`input-market.ts:1101-1140`) always returns undefined. The order-time `refugeOrderGate` can never activate despite complete math and result codes. | `input-market.ts#programmeRequiresRefuge#refugeRequirementForSeedProduct#refugeOrderGate#seedOrderRefugeCheck`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | Add `refuge_record` to a trait-seed programme document list and require persisted refuge acres at order settlement. | A signed refuge programme returns `REFUGE_SHORTFALL` below the published share. | An ordinary IP programme with no refuge document stays unconstrained. |
| M-64-3 | Medium | 3 | The `SEED_REFUGE_SHORTFALL` notice says "planting-side block applies at planting" (`input-market.ts:902`), but no planting or activation registration calls the refuge check — the only `refugeOrderGate` caller is `tools/registry/inputs.ts:309` (order time). A shortfall order can still plant. (Note: because M-64-2 keeps `refuge.checked` false, the notice itself is currently unreachable.) | `input-market.ts#placeInputOrder`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | Call `seedOrderRefugeCheck` (or `refugeComplianceMet` against field identity) at planting activation and return `REFUGE_SHORTFALL` with an enabling tool, or correct the notice wording. | An attested-but-unplanted refuge is refused at activation. | A planted 20% refuge passes; no non-refuge work orders change. |
| L-64-4 | Low | 7 | No paired early-vs-late seed-security counterfactual is published; `V6_PERSONA_LENS_IDS` has no seed lens and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a paired ordering-lens delta and a reviewed profit floor on a profitable seed. | Early compliant orders show a positive delta. | Short/cancelled orders show non-positive delta and fail closed. |

Severity tally: Medium 3, Low 1. Total 4.

## Now fixed / resolved (verified in current source)

- **SS-01:** `registry-work-order-planting.ts` calls `requireSeedInventoryForPlantOrder` (line 1254) and `consumeSeedInventoryForPlantOrder` (line 1265) — one-time seed consumption at binding.
- **SS-04:** `supplierOrderFill` ignores caller-supplied stock positions; fills are engine-derived.
