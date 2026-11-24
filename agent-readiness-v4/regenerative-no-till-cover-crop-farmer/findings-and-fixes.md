# Findings and fixes — regenerative no-till / cover-crop farmer (v4)

Severity-ranked. Every v3 finding marked `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual was re-opened against current source; no runtime probe is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 RN/RNV numbers are retained. **Status is v4 status.**

Severity: **Critical** = terminates a run or makes a mandated input unusable; **High** = blocks profitability/observability or misprices soil health; **Medium** = advisory/inert capability or dead action; **Low** = drift/cosmetic gap. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## RN-7 — High — still-open — Till refusal is incomplete and silent

**Current evidence.** `src/farmbench/tools/registry-work-orders.ts:191-196` still refuses `till` only when `field.tillageSystem === 'no_till'`, returning `TILLAGE_SYSTEM_CONFLICT` with `data: { fieldId, tillageSystem: 'no_till' }` and **no `reason` string**. `strip_till` is not covered. The check is tool-layer only: `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1103`) calls `tillagePolicyFor(field)` only for erosion/fuel effects and performs no refusal, so an engine-level completion can bypass it. Source-verified, runtime not re-probed.

**Exact fix.** Replace the literal check with a policy predicate from `src/farmbench/engine/tillage-policy.ts` (`tillagePolicyFor(field).allowsTill` or equivalent) that covers `no_till` and `strip_till`, include a human-readable `reason` in `data`, mirror the refusal in `applyFieldOperationCompletion`, and add an `assertTillageSystem` check in `src/farmbench/engine/state/invariants-extra.ts`. Regression: strip-till till order refused with a reason and engine-level completion refused on bypass.

## RN-9 — Medium — still-open — Crop plan/budget remain advisory arithmetic

**Current evidence.** `src/farmbench/engine/crop-plan.ts:50-52,109-114` still returns `assumptionOnly: true`, `basis: 'agent assumptions'` and optional `priceVsReferencePct`/`yieldVsReferencePct`. Plan supersession works (`farm-plan.ts:142,213`) and `amend:true` is accepted, but the budget is still arithmetic over caller numbers with no catalog pricing or invariant. Source-verified, runtime not re-probed.

**Exact fix.** Price the budget from catalog inputs and a calibrated yield band, or keep it explicitly `assumptionOnly` and surface that label in `get_profit_levers`; add the `assertTillageSystem` invariant from RN-7.

## RNV-2 — Low — still-open — `get_field_status` omits most regenerative fields

**Current evidence.** The `get_field_status` row builder (`src/farmbench/tools/registry/observability.ts:172-261`) now carries `tillageSystem` (`:232`) and `compaction` (`:193`), but still has no `amendmentCount`, `intercropCompanion`, `residueKgHa` or `soilNitrateKgHa`. Those keys are published on the observation path (`src/farmbench/engine/observe-views.ts:1150-1167`). A partial improvement over v3, not a closure. Source-verified, runtime not re-probed.

**Exact fix.** Extract one regenerative projection helper shared by `buildObservation` and the `get_field_status` row builder; add an `eligibleForNoTill` flag. Test that all keys appear in both tools after a policy/amendment/intercrop mutation.

## RNV-3 — Low — still-open — Stale `set_tillage_system` description

**Current evidence.** `src/farmbench/tools/registry/field-work.ts:1198` still says the policy shapes residue, compaction and erosion "on later till passes", while settlement is per-tick (`src/farmbench/engine/tillage-policy.ts:92-116`, `src/farmbench/engine/agronomy.ts:703-714`). Source-verified, runtime not re-probed.

**Exact fix.** Reword the description to state per-tick residue/compaction/erosion settlement and the fuel multiplier.

## RNV-4 — Low — still-open — `get_amendment_status` reports the lump N credit

**Current evidence.** `src/farmbench/tools/registry/soil-amendments.ts:71` still returns `nitrogenCreditKgHa: amendmentNitrogenCredit(field, state.clock)` (full catalog credit), while simulation applies the amortized `amendmentNitrogenCreditPerTick` (`src/farmbench/engine/crop-nutrients.ts:33`, imported and used at `src/farmbench/engine/agronomy.ts:13,629`). Source-verified, runtime not re-probed.

**Exact fix.** Return both `seasonCapNitrogenCreditKgHa` and `perTickNitrogenCreditKgHa` with labels, computed from the same helper the engine uses; add a 365-tick cumulative-cap test.

## RN-3 — High — PARTIAL (benchmark) / still-open — Profitability floor now enforced

**Current evidence.** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`). `scripts/check-reference-year.ts:13` sets `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold, and `:40-55` fails closed when a published flag disagrees with recomputed profit (an honestly flagged unprofitable seed 1 is allowed). `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks; the CHANGELOG records the rebalanced opening economics. Source/artifact-verified, runtime not re-probed.

**Residual.** This is the whole-farm scripted driver (including published-cap custom-work income), not a regenerative-stack-specific margin; no no-till+cover persona baseline was re-probed. **Fix:** if persona-pure profit matters, publish a dedicated regenerative reference band; do not add arbitrary constants.

## Fixed paths preserved (v3 FIXED, re-verified where cheap)

RN-1 compost flux (`agronomy.ts` amendment N via `applyNutrientFlux`); RN-2 clamped uptake; RN-5 fallbacks (`src/farmbench/tools/input-schema-fallbacks.ts`); RN-6 per-species credit (`src/farmbench/engine/intercropping.ts:257-270`); RN-8 zone rotation penalty (`agronomy.ts:1006`-region); RN-10 grazing gate (`src/farmbench/tools/registry/intercropping.ts:43-71`); RN-11 biochar persistence (`src/farmbench/engine/soil-amendments.ts:82-96,121-131`); RN-12 zoned termination N (`src/farmbench/engine/crop-operations.ts:803-887`); RN-14 amortized credit (`crop-nutrients.ts:33`, `agronomy.ts:629`); RN-16 maturity gate (`intercropping.ts:50-51,364-381`).

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

RN-7 (no reason/strip-till refusal and no engine recheck), RN-9 (advisory budget), RNV-2/3/4 (field-status keys, stale tool description, lump N credit) were re-read after the commit and are unchanged. The landed soil-test gating and crop-consult spray block in `src/farmbench/tools/registry/field-work.ts` and work-order scheduling changes do not touch the tillage-policy predicate or the amendment-status projection.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

- **RN-3** (doc half only) — the doc contradiction is closed; the profit half is PARTIAL (seed 1 unprofitable, no persona band).
- **RN-13 / RN-15 residual** — `lat.md/validity-evidence.md:11` now matches the code.
- **RNV-1** — `coverTerminationReady` (`intercropping.ts:408-420`) gates both the alert (`observe-alerts.ts:958`) and the lever (`profit-opportunities.ts:400`).
- **RN-4 partial** — `get_field_status` now exposes `tillageSystem`/`compaction` (residual tracked as RNV-2).

No other v3 regenerative finding changed status. No NEW or REGRESSED defect found.

## Recommended fix order

1. RN-7 (refusal honesty and engine recheck) — the only High-severity open correctness item.
2. RNV-2 / RNV-4 (expose the real state and applied rate on the tools the agent calls).
3. RN-9 and the Low doc residuals (RNV-3).
4. Preserve all FIXED paths and their regression tests; do not reintroduce the amendment-N inflation or zero-revenue trap.
