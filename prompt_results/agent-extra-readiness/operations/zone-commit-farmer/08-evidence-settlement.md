# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that composition holds, or is it cosmetic?

## What works

- **committed-artifact** `tests/unit/engine/work-orders-zones.test.ts` covers idempotent commit,
  pause/resume preservation and factor composition; `tests/unit/engine/zone-commit-grid-delta.test.ts`
  and `tests/unit/engine/zoned-harvest-parity.test.ts` cover the grid-delta and harvest parity paths.
- **source-verified** each commit emits a `ZONE_COMPLETE` effect (`result.event`) into the live
  effect stream (scheduler/index.ts:1165-1167), so a run records which zones composed when.
- **source-verified** the committed zone set is persisted on the order and survives pause/resume,
  so replay from a snapshot cannot re-apply.

## Gaps

- No committed test drives `applyZoneCompletion` for the D/E-owned ops at the multiplier level;
  the harvest/zones parity tests cover settlement, not field-scalar composition.
- The `TypeError` refusal for an incomplete zone is untested at the boundary.

## Fix

- Add a table-driven test over all `ZONE_COMMITTABLE_OPS` plus `applyZoneDECommit`, asserting final field scalars equal the whole-field legacy application and that an incomplete commit returns a domain code (after the stage-5 fix).
