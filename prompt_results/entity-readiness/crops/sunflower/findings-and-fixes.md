# Findings and fixes — `sunflower`

Severity scale (prompt §6): **Critical** core-loop blocker / state corruption / harness crash /
money mint; **High** advertised capability dead, materially misleading, economically
exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material
agent friction; **Low** localized schema/document/helper drift.

No Critical or High finding was found in the current source. All open items are provenance /
estimate / observability-lane gaps, and none is a runtime-proven defect (runtime was not
probed). Severity counts: **Critical 0 · High 0 · Medium 0 · Low 5** (plus 4 resolved items
recorded below).

## Open findings

### SF-01 — Low — provisional provenance on the sunflower reference rows
- **Claim class:** source-verified.
- **Finding:** `src/farmbench/catalog/data/crops/sunflower.json#provenance` marks calendar,
  GDD, seeding, fs25 seed rate, yield, economics and nitrogen as `estimate|fs25_reference|
  usda_nass` with confidence `low`. The 2,200 lb/ac / 25¢/lb / 50 lb/ac / 1,200 GDD figures are
  estimates, not calibrated buyer quotes. `get_crop_guide` already forwards catalog provenance
  generically, but the sunflower crop bulletin does not surface a per-row confidence warning
  that would stop an agent treating 25¢/lb as a firm bid.
- **Exact fix:** in `src/farmbench/tools/registry/observability.ts#getCropGuide`, add a
  `provenanceConfidence` / `estimateWarning` field on the sunflower crop card sourced from
  `catalogCrop.provenance` (low = "provisional estimate; not a firm quote"), and bind each
  low-confidence row to its `SOURCE_REGISTER` entry via `src/farmbench/catalog/source-register.ts#provenanceEvidenceFor`.
  No numeric values change.
- **Positive regression:** a `get_crop_guide` call for `sunflower` returns a visible
  low-confidence/estimate marker beside the 25¢/lb and 2,200 lb/ac rows.
- **Negative regression:** a calibrated (non-low) crop card does not emit the marker, and no
  caller can attach a firmness label that overrides the catalog provenance.

### SF-02 — Low — nutrient uptake baseline targets 2,500 lb/ac above the 2,200 lb/ac ceiling
- **Claim class:** source-verified (flagged as a source-verified open item in the prompt's
  "Current implementation notes").
- **Finding:** `src/farmbench/engine/nutrient-demand.ts#UPTAKE_BASELINES` sunflower row has
  `targetYield: 2500` (`lb/ac`) while `sunflower.json#yield_ceiling.quantity` is 2,200 lb/ac.
  Uptake (`cumulativeBetaUptake`, 112 kg N/ha) and the harvest removal profile therefore size
  demand ~13.6% above the realised ceiling, so a top-yielding sunflower stand is judged against
  a slightly larger nutrient bill than its own ceiling justifies. It is not a cash mint or a
  wrong-unit conversion; it is an estimate/low baseline inconsistency. Confirmed current source
  (not merely historical).
- **Exact fix:** set `UPTAKE_BASELINES.sunflower.targetYield` to `2200` (match
  `catalog/data/crops/sunflower.json#yield_ceiling.quantity`) and, if the literature 2,500 basis
  must be retained, add an explicit `basis: 'literature-target'` field plus a disclosure in the
  `get_crop_guide` card; keep the kg/ha demand rows unchanged unless a recalibration is intended.
- **Positive regression:** a 2,200 lb/ac sunflower lot's in-season N uptake and harvest export
  reconcile to the catalog ceiling (no >ceiling demand residual).
- **Negative regression:** other crops' uptake baselines (canola 50 bu/ac, sorghum 120 bu/ac)
  remain byte-identical.

### SF-03 — Low — no paired hive / no-hive economics lens for sunflower
- **Claim class:** source-verified.
- **Finding:** the pollination response is live (`agronomy.ts:1401` flowering tick and
  `crop-completion-harvest.ts#harvestPollinationValueFactor`), and `get_field_status` publishes
  hives required/effective and `manage_bees` as the enabling tool. But there is no shipped
  fixed-seed lens that reports realised yield/hive-cost net benefit, so the persona's question
  "does the paid hive boost pay for itself?" cannot be answered from source alone.
- **Exact fix:** add an observability lane in `src/farmbench/engine/profit-opportunities.ts`
  (or the `get_field_status` pollination block at
  `src/farmbench/tools/registry/observability.ts:804`) that pairs `harvestPollination` and
  `requiredHivesPerAcre('sunflower')` against the contracted-hive cost from
  `src/farmbench/tools/livestock/registry-apiary-contracts.ts`, publishing
  `marginalYieldLb` and `netCentsAfterHiveCost` for a `sunflower` field at flowering.
- **Positive regression:** with hives at the required 0.5/ac and favourable forage weather, the
  lane reports a positive yield delta and net cents above hive cost.
- **Negative regression:** with no hives at flowering, the lane reports a shortfall and zero
  marginal benefit; the figure is state-derived, not a caller label.

### SF-04 — Low — no fixed-seed 365-day sunflower economics lane
- **Claim class:** source-verified (scope limitation, not a code defect).
- **Finding:** no committed artifact or shipped lane establishes a fixed-seed sunflower net
  return after seed, N/P/K, lime, crop protection, 143 L/ha planting, hired hive, fuel, drying,
  freight, insurance and custom work. Prompt §2/§13 explicitly forbids inferring entity
  profitability from the scripted reference or from seed 1. Economic viability is therefore
  **not established**.
- **Exact fix:** add a fixed-seed evaluation lane keyed to seed/ruleset/opening/horizon that
  reconciles the 22,000 seeds/ac, 50 lb/ac N, hive cost, and graded 25¢/lb sale into a
  per-acre net; cite it as `source-verified estimate` until a runtime run exists. No engine
  change is required for the audit itself.
- **Positive regression:** a careful sunflower arm (warm seedbed, timely N, hives at flowering,
  dry-down to 8–10%, signed oil contract) clears all posted costs in the lane.
- **Negative regression:** a neglect arm (no hives, late planting, wet bin) does not, and the
  two arms use the same seed/weather draw.

### SF-05 — Low — prompt-named loss helpers are advisory, not settlement callers
- **Claim class:** source-verified.
- **Finding:** the prompt (§3.8/§3.9) names `timing-curves.ts#shatterLossFactor` and
  `timing-curves.ts#lodgingLossFactor` as "consumed at settlement". Current source keeps both
  as advisory aliases with no production settlement caller (`lat.md/crops.md` and
  `lat.md/events-markets.md` already document this). Live sunflowers losses are priced by
  `src/farmbench/engine/yield.ts#lodgingStressFactor` (via the agronomy→harvest path) and
  `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` /
  `src/farmbench/engine/timing-curves.ts#standingShatterPct`. This is label drift, not a missing
  mechanic; no sunflower yield/harvest loss is currently unpriced because of it.
- **Exact fix:** update the tool/observation labels in
  `src/farmbench/engine/timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS` (and any prompt-facing
  text) to name `lodgingStressFactor` / `harvestShatterFactor` as the live paths, or, if the
  advisory helpers are intended to settle, wire them once at harvest and remove the duplicate
  live factor so losses are not double-counted.
- **Positive regression:** a lodged/delayed sunflower lot shows one non-zero field-side loss
  share in `get_field_status` and on the lot, sourced to the live helper.
- **Negative regression:** enabling the advisory alias does not add a second loss to the same
  lot (single-writer invariant holds).

## Resolved since prior audit

These were open in the historical report / prompt notes but are **resolved in current source**
and are deliberately not re-reported as open findings. Evidence class: source-verified.

- **0.9 final-stand fraction not applied to sunflower yield (prior SF-03).** Resolved.
  `src/farmbench/engine/crop-completion.ts:1025-1026` now computes
  `yieldPopulationFactor = planterPopulationFactor * finalStandFraction` for **every** crop,
  and feeds it to `yieldPotential(...)` at line 1058. Sunflower's 0.9 from
  `sunflower.json#planting.typical_final_stand_fraction` reaches realised yield. The canola
  special case at `crop-completion.ts:1047` only publishes a crust/replant target; it is not a
  yield haircut. (The prompt's "Current implementation notes" still lists this as remaining,
  but the current source supersedes that note.)
- **Pollination boost cosmetic-only.** Resolved. `agronomy.ts:1401-1412` computes
  `canonicalPollinationFactor` for a flowering stand, folds it into `dailyQualityProduct`
  (`phenology.ts:955,823`), and `crop-completion-harvest.ts#harvestPollinationValueFactor`
  reuses the same hive/weather authority at harvest (consumed at
  `crop-completion-harvest.ts:1377`). `get_field_status` (`observability.ts:804-818`) publishes
  the factor and `manage_bees` enabling tool.
- **Caller-controlled sale pricing.** Resolved. `settledLotPriceCents`
  (`market-sale-paths.ts#settledLotPriceCents`) is the single authority; `sell_spot`,
  `markets-specialty.ts`, `market-channels.ts` and livestock/direct paths all call it and echo
  caller price/discount/IP labels into `ignoredArgs`.
- **Mulch/non-till residue credit and grain-handling profile.** Resolved.
  `timing-curves.ts#MULCH_BONUS_CROPS` contains `sunflower`; `crop-quality.ts` resolves the
  oilseed profile (`28–32 lb/bu`) rather than a missing-profile 56 lb/bu default.
- **Water-stress diagnostics advisory-only (prompt note).** Resolved. `waterStressKyDiagnostics`
  is live in observation/view/tool paths per `lat.md/crops.md`; the live ET-deficit path is
  `yield.ts#etDeficitYieldFactor` over `WATER_STRESS_KY.sunflower`.

## Historical (not used as current status)

The prior folder's `stages.md`/`README.md` (seed `1`, verdict "Partially functional") and its
SF-01…SF-05 rows were read as leads only. SF-02 (2,500 vs 2,200) and the provenance caveat are
re-derived from current source and retained with fresh evidence; SF-03 (final-stand) is resolved
as above; its "pollination live" note is confirmed. No runtime claim from that report is carried
forward.
