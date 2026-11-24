# Findings and fixes — seed-supply and refuge farmer (v4)

Every v3 finding (all NEW, no v1/v2 folder) was re-verified against current source. **No post-v3 fix landed for this scenario: all eight findings remain still-open.** Severity is relative to the persona premise that supply security is the edge. Probe evidence is limited to the `get_input_market` caller-echo check; other items are source-verified, runtime not re-probed.

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| F-01 | High | still-open | `src/farmbench/tools/registry-work-order-planting.ts:504,519-522` |
| F-02 | High | still-open (data) | `src/farmbench/engine/supply-shocks.ts`, catalog data |
| F-03 | Medium | still-open | `src/farmbench/tools/registry/inputs.ts:257-260` |
| F-04 | Medium | still-open | `src/farmbench/engine/specialty-contracts.ts:255-256`, `inputs.ts:162-165,233-237` |
| F-05 | Medium | still-open | `src/farmbench/engine/specialty-contracts.ts:658-659` |
| F-06 | Medium | still-open | `src/farmbench/tools/registry/markets.ts:1215-1229` |
| F-07 | Medium | still-open (calibration) | `src/farmbench/engine/input-market.ts:239,544` |
| F-08 | Low | still-open (verified working) | `input-market.ts#seedOrderDepositCents` et al. |

## F-01 — High — still-open — Seed shortage never blocks or delays planting

**Evidence.** `src/farmbench/tools/registry-work-order-planting.ts:477-522` computes `matchingSeedQty` and consumes real inventory only when `matchingSeedQty >= seedUnits - 1e-9 && seedUnits > 0` (`:485`); otherwise `seedCostCents` falls back to `varietyFlatCost ?? provisionalSeedCost` (`:519-522`), where `provisionalSeedCost` is `provisionalCropSeedCostCents(...)` at `:504`. There is no `INSUFFICIENT_INVENTORY` gate on the dispatcher path.

**Fix.** Require real inventory before creating an active plant order: on shortfall return `INSUFFICIENT_INVENTORY` with `enablingTool:'order_input'`, `productId:'seed-<crop>'`, and the required quantity; or queue with a resume condition cleared on delivery. Remove the provisional fallback for dispatcher runs behind an explicit legacy flag; add an activation check so a lot cannot be consumed twice and no plant runs before its ETA. Add a seed-1 regression that planting without seed is refused with the enabling hint.

## F-02 — High — still-open (open by data) — No seed shock, strike, price index, or substitute

**Evidence.** Shock helpers are wired (`supply-shocks.ts#supplyShockPriceMultiplier`, `#rationedSupplyQuantity`, `#supplyShockRationingPct:131`; `input-market.ts:586-591,634-644,638`) but no catalog shock is category `seed`, the only seed supplier has null strike/shock flags, seed SKUs have `price_index:null`, and `MACRO_COUPLING_BETAS` (`input-market.ts:41`) has no seed row. Supply shocks are also `realism_v1`-gated (`src/farmbench/engine/systems.ts:81`).

**Fix.** Add a seed-category shock with multiplier/rationing/substitutes and provenance to `shocks.json`; set strike/price-shock flags on a seed supplier; give seed SKUs a `price_index` and add a seed row to `MACRO_COUPLING_BETAS`; make substitutes map to an orderable SKU so rerouting is a real action.

## F-03 — Medium — still-open — Spurious `INPUT_ETA_REVISED` notice

**Evidence.** `src/farmbench/tools/registry/inputs.ts:257-260` guards on `rationingPct > 0`; the neutral no-shock value from `supply-shocks.ts#supplyShockRationingPct:131` is 100, so the guard is always true and the notice at `inputs.ts:276` fires on every order.

**Fix.** Change the guard to `rationingPct < 100` (or `fulfillable < requestedQuantity`) and name the started shock in the message.

## F-04 — Medium — still-open — Zero-acre refuge attestation is `HARNESS_ERROR`

**Evidence.** `src/farmbench/engine/specialty-contracts.ts:255-256` throws `RangeError` for `totalAc <= 0`; the inputs handler (`src/farmbench/tools/registry/inputs.ts:162-165`, `:233-237`) forwards `refugeAcresRaw`/`refugeTotalRaw` unvalidated. No boundary validation was added after v3.

**Fix.** Validate in `inputs.ts`: require `refugeTotalAcres > 0` and `0 <= refugeAcres <= refugeTotalAcres`; return `VALIDATION_ERROR` with the accepted band and `enablingTool:'order_input'`.

## F-05 — Medium — still-open — Refuge gate waived at audit

**Evidence.** `src/farmbench/engine/specialty-contracts.ts:658-661`: `refuge = record.refugeTotalAcres === undefined || (...)`. No `SPECIALTY_PROGRAMME_TERMS.documents` row requires a refuge document; `get_specialty_terms` does not publish `requiredRefugePct`.

**Fix.** Fail closed for refuge-requiring programmes: require persisted refuge acres when a refuge document is part of the programme, surface `requiredRefugePct: 0.2` plus `enablingTool:'order_input'` in `get_specialty_terms` and on failed settlement.

## F-06 — Medium — still-open — `get_input_market` exposes no supplier state

**Evidence.** `src/farmbench/tools/registry/markets.ts:1215-1229` calls `inputAvailability(stock, requested, reputation)` and `bulkDiscountCents(unitPriceCents, quantity, threshold, discountRate)` from caller args and returns `{available, discountCents}`. Probe confirmed caller-echo (`{available:50, discountCents:250}`). Note the handler moved from v3's `:1620` to `:1208` after a registry reorder; the finding itself is unchanged.

**Fix.** Rewrite the handler to read `context.catalog.products.supplier_policies`, `INPUT_STOCK_CAPS`, and `state.supplyShocks`, returning per-supplier delivery, tiers, caps, flags, and current quote; add a shortage alert in `buildObservation` when a ready field has no matching seed lot.

## F-07 — Medium — still-open (open by calibration) — Provisional seed economics, unbindable cap

**Evidence.** `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS:239` applied at `:544`; seed SKUs are 1-cent `estimate` floors; `src/farmbench/catalog/seed-populations.ts` bands are estimates. Unchanged from v3.

**Fix.** Source-backed seed prices, caps, and populations; publish the applied cap in order results; add a partial-fill regression; do not assert a profitability floor until external calibration lands.

## F-08 — Low — still-open (verified working) — Deposit/fill/ETA/refuge/licence/relicense

**Evidence.** `input-market.ts#seedOrderDepositCents`, `#cancelInputOrder`, `#mintOrderedSeedLot`, `#placeInputOrder`; `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `registry-work-order-planting.ts:403-419`; `registry-work-order-activation.ts:316-369`.

**Fix.** None. Preserve these behaviours when implementing F-01 and F-06 (especially the explicit relicense recovery path).

## v3 findings now closed by applied fixes

**None.** The V3 findings remediation pass (CHANGELOG.md; `lat.md/agent-readiness.md#V3 findings remediation (current implemented state)`) covered birth-year crashes, fraction-kg lots, plan amendments, auction fees, `bin_entry`, notice ids, winterisation, spray residues, and per-zone VRI/ET/frost/protected-crop/FSA-tax-lender/crew-conservation/value-added wiring. None of those touch seed ordering, seed shocks, refuge gates, or the input-market observation. All v3 findings for this scenario are therefore carried forward as still-open.

## Verification limits

Two fixed-seed probes ran (`createRun`/`createSession`/`invokeTool`) covering `get_herd_status`, `get_input_market`, adult purchase, `end_phase`, and `schedule_sync_protocol`. Ordering, refuge, shock, cap, stewardship, and profit claims are **source-verified, runtime not re-probed**; catalog/extended-data claims are verified from source and docs only. No live model provider was used.
