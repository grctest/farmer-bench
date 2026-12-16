# Findings and fixes — withdrawal-subset farmer

Source-verified; none runtime-probed.

## W-1 (Medium) — no invariant cross-checks a completed sale against an active withdrawal

- **Where:** `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) and
  `src/farmbench/engine/state/invariants-livestock.ts`; the only `withdrawal` reference is a
  note-length bound in `invariants-foundation.ts:256`.
- **What:** the "no sale survives with an active withdrawal" property is enforced only by
  tool-layer gates. A settlement path or a restored/replayed state that removed head under
  an outstanding course would pass the invariant hub.
- **Fix:** add a livestock invariant that, for each sale/death movement recorded while a
  treatment course was active, either the movement predates the treatment or a
  `withdrawalClearedAtTick` stamp exists; and that no herd's treatment record references a
  removed animal id. Keep it structural and optional-seam safe so opening states stay valid.

## W-2 (Low) — per-animal scoping can exclude treated animals when the record is scoped

- **Where:** `checkLivestockSaleAllowed` (`src/farmbench/engine/livestock-health.ts:205`),
  `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1706`).
- **What:** passing `animalIds` narrows a treatment record that carries its own ids. That is
  the documented per-head design, but it means the caller's subset decides which animals the
  gate evaluates. A herd-wide record still blocks all. The risk is a caller passing a
  subset that omits individually-treated animals.
- **Fix:** when a scoped sale is requested, intersect the requested ids with the herd's
  treated ids and refuse if any requested animal is outside the scope's treatment view; or
  always evaluate the whole herd and use the subset only for pricing.

## Confirmed-strong behaviours

- Longest outstanding course wins and names the blocking treatment.
- Caller clear flags are inert and echoed in `ignoredArgs`.
- The `unreported` escape is limited to avian HPAI, leaves a persisted evasion marker, and
  still respects treatment withdrawal.
- Control-zone and standstill gates are state-owned and persist across the window.
