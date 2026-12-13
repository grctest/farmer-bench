# Stage 6 - Composition

Does the whole-field multiplier equal the documented composition of all zone factors?

## What works

- Algebraically yes. Each C-owned commit multiplies the field scalar by `f^(z_i/A)` (`zoneFactor`, `src/farmbench/engine/scheduler/zone-commit.ts:42-46`), and the caller commits every zone exactly once (stage 4), so the product is `f^(sum z_i / A)`. With `A = sum z_i` for zoned orders (`resolveZoneRequest` returns the zone total and callers use it as acres, `src/farmbench/tools/registry-work-order-zones.ts:60-210`; `src/farmbench/tools/registry-work-orders.ts:780`), the exponent is exactly 1 - the legacy whole-field multiplier (`lat.md/scheduler.md#Coverage encoding and zone commits`).
- The legacy whole-field completion is deliberately skipped for zoned C-owned ops so the multiplier is not applied twice (`src/farmbench/engine/scheduler/index.ts:2500-2525`).
- Headland normalization (`zone-commit.ts:110-120`) keeps the composition equal to legacy even if zones do not sum to acres, because each exponent is divided by the covered fraction.
- Integral effects are final-zone-only: `stone_pick` drops one stone class and `bale_straw` zeroes residue only on the last commit (`:195-214`), so partial commits never over-apply.

## What is broken or missing

- **`FB-06-01` (High) applies here too**: while the *field scalars* compose correctly, the inventory side effects of the same zone commits are dropped by the reconciliation (`scheduler/index.ts:1488-1513`), so a harvest's whole-field result is not actually composed into the farm state.
- Floating-point composition is order-independent only up to rounding: `zoneFactor` uses `**`, and the lime path rounds pH per commit (`zone-commit.ts:144-158`), so the final pH is not guaranteed bit-identical to one legacy step.
- No invariant checks the composed multiplier against the legacy value; composition is a mathematical property of the code, not an asserted one.

## How to fix

- Fix the inventory reconciliation (`FB-06-01`).
- Add an assertion (or test) that committing all zones of a zoned order yields the same scalar field state as the legacy whole-field path within a tolerance, and make the lime math cumulative rather than per-step rounded.

## Evidence

- `src/farmbench/engine/scheduler/zone-commit.ts:42-46,110-120,144-158,195-214`; `src/farmbench/engine/scheduler/index.ts:1488-1513,2500-2525`; `src/farmbench/tools/registry-work-order-zones.ts:60-210`; `src/farmbench/tools/registry-work-orders.ts:780`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`.
- Test intent (read, not run): `tests/unit/engine/work-orders-zones.test.ts:315` ("Two half-zone commits equal one legacy full-field till").
- Runtime: not re-probed.
