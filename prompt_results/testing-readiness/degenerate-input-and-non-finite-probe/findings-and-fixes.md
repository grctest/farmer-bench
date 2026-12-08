# Findings and fixes

Ranked by severity.

**Finding counts: Critical 0, High 0, Medium 1, Low 1.**

---

## MED-1: Generated numeric argument schemas do not constrain integrality or safe range

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:1413-1431`
  (numeric suffix at `:994-995`, `:1426`; `NUMERIC_TOOL_ARGS` at `:1089-1180`).
- Why: numeric keys resolve to `{ type: 'number' }`. Ajv's strict number mode rejects
  `NaN`/`Infinity`, but `1.5` for `quantityKg` and `2**53 + 1` for `acres` validate. The
  probe explicitly expects fractional kilograms and out-of-safe-range integers to be
  rejected at the schema boundary; instead they reach the handler, where only some
  handlers assert. This makes rejection tool-dependent rather than uniform.
- Exact fix: emit bounded fragments, e.g. for quantities
  `{ type: 'number', minimum: 0, maximum: Number.MAX_SAFE_INTEGER }` plus
  `multipleOf: <unit resolution>` (or `type: 'integer'` where the handler requires whole
  units), and for cents `{ type: 'integer', minimum: -Number.MAX_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER }`.
  A shared `finiteSafeNumber` fragment plus per-key overrides in `TYPED_TOOL_ARGS` keeps it
  in one place.
- Re-verified: `toolArgSchema` at `src/farmbench/tools/input-schema-fallbacks.ts:1413-1431`
  (numeric suffix `:994-995`, `NUMERIC_TOOL_ARGS` branch `:1421`, suffix branch `:1426`);
  `sharedAjv` is `new Ajv({ allErrors: true, strict: true })` at
  `src/farmbench/catalog/validate.ts:18` (source-verified).
- Improved fix: the shared fragment is the right shape, but extend `TYPED_TOOL_ARGS` to the
  integer-semantic suffix keys (`year`, `day`, `count`) and to `maxPairs`, which is the same
  schema owner as `NEW-01` in
  `prompt_results/agent-readiness-v6/breeding-genetics-farmer/findings-and-fixes.md`. Add a
  schema-parity test asserting that every numeric handler read is either bounded or
  explicitly listed as permissive. Coordinate with the central `ignoredArgs` policy proposed
  in `prompt_results/_synthesis/02-cross-report-conflicts.md` §3 so the boundary does not
  grow a second, competing rejection policy.
- Positive regression scenario: `quantityKg: 1.5` and `acres: 2**53+1` are rejected with
  `VALIDATION_ERROR` and structured `instancePath` issues before the handler.
- Negative regression scenario: `quantityKg: 12` and `acres: 40` still validate; a `NaN`
  or `Infinity` argument still rejects (strict number mode preserved).

---

## LOW-1: `assembleNav` has no terminal finite / safe-integer assertion

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scoring.ts#assembleNav:674-760`.
- Why: each bucket is `Math.round(sum * haircut)`, but `total` is summed without a final
  `Number.isSafeInteger` check. If any upstream sum were non-finite, NAV would carry it and
  only fail later at result persistence. The function relies on state invariants for its
  inputs, so this is hardening rather than an observed defect.
- Exact fix: before returning, assert
  `if (!Number.isSafeInteger(total)) throw new RangeError('NAV total must be a safe integer');`
  and apply the same to each bucket in development builds.
- Re-verified: `assembleNav` at `src/farmbench/engine/scoring.ts:674-760`; `total` is summed
  at `:700-722` and returned in the breakdown at `:753` with no finite or safe-integer
  assertion (source-verified). `computeNav` (`:777-783`) is unchanged.
- Positive regression scenario: injecting a non-finite raw sum causes a typed throw instead
  of a `NaN` NAV.
- Negative regression scenario: a normal run's NAV is unchanged and still reconciles with
  the persisted score.

---

## New findings (enhancement pass)

None. The numeric-safety surface around the cited symbols was re-read; the two existing
findings still own the observed gaps (integer-semantic schema keys such as `year`/`day`/`count`
are the same root cause as MED-1, not a separate defect).

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| MED-1 | Confirmed | `input-schema-fallbacks.ts:1413-1431`; `catalog/validate.ts:18` |
| LOW-1 | Confirmed | `engine/scoring.ts:674-760` |
| New findings | 0 | - |

Counts: confirmed 2, corrected 0, invalidated 0, new 0. Evidence class: source-verified only;
no runtime probe was performed.
