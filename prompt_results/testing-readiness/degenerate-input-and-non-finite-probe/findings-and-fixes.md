# Findings and fixes

Ranked by severity. Counts: **Critical 0, High 0, Medium 0, Low 3.**

All findings are `source-verified`; no runtime probe was run. All three are
hardening issues - no non-finite value reaches state or a hash in any path
reviewed.

---

## LOW-1: Fractional physical quantities pass the generated schema and are rejected only afterwards by the invariant guard

- Severity: Low
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:1851-1869` (`NUMERIC_KEY_SUFFIX:1432-1433`, `NUMERIC_TOOL_ARGS:1527+`);
  `src/farmbench/tools/registry/markets.ts#sell_forage:693-720`;
  `src/farmbench/engine/markets.ts#assertSaleAmounts:1140-1159`;
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:885-926`;
  `src/farmbench/engine/state/invariants.ts:1453-1456`, `1530-1545`;
  `src/farmbench/runner/dispatcher.ts:1540-1556`
- Why: `quantityKg`/`quantity` resolve to `{ type: 'number' }`, so `1.5` passes Ajv. The handler accepts any finite positive value, and `assertSaleAmounts` deliberately permits fractional sale quantities for `kg`/`lb`/`L` units. `consumeInventoryQuantity` then produces a fractional lot quantity. The post-handler `assertStateInvariants` rejects it (`inventory.quantity` must be a safe integer) and the call returns `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'`, state unchanged. So the input fails closed, but not with a schema-level issue and not before the handler did the work.
- Exact fix: type physical-quantity keys as integers in their schema fragment (e.g. `quantityKg`, `quantity` where the consumer requires integers: `{ type: 'integer', minimum: 0 }`), or have `assertSaleAmounts`/`consumeInventoryQuantity` call `assertNonNegativeInteger` for lot-backed units. Keep `type: 'number'` only for genuinely continuous keys.
- Positive regression scenario: `sell_forage` with `quantityKg: 1.5` returns a schema `VALIDATION_ERROR` naming `/quantityKg`, and the session state is byte-identical.
- Negative regression scenario: integer `quantityKg` still sells and the lot quantity stays integral.

---

## LOW-2: Zero-acre harvest division has no explicit guard

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges:178-192` (division at 191)
- Why: `(recoveredStrawKg * 2.47105) / field.acres` has no zero check. Zero-acre fields are legal at the invariant level (`invariants.ts:1453-1456`, `1530-1545` allow finite non-negative acres), although a harvest order must have positive acres (`invariants.ts:852-853`) and equal the field's acres (`crop-completion-harvest.ts:370-376`). The expression is currently safe only because `recoveredStrawKg` is proportional to acres (`:1520-1531`) and is therefore 0 when acres is 0 - an invariant of a different function.
- Exact fix: `field.acres > 0 ? (recoveredStrawKg * 2.47105) / field.acres : 0`, matching the existing `recoveredStrawKg > 0` guard.
- Positive regression scenario: a synthetically zero-acre field with a zero-acre stand returns a finite residue and never `Infinity`.
- Negative regression scenario: a normal harvest keeps the same residue arithmetic.

---

## LOW-3: `removeHeadAndValue` computes the proportional value before the zero-head branch

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/livestock-value.ts#removeHeadAndValue:142-235` (head validation 147-152, early return 153-160, clamp 161, proportional 201-206)
- Why: `const proportional = Math.round((startingValue * headRemoved) / herd.head)` is evaluated even when `herd.head === 0`; with `requestedHead > 0` this is `0/0 = NaN`. The following `headRemoved >= herd.head ? startingValue : ...` branch happens to discard it (0 >= 0), but returns the herd's entire value with zero head removed. The `NaN` never enters state, yet the degenerate input silently destroys value instead of rejecting or returning zero.
- Exact fix: early-return `{ herd, headRemoved: 0, valueRemovedCents: 0, removedAnimalIds: [] }` when `herd.head === 0` (or compute `proportional` only inside the `headRemoved < herd.head` branch).
- Positive regression scenario: `removeHeadAndValue(zeroHeadHerdWithValue, 1)` removes no head and no value.
- Negative regression scenario: a normal partial sale keeps the exact same prorated value.

## Notes that are not findings

- `profitCents = terminal.total - opening.total` (`scoring.ts:1377`) is an unchecked safe-integer subtraction; `parsePersistedScore` would reject an unsafe result at persistence. Unreachable at realistic NAV magnitudes and fails closed.
- `numberArg` (`registry-types.ts:409-416`) substitutes a fallback for non-finite values instead of throwing; the schema boundary already rejects them, so this is a second line of defence, not a hole.
