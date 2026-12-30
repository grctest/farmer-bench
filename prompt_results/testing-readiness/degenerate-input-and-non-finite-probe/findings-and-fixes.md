# Findings and fixes

Ranked by severity for `prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md`,
re-derived on 2026-12-29 from the current tree and fixed-seed (`seed: "1"`)
provider-free probes. Evidence classes: `source-verified` and `runtime-probed`.

## F-1 (High) — Non-finite tool arguments throw out of the dispatcher before schema validation

**Evidence:** `src/farmbench/runner/dispatcher.ts#invokeTool` (961) calls
`idempotencyKey` (967), which calls `canonicalHash` on raw args
(`dispatcher.ts#idempotencyKey` 939, hash at 945). `canonicalHash` correctly
refuses `NaN`/`Infinity` (`src/farmbench/core/canonical.ts#encode` 139-146), so a
`NaN` or `Infinity` argument raises an uncaught `TypeError` before
`validateToolArgs` (`src/farmbench/runner/tool-validation.ts:252`) can return
`VALIDATION_ERROR`.

**Observed:** 15 of 20 boundary probes threw `TypeError` out of `invokeTool`.
Direct `validateToolArgs` returns `false` with `must be number` for the same
arguments, so the schema contract is sound but the guard order breaks it.

**Fix:** sanitize args only for identity hashing so malformed inputs still reach
validation with a stable cache key:

- Add a private helper in `src/farmbench/runner/dispatcher.ts` (used by
  `idempotencyKey` and the `failureKey` hash in `invokeToolCore` at 1185) that
  recursively maps non-finite numbers and out-of-safe-range integers to tagged
  strings before calling `canonicalHash`, e.g.
  `safeHashArgs(value): unknown` returning a JSON-safe projection. Keep the
  original `args` for `validateToolArgs` and handler invocation.
- Alternatively wrap the `idempotencyKey(...)` call in `invokeTool` and the
  `failureKey` hash in `invokeToolCore` in a try/catch that returns
  `rejectedToolEnvelope(session, 'VALIDATION_ERROR', { issues: [...] })`. The
  sanitizer is preferred because it preserves the existing idempotency-key shape.

**Regression test:** call `invokeTool(session, 'buy_livestock', { species:
'layer', head: NaN })` and assert `code === 'VALIDATION_ERROR'`, `status ===
'rejected'`, and `stateHashBefore === stateHash`.

## F-2 (High) — Out-of-safe-range integers pass Ajv and throw in the failure-key hash

**Evidence:** Ajv `{ type: 'integer' }` accepts `9007199254740992`
(`validateToolArgs` returns ok for `buy_livestock head`, `file_acreage_report
acres`, `sell_product quantityKg`, `apply_manure manure_kg`). The dispatcher then
hashes the parsed args in `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1185`),
which throws `TypeError: Canonical JSON integer values must be safe integers`.

**Observed:** all four out-of-safe-range probes threw in both `invokeTool` and
`invokeToolCore`; no state change occurred.

**Fix:** in `src/farmbench/runner/tool-validation.ts#validateToolArgs`, after the
Ajv check passes, recursively reject any number where
`Number.isInteger(value) && !Number.isSafeInteger(value)` with an issue path and
message `must be a safe integer` (keeping fractional non-integer floats valid
where a schema allows them). This gives every schema the safe-integer contract
without hand-editing every generated fragment.

**Regression test:** `validateToolArgs(findTool('buy_livestock')!,
{ species: 'layer', head: 9007199254740992 })` must return `ok: false` with a
`/head` safe-integer issue, and dispatch must return `VALIDATION_ERROR`.

## F-3 (Medium) — Fractional kilograms are accepted at the schema boundary and mutate state

**Evidence:** `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
(2034-2042) maps `quantityKg`, `manure_kg` and other numeric keys through
`NUMERIC_TOOL_ARGS` (1710) to `{ type: 'number' }` with no integer or precision
constraint. `src/farmbench/tools/registry/manure.ts` (241-245) only checks
`Number.isFinite(manureKg)` and `manureKg > 0`.

**Observed:**

- `apply_manure { manure_kg: 0.5 }` with `herd.manureKg = 1000` returned `OK`,
  changed state, and passed `assertStateInvariants`.
- `sell_product { quantityKg: 1.5 }` passed schema and reached the handler
  (`INVALID_SALE` only because stock was zero).
- `file_acreage_report { acres: 1.5 }` returned `OK` and changed state.

**Fix:** add explicit integer/precision constraints for mass-quantity arguments
in `src/farmbench/tools/input-schema-fallbacks.ts#TYPED_TOOL_ARGS` (for example
`quantityKg: { type: 'number', minimum: 0, multipleOf: 0.001 }` if milligram
precision is intended, or `type: 'integer', minimum: 0` if kilogram quantities
must be integral) and mirror the same rule for `manure_kg`, `weightKg`,
`quantity`, and `acres` in `file_acreage_report` (validate `Number.isInteger`
in `src/farmbench/tools/registry/finance.ts` around 2049-2055). Apply the chosen
precision consistently to the handler guards.

**Regression test:** `apply_manure` with `manure_kg: 0.5` must return
`VALIDATION_ERROR` and leave the state hash unchanged.

## F-4 (Medium) — Direct harvest completion accepts zero acreage and mints a zero lot

**Evidence:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
(666) only checks `order.acres !== field.acres` (676-683) and `field.acres <= 0`
is not rejected; `harvestedYieldPerAcre * field.acres` then produces a
zero-quantity lot `L-WO-ZERO-1` with `valueCents: 0`. The zero-acre work order
and harvest summary are rejected later by
`src/farmbench/engine/state/invariants.ts:1034-1035` and
`src/farmbench/engine/harvest-summary.ts:180`.

**Observed:** direct `applyHarvestCompletion` completed with finite values and no
`NaN`; the post-harvest invariant rejected the result with `harvest summary
F-001:winter_wheat:0 has invalid acres`. The agent tool path already rejects
zero acres (`registry-work-order-harvest.ts:299-305`, `VALIDATION_ERROR`).

**Fix:** fail closed at the top of `applyHarvestCompletion`:

```ts
if (!Number.isFinite(field.acres) || field.acres <= 0) {
  throw new TypeError(
    `harvest work order ${order.id} requires a positive field area`,
  );
}
```

Also guard the residue divisor at `crop-completion-harvest.ts:498` so
`recoveredStrawKg > 0` with zero acres cannot emit `Infinity`.

**Regression test:** build the mature zero-acre state from
`probes/probe-zero-acre-harvest.seed1.ts` and assert
`applyHarvestCompletion` throws `TypeError` and no lot is appended.

## F-5 (Low–Medium) — `removeHeadAndValue` drains book value from an empty herd with zero head removed

**Evidence:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (140)
computes `proportional = Math.round((startingValue * headRemoved) / herd.head)` at
line 204. With `herd.head = 0`, the division yields `NaN`; the
`headRemoved >= herd.head` branch then sets `valueRemovedCents = startingValue`
even though `headRemoved = min(requestedHead, 0) = 0`.

**Observed:** `removeHeadAndValue(emptyHerdWithValue48000, 1)` returned
`headRemoved: 0`, `valueRemovedCents: 48000`. A zero-head herd with no claimed
value returns `0`; the ambiguity only affects a degenerate state that still
carries book value.

**Fix:** in `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, reject
a positive-head request against an empty herd with
`throw new RangeError('cannot remove head from an empty herd')`, or special-case
`herd.head === 0` before line 204 so no division happens and the result is
explicit. Pair this with a livestock invariant (in
`src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`) that a
`head === 0` herd must carry `valueCents === 0`, so the degenerate state cannot
be persisted.

**Regression test:** `removeHeadAndValue({ ...herd, head: 0, valueCents: 48000
}, 1)` must throw `RangeError`; a persisted empty herd with positive value must
fail `assertStateInvariants`.

## No findings

- `canonicalHash` refuses `NaN`, `Infinity`, `-Infinity`, unsafe integers,
  nested non-finite values, `undefined`, `bigint` and functions, and normalises
  `-0` to `0` (see [04-hash-integrity.md](04-hash-integrity.md)).
- Money and numeric guards reject zero denominators, overflow, NaN weights and
  unsafe integers with `RangeError`.
- NAV and terminal outcomes stay finite and reconcile after every rejected
  probe; no non-finite value reached state or score.
- Agent-facing zero-acre harvest and work-order paths reject with
  `VALIDATION_ERROR` / invariant `TypeError`.
