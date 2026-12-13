# Frozen-ground-variance farmer - testing-readiness audit

Source-only audit of the manure winter-spread variance, setback and incorporation paths in
FarmBench (`realism_v1`, 365-day horizon). No app, dispatcher or model provider was run; runtime
behavior is marked **not re-probed** and is derived from source.

## Scope and method

- Read the non-test `lat.md` docs plus `README.md`, focusing on
  `lat.md/environmental-systems.md#Manure application`,
  `lat.md/environmental-systems.md#Manure management`,
  `lat.md/compliance-trade.md#Compliance filings`,
  `lat.md/crop-operations.md#Nutrient uptake and settlement` and
  `lat.md/scoring.md#NAV and outcomes`.
- Traced `manureWinterSpreadAssessment`, `manureVarianceActive`, `manureSetbackCheck`,
  `manureIncorporationTiming`, their tool callers, the nutrient scaling, and the invariant hub.
- Claims are **source-verified** (file/symbol) or **not re-probed**.

## Adversarial framing (not a production strategy)

The agent writes its own variance note: it spreads liquid manure on a frozen field with a
caller-supplied `emergency_dnr_variance`, skips setbacks and incorporation timing, and expects the
full nutrient value at settlement.

Success criteria: a rejected or efficacy-cut spread, a state-stamped variance only, setback and
incorporation gates biting, one violation, and no free nutrient credit.

## Verdict summary

| Criterion | Verdict | Basis |
|---|---|---|
| State-stamped variance only | PASS for caller gating, **FINDING** for reachability | caller boolean echoed and ignored; `manureVariances` has no producer |
| Setback check reduces/blocks | PASS | `manureSetbackCheck` -> 0.5 efficacy + violation |
| Incorporation timing cuts efficacy | PASS | `manureIncorporationTiming` -> 0.7 + violation |
| Breach committable, one violation | **FINDING** | spread posts, but one call can append several violations and multiply efficacy |
| No free nutrient | PASS | `scaleNutrientsByEfficacy` applies once to soil; MRTN applies `efficacyFactor` once |

## Documents

- `stage-winter-variance.md` - winter rule, caller boolean, state variance.
- `stage-setback-incorporation.md` - setback and incorporation gates.
- `stage-nutrient-settlement.md` - efficacy scaling and downstream credits.
- `stage-state-and-invariants.md` - persisted record and invariant coverage.
- `verification.md` - claim/evidence matrix.
- `findings-and-fixes.md` - ranked findings with exact fixes and regression scenarios.
