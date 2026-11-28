# Stage 2 — Unit conversion

## Contract

t/cwt and kilogram conversions must round to whole units before storage.

## Implementation and live-caller chain

`lotQuantityKg` (`engine/postharvest.ts:184-216`) returns raw conversion results: `hundredweightsToKilograms(1)=45.359237`, `shortTonsToKilograms(1)=907.18474` (`core/units.ts:103,113`). `processLot` computes `consumedKg = Math.min(lotKg, Math.round(remaining))` (`:438`) and `keptKg = Math.round(...)` (`:455`), and stores `processedKg` at `:547`.

## Evidence

- **runtime-probed:** cwt/t conversions are fractional and not safe integers.
- **source-verified:** `postharvest.ts:438,547` and `invariants-extra.ts:134-142` (finite-only check).

## Verdict

**Broken — [Q2](findings-and-fixes.md):** a large-capacity line can store a fractional `consumedKg`.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
