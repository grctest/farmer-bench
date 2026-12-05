# Findings and fixes — 27 irrigation and water rights

All **source-verified** (runtime not re-probed). Prior lead F27-01 re-derived below; F27-02…F27-05 are this audit's additional findings.

## F27-01 — High — VRI factors scale effective water but rights/energy charge full pumped depth (still reproduces)

- Evidence: `settleVariableIrrigation` (`src/farmbench/engine/variable-irrigation.ts:100–124`) sets each zone's `appliedMm` to the full pass depth and `effectiveMm = applied × factor`. `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:1749–1795`) credits soil with the acreage-weighted effective mean, but debits rights `usedMl` and energy cost on the full `appliedMm × order.acres`. Arithmetic: two equal zones at factor 0.5 → soil receives 0.5×applied, rights/energy pay 1.0×applied — half the paid water; at factor 1.5 the field receives 1.5× pumped (pre-cap). VRI therefore cannot save pumped volume, rights, or energy — its advertised purpose. Prompt note ("Still open (High): F27-01") confirmed against current source.
- Fix: Charge rights/energy on the acreage-weighted *applied* volume: in `settleVariableIrrigation`, define zone applied depth as `appliedMm × factor` (the depth actually pumped to that zone) and effective as applied (× uniformity/setback at settlement); in `applyIrrigateCompletion`, compute `volumeMl`/energy from `Σ zone.appliedMm × zone.acres`, and disclose both pumped and effective totals in the irrigation event. Keep the legacy `variableIrrigationFactor` scalar consistent (it already acreage-weights).
- Positive regression: two equal zones factors 0.5/1.0, applied 20mm over 10ac → rights usedMl equals 15mm×10ac volume, energy likewise; zone soil credits 10mm/20mm; total soil credit equals pumped.
- Negative regression: factors 0.5/0.5 → usedMl halves vs factorless pass (currently unchanged — the bug); factor >1.5 or unknown zone → `VALIDATION_ERROR` at `set_variable_irrigation` (already passes, keep).

## F27-03 — Medium — Caller-supplied growth stage and uniformity override persisted truth at settlement

- Evidence: `createIrrigateWorkOrder` accepts caller `growthStage`/`uniformityPct` into the effect (`registry-work-orders.ts:2143–2184`); `applyIrrigateCompletion` prefers them over persisted state: `irrigationStageWeight(cropId, effectData.growthStage ?? stand.stage)` and `effectData.uniformityPct ?? field.pivotUniformityPct` (water-rights.ts:1724–1729). Claiming `growthStage:'flowering'` on corn (1.5×) with `uniformityPct:100` inflates effective soil water up to 1.5× pumped with no pumping cost. Separately `inspect_pivot` records caller meter readings as tracked uniformity and restores a clogged pivot to 95 free on `service:true`, bypassing the priced `servicePivot` (6,000¢/+8) path.
- Fix: Ignore caller `growthStage` (always derive from `field.cropStand.stage`; echo in `ignoredArgs` if supplied). Derive uniformity from persisted `field.pivotUniformityPct` only; remove free service from `inspect_pivot` (route `service:true` to the priced `servicePivot` path or return enabling `manage_water_ops pivot`). Metered readings should be recorded as advisory observations, not tracked state, unless produced by a priced inspection.
- Positive regression: stand at flowering + maintained pivot → 1.5× stage weight legitimately applies (persisted stage), energy/rights unchanged.
- Negative regression: seedling corn with caller `growthStage:'flowering'`, `uniformityPct:100` → effective credit uses seedling 0.7 × persisted uniformity; `inspect_pivot service:true` on clogged pivot → priced service or explicit refusal, never free restore to 95.

## F27-02 — Medium — Re-buying a water right resets annual usage to zero (cap bypass by repurchase)

- Evidence: `acquireWaterRight` (`water-rights.ts:242–273`) builds a fresh right with `usedMl: 0` and filters out the prior right/well for the field (`permitId(field.id)`). `buy_water_right` imposes no same-year repurchase guard. Exhausting the annual ML mid-year and re-buying restores the full annual limit (at repurchase price).
- Fix: In `acquireWaterRight`, carry over `usedMl` from the replaced right when the new right is acquired in the same crop year (or stack `annualLimitMl`), and/or reject same-year repurchase in `buy_water_right` with a specific code when a live right exists for the field.
- Positive regression: buy right, pump 60% of limit, buy again same year → usedMl remains 60% of the (new) limit; irrigation beyond limit still clamps with notice.
- Negative regression: exhaust limit, repurchase, irrigate → `appliedMm` clamps to remaining (0) with capacity notice + allocation violation, identical to the no-repurchase path.

## F27-05 — Medium — Stage weighting creates effective water beyond pumped volume

- Evidence: `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor` multiplies the VRI-weighted depth to produce soil credit (water-rights.ts:1747–1760), while rights/energy debit pumped depth. Peak weights are 1.2–1.5 (`IRRIGATION_STAGE_WEIGHTS`), so effective soil water can exceed pumped by up to ~1.5× (× VRI up to 2.25× combined), retained up to field capacity. Yield then reads soil water that was never pumped or paid for. (Distinct from F27-03: even with honest stage input, the accounting creates water; lat.md describes stage weighting as a *timing value* signal, not a volume multiplier for soil storage.)
- Fix: Apply stage weighting to yield/quality response (ET/Ky path) rather than to soil-water storage: credit soil with pumped×uniformity×setback (≤ pumped), and let `irrigationWindowAdvice`/stage weight influence demand advice and `etDeficitYieldFactor` only. Cap `effectiveMm ≤ appliedMm` in `applyIrrigateCompletion` as a belt-and-braces invariant.
- Positive regression: peak-window pass on a thirsty stand shows higher yield response in the ET/Ky factor while soil water increases by at most the pumped depth.
- Negative regression: 20mm pumped at flowering (honest stage) → soil credit ≤20mm (currently up to 30mm); rights/energy unchanged.

## F27-04 — Low — `buy_water_right` acres argument validated then ignored; regression acknowledgement inverted

- Evidence: handler validates `acres` (0<acres≤field.acres) then discards it — right acres and the acres cost term always use `field.acres` (`water.ts:267–300`, echoed in `ignoredArgs`). Capacity regression: omission proceeds with a warning; only explicit `allowCapacityRegression:false` rejects (water.ts:354–369) — the acknowledgement semantics are backwards for a caller that wants protection.
- Fix: Either honour `acres` (right covers partial-field acres; cost and limits scale; `acquireWaterRight` gains an acres parameter) or remove `acres` from the schema. Invert the regression gate: reject on regression unless `allowCapacityRegression:true` is passed.
- Positive regression: buy for 5 of 10 acres → right acres=5, cost reflects 5 acres, irrigation feasibility uses 5-acre limit.
- Negative regression: lower-flow source on a higher-flow field without acknowledgement → rejection naming prior/new LPM; with `allowCapacityRegression:true` → proceeds with warning retained.

## No Critical findings

Frost/winter/burst-recovery, feasibility/setback gates, fertigation booking rollback, and single-posting energy/rights debits are source-live with live Night callers; the High finding (F27-01) is an accounting/effectiveness defect bounded by paid pumped volume, not an unbounded mint (though F27-03/F27-05 let effective credit exceed pumped — bounded by field capacity and stage/VRI ceilings).
