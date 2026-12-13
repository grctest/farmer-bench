# Stage 2 - Zone factor

Does `zoneFactor` reflect the real per-zone effect on the multiplier?

## What works

- `zoneFactor(legacyFactor, fraction)` returns `legacyFactor ** fraction` for positive factors and the factor unchanged otherwise (`src/farmbench/engine/scheduler/zone-commit.ts:42-46`).
- Its live callers are all inside `applyProportionalFieldEffect` (`zone-commit.ts:99-221`): till residue 0.5, weed seedbank 0.9, phosphorus stratification 0.7, lime pH 0.8, mulch 0.6, roll 0.9, weed 0.5 (`:131-191`). Each call turns a legacy whole-field multiplier into the per-zone share.
- The fraction passed is `zone.acres / order.acres` normalized by the covered fraction (`:78-80,110-120`). Because zoned orders set `order.acres` to the summed zone acres (`resolveZoneRequest` returns `total`, `src/farmbench/tools/registry-work-order-zones.ts:60-210`; callers use `zoneRequest.acres`, `src/farmbench/tools/registry-work-orders.ts:780`), the covered fraction is 1 and the exponent is exactly `zoneAcres/orderAcres`.
- Composition is algebraic: the product over all zones of `f^(z_i/A)` is `f^(sum z_i / A) = f`, i.e. the legacy whole-field multiplier at 100% (`lat.md/scheduler.md#Coverage encoding and zone commits`).

## What is broken or missing

- `zoneFactor` is exported but has no caller outside its own module (source-wide grep finds only the six internal uses). That is acceptable (it is a pure helper named by the doc), not a defect, but it means the documented name is not part of any public runtime contract.
- The lime pH credit is composed through `zoneFactor(0.8, ...)` on the *distance to 6.8*, with a clamp to 4.5..8.5 and rounding to 3 decimals per commit (`:144-158`). Per-commit rounding means the composed pH is not bit-identical to a single legacy step; it is within rounding tolerance but not exactly the legacy multiplier.
- The factor is applied before the commit bit is set (`applyZoneCompletion` returns both together, `:81-95`); if a caller discarded the returned order, the effect would apply again on retry. The only caller does persist the bit (stage 4).

## How to fix

- Document `zoneFactor` as internal or export it through the public barrel if it is meant to be agent-facing.
- To keep composition exact, compute the pH from the initial value and the cumulative committed fraction rather than multiplying rounded intermediates.

## Evidence

- `src/farmbench/engine/scheduler/zone-commit.ts:42-46,78-80,99-221`; `src/farmbench/tools/registry-work-order-zones.ts:60-210`; `src/farmbench/tools/registry-work-orders.ts:780`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`.
- Runtime: not re-probed.
