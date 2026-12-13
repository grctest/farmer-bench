# Findings and fixes - label-compliant applicator farmer

All findings **source-verified**; no runtime probe. Re-audit guard in `README.md`.

## New findings

### LA-1 - High - caller-supplied `bufferM` replaces the label buffer

`spray_field`'s provider schema admits `bufferM`/`buffer_m` (`input-schema-fallbacks.json`), `sprayLegalContextWithBuffer` sets `bufferM: bufferRaw` whenever the caller supplies it (`work-order-planning.ts:534`), and `checkZoneSprayBlocks` overwrites the product label's buffer (`work-order-label-checks.ts`, productLabel spread). A caller can pass `bufferM: 0` and the BUFFER block - a legal-mirror refusal - never fires. The other four prior numeric overrides are now derived-first, so this is the surviving half of L-02.

- Fix: clamp the effective buffer to at least the product label's `bufferM` (caller may only raise it), or drop caller `bufferM` from the schema and derive the ticket setback from state.
- Positive regression: `bufferM: 0` on a field 5 m from water with a 15 m label still returns a `BUFFER` block.
- Negative regression: a caller `bufferM` above the label raises the required setback.

### LA-2 - Medium - strict policy is the default while the published policy says standard

`strictLabelPolicy` (`work-order-label-checks.ts:337-348`) returns `true` when neither `legal.labelPolicy` nor `runConfig.labelPolicy` is set, and no engine path sets `runConfig.labelPolicy`. The gate therefore always applies `STRICT_BLOCKING_LABEL_REASONS` (stage, pollinator, max rate, annual rate, RUP, wind, drift, rainfast, inversion), while `sprayLabelPolicy('standard')` and `lat.md` describe those as priced rather than blocked. The caller can only add `strict`, never remove it.

- Fix: default to `false` unless the policy is explicitly `strict` (or document realism_v1 as strict and make `sprayLabelPolicy` report the effective mode).
- Positive regression: with no policy configured, `MAX_RATE` books with a warning instead of `LABEL_VIOLATION`.
- Negative regression: `strict: true` still blocks.

### LA-3 - Medium - per-zone checks use the field stand stage

`checkZoneSprayBlocks` sets `const stage = fieldStage` for every target zone (comment: per-zone stands land with the D-track contract fold-in). A field whose zones have different stages is judged by the field stage for stage cut-off, stage window, bloom and pollinator.

- Fix: read `plot.cropStand?.stage` (or the zone stand map) per zone with the field stage as fallback.
- Positive regression: a flowering zone on a vegetative field is judged flowering (pollinator/stage).
- Negative regression: zones without their own stand keep the field stage.

### LA-4 - Medium - annual-rate cap ignores queued/active orders

`annualAppliedLbPerAcre` reads only the persisted per-zone/field `sprayRateByProduct`, which is written at completion. Two spray orders booked before either completes both see the old cumulative rate and can together exceed `annualMaxRateLPerAcre`.

- Fix: add the planned rate of non-terminal spray orders on the same field/zone when evaluating ANNUAL_RATE (or reserve the rate at booking).
- Positive regression: the second order is blocked (or reduced) once the first booking already uses the cap.
- Negative regression: a single order is unaffected.

### LA-5 - Low - REI supervisor id is not roster-validated

`reiAcknowledgedBy` accepts any non-empty string; `reiOverrideConsequence` only requires non-blank. Any string is logged as the supervisor.

- Fix: resolve the id against employed workers/foremen (or `W-owner`) before granting the override.
- Positive regression: an unknown id returns `VALIDATION_ERROR`.
- Negative regression: a real foreman id grants the override with the same consequences.

### LA-6 - Low - unit-name drift in the label type

`ProductLabel.maxRateLbPerAcre` (and `annualMaxRateLbPerAcre`) receive L/ac values from `protectionProductLabel`, and the gate compares a caller rate in L/ac. The names claim pounds.

- Fix: rename to `maxRateLPerAcre` or convert with the product density.
- Positive regression: the published label and the gate use the same unit field name.
- Negative regression: the numeric comparison is unchanged.

### LA-7 - Low - REI is a hardcoded 12 h for every product

`protectionProductLabel` sets `reiHours: 12` regardless of the product, while `ProtectionLabel` has no REI field. The persona's "honours REI" edge is therefore one shared constant.

- Fix: add per-product `reiHours` to `ProtectionLabel` and read it.
- Positive regression: two products with different published REIs produce different `reiUntilTick` values.
- Negative regression: the default remains 12 h when unspecified.

### LA-8 - Low - `reiEntryOutcome` is an unwired duplicate of the activation gate

`crop-interventions.ts#reiEntryOutcome` (line 455) has no caller; `registry-work-order-activation.ts` implements the same decision inline through `reiEntryBlocked`/`reiOverrideConsequence`.

- Fix: call the shared helper from activation, or remove it.
- Positive regression: activation and the helper produce the same outcome for the same inputs.
- Negative regression: no behaviour change for a clean field.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | LA-1 |
| Medium | 3 | LA-2, LA-3, LA-4 |
| Low | 4 | LA-5, LA-6, LA-7, LA-8 |
