# Stage 4 — Condition baseline

`fullConditionValueCents` is stable, `USED_MACHINE_CONDITION` is a live buy stamp, but opening-fleet resale and condition-recompute use different bases.

**Verified `[SV]`.** `assetFullConditionValueCents` (`engine/machinery.ts:386-392`) prefers the stamped basis; `withRecomputedResale` preserves it at `:459-465`. `USED_MACHINE_CONDITION = 58` (`:512`) is applied by `buy_machine` at `tools/registry/machinery.ts:1204-1233` with a `realisticResaleValueCents` stamp for used units. `scenario.ts:401` stamps opening-fleet `fullConditionValueCents`, but opening resale is condition-only (1,800,000 for the utility tractor) rather than haircut-based `[RP]`.

**Gap `[SV][RP]`.** The stable basis exists but the two paths disagree; any condition write (wear, repair, storm, shop) recomputes from the haircut basis and jumps the scored field.

**Fix.** Re-stamp opening-fleet `resaleValueCents` with `realisticResaleValueCents` at scenario build, or make `withRecomputedResale` preserve the existing scale when the basis was stamped in a different regime.
