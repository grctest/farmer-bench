# Stage 6 — Composition

## Question

Does the whole-field multiplier equal the documented composition of all zone factors?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits` (line 23) is the load-bearing claim: `zoneFactor` computes `factor^(zoneAcres/orderAcres)` so committing every zone composes to the legacy whole-field multiplier, and `applyProportionalFieldEffect` applies it to field effects. `lat.md/design-decisions.md#Determinism first` and `#Hash order` require this to hold reproducibly; `lat.md/invariants.md#Invariant hub` requires the composed state to validate.

## What works

- Multiplicative composition of the *hardcoded* factor is mathematically correct. Probe `composition.ts`, two 20-acre zones, residue 1000: `1000 × 0.5^0.5 = 707.106`, then `× 0.5^0.5 = 500.0`, exactly the conventional legacy whole-field result from `applyFieldOperationCompletion` (`500`). Order independence holds because multiplication commutes.
- The composition is applied once, not twice: the whole-field completion is skipped for zoned C-owned orders at `scheduler/index.ts:1197-1203`, so the final residue is one legacy factor, not `0.5²`.
- Float residue is benign: `500.00000000000006` vs `500` (within `1e-9`), so state invariants are not endangered by the exponent path.
- `zoneFactor` edge cases (`fraction 0 → 1`, `fraction 1 → factor`) are correct (probe `composition.ts`).

## What is broken or missing for an AI agent

- **The composed multiplier is not the legacy multiplier outside the conventional/default case.** The `factor` in `factor^(zoneAcres/orderAcres)` is hardcoded in `applyProportionalFieldEffect`, while the legacy multiplier is configuration-dependent:
  - Reduced tillage: zoned residue `500.0` vs legacy whole-field `650.0` (`tillage-policy.ts` `residueRetention 0.65`) — probe `final.ts`, `match: false`.
  - Weeder on medium weeds: zoned seedbank `0.15` vs legacy `0.2175` (`weedToolDecision` efficacy `0.55` → `mechanicalSeedbankAfter` multiplier `0.725`) — probe `weed.ts`, `match: false`.
  - Strip-till (`0.75`), ridge (`0.7`), and no-till (`0.9`, though till is forbidden there) would similarly diverge.
- **Only residue/weed/phosphorus compose.** Legacy till also applies compaction relief, organic matter, plow-flag clearing, and failed-stand clearing (`crop-operations.ts:1091-1179`); the zoned path omits them (`zone-commit.ts:111-128`). The "whole-field multiplier" is reproduced incompletely.
- **No seed-1 artifact demonstrates composition.** The published reference is `"ruleset": "standard"` (`docs/reference/scripted-year-baseline.json:5`), and the seed-1 realism field has a single zone equal to the whole field (stage 1). A multi-zone composed result is never exercised in a published year, so the claim is cosmetic from the benchmark's evidence perspective.
- The agent has no read surface for the composed multiplier (stages 1 and 2), so it cannot verify the guarantee even when it holds.

## Fix

1. Derive the per-zone `factor` from the legacy whole-field effect at commit time (pass `tillagePolicyFor(field).residueRetention` for till and the `weedToolDecision`/`mechanicalSeedbankAfter` multiplier for weed into `applyZoneCompletion`), so `Π zoneFactor(f_i) === legacyFactor` for every configuration.
2. Mirror all legacy field effects in the zoned path, or factor the legacy completion helper so both whole-field and per-zone callers share one implementation of the multiplier and the side effects.
3. Add a metamorphic test asserting zoned composition equals whole-field completion across `TILLAGE_POLICIES` and weed stages, and publish a seeded `realism_v1` multi-zone year artifact that records per-zone commits and the final composed multiplier.

## Evidence citations

`lat.md/scheduler.md#Coverage encoding and zone commits:21-23`; `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor:43-46`, `#applyProportionalFieldEffect:94-179`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1000-1180`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES:23-60`; `--seed 1` probe fields `composition`, `reducedTill`, `zonedWeedSeedbank`, `expectedLegacyWholeField`.
