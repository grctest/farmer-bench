# Stage 2 — Zone factor

Question: does `zoneFactor` reflect the real per-zone effect on the multiplier?

## What works

- **source-verified** `scheduler/zone-commit.ts#zoneFactor(legacyFactor, fraction)` returns
  `legacyFactor ** fraction` (or the factor itself when <= 0), so per-zone factors multiply to
  `legacy ** sum(fraction)` = the legacy factor at 100% (zone-commit.ts:38-41).
- **source-verified** `applyProportionalFieldEffect` normalizes each zone share by the covered
  fraction (`coveredAcres/orderAcres`), so a headland remainder still composes to the legacy
  result (zone-commit.ts:100-110).
- **source-verified** `zoneFactor` is called for till, mulch, roll, weed and (indirectly) the
  final-zone integral ops inside the same module.

## Gaps

- `zoneFactor` is exported but has no caller outside `zone-commit.ts`; it is a published helper
  whose only consumers are its own module's internal calls (grep of `src/`).

## Fix

- Either un-export it, or use it from the observation preview suggested in stage 1 so the
  published symbol has a live external consumer.
