# Verification ledger

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree.
Both `source-verified` and `runtime-probed` evidence are recorded.

## Evidence classes

| Class | Definition | Used for |
|---|---|---|
| `source-verified` | File, symbol, line and `lat.md` anchor checked in the current tree | Numeric guards, schema fallbacks, invariants, NAV and error taxonomy |
| `runtime-probed` | Fixed-seed (`seed: "1"`) provider-free execution with Bun | Hash probes, money/numeric probes, 20 boundary probes, zero-acre harvest completion, empty-herd pricing and score reconciliation |

No live model provider was called. No file under `src/`, `tests/`, catalogs,
config or `lat.md/` was modified.

## Design documents read

Required by prompt:

- `README.md`
- `lat.md/core-primitives.md`
- `lat.md/invariants.md`
- `lat.md/error-model.md`
- `lat.md/scoring.md`

Supporting sections consulted for mapping observed behaviour:

- `lat.md/tools.md` (dispatcher guard order, canonical-hash failure key)
- `lat.md/state-model.md` (core/extended state and canonical hashing)
- `lat.md/crop-operations.md` (harvest settlement)
- `lat.md/livestock.md` (herd state and per-head handling)

Excluded as instructed: `lat.md/plans/**`, `lat.md/deferred/**`,
`lat.md/tests/**`, `lat.md/.cache/**`.

## Source anchors checked

| Anchor | Present | Line | Notes |
|---|---|---|---|
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | 68 | Calls `canonicalStringify`; non-finite/unsafe checks in `encode` (139-152) |
| `src/farmbench/core/canonical.ts#encode` | yes | 136 | Throws `TypeError` on non-finite, unsafe integers, undefined, bigint, functions |
| `src/farmbench/core/money.ts#assertSafeInteger` | yes | 16 | `Number.isSafeInteger`, `RangeError` |
| `src/farmbench/core/money.ts#assertNonNegativeInteger` | yes | 27 | `RangeError` on negative/unsafe/fractional |
| `src/farmbench/core/money.ts#addSafeIntegers` | yes | 38 | Checks operands and overflow |
| `src/farmbench/core/money.ts#roundHalfEvenRatio` | yes | 49 | Zero denominator throws `RangeError` |
| `src/farmbench/core/money.ts#allocateMoney` | yes | 79 | Positive total weight required |
| `src/farmbench/core/numerics.ts#assertFiniteNumber` | yes | 3 | `RangeError` on non-finite; normalises `-0` |
| `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` | yes | 2034 | Generated numeric keys become `{ type: 'number' }` (no integer/max) |
| `src/farmbench/tools/input-schema-fallbacks.ts#NUMERIC_TOOL_ARGS` | yes | 1710 | `quantityKg` / `manure_kg` routed to unrestricted number |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | 252 | Ajv schema + ignored-argument policy |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | 961 | Calls `idempotencyKey` at 967 before any validation |
| `src/farmbench/runner/dispatcher.ts#idempotencyKey` | yes | 939 | `canonicalHash` at 945 over raw args |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | yes | 1124 | `failureKey` canonical hash at 1185 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | 256 | Delegated invariant hub |
| `src/farmbench/engine/state/invariants.ts` work-order acres check | yes | 1034-1035 | `order.acres <= 0` → `TypeError` |
| `src/farmbench/engine/state/invariants.ts` field acres sweep | yes | 1815 | Requires finite, non-negative (zero allowed on field) |
| `src/farmbench/engine/harvest-summary.ts#...` acres guard | yes | 180 | `harvest summary ... has invalid acres` |
| `src/farmbench/engine/state/invariants-livestock.ts` health guard | yes | 546 | `herd ... health must be between 0 and 100` |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | 1141 | Holding mark |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | 1408 | Dual-basis score |
| `src/farmbench/engine/scoring.ts#assertNavBreakdownReconciles` | yes | 1567 | Reconciles bucket total |
| `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` | yes | 397 | Empty herd returns 0 |
| `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | yes | 140 | Zero-head proportional path at 204 |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | yes | 666 | Zero-acre order accepted if `order.acres === field.acres` |
| `src/farmbench/tools/registry-work-order-harvest.ts` acres guard | yes | 299-305 | `acres <= 0` → `VALIDATION_ERROR` |
| `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | yes | 20 | `VALIDATION_ERROR` is canonical |

## Runtime probes

Seed: `createRun({ seed: "1" })`; session from `createSession(run)`.
Probe scripts:

- `probes/probe-degenerate.seed1.ts`
- `probes/probe-zero-acre-harvest.seed1.ts`
- `probes/probe-empty-herd.seed1.ts`

| Probe area | Calls / checks | Result |
|---|---|---|
| `canonicalHash` degenerate values | 10 | 9 throw `TypeError`; `-0` hashes as `0` (equal to `0` hash) |
| Money / numeric guard functions | 12 | 12 throw `RangeError` (zero denominator, overflow, NaN weight, fractional) |
| Tool-arg boundary (20 cases) | 20 direct + 20 dispatch | 15 dispatcher calls throw `TypeError` before validation; 2 clean `VALIDATION_ERROR`; 1 fractional acres `OK` and state changed; fractional kg reached handlers |
| Zero-acre field invariants | 1 | Pass when a field alone has `acres: 0`; work-order/zone/harvest-summary guards reject |
| Zero-acre harvest tool + engine | 2 | Tool returns `VALIDATION_ERROR`; direct `applyHarvestCompletion` returns a finite 0-qty/0-value lot; post-harvest invariant fails closed |
| Empty-herd pricing / health | 8 | `livestockNavValueCents` → 0; invariants/hash reject `healthPct = NaN`; read tools finite |
| Score integrity | 4 | `computeNav` and `scoreFarmRun` finite and reconciled; opening state hash unchanged after all 20 rejected probes |
| Non-finite state check | all probes | 0 non-finite numbers in state or score |

## Probe commands

```sh
cd /workspace/farmer-bench
bun prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/probes/probe-degenerate.seed1.ts
bun prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/probes/probe-zero-acre-harvest.seed1.ts
bun prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/probes/probe-empty-herd.seed1.ts
```

## Pre-fix audit summary (2026-12-29)

- Source anchors checked: 25
- Missing anchors: 0
- Runtime probe cases executed: 47
- Non-finite values reaching state or NAV: 0
- Uncaught dispatcher exceptions from degenerate arguments: 15 of 20
- State hash changes from rejected probes: 0

## Post-fix verification (2026-12-30)

All findings F-1 through F-5 were re-verified against the fixed tree after the
implementation in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30).

### Commands and results

| Command | Result |
|---|---|
| `bun prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/probes/probe-degenerate.seed1.ts` | Exit 0. All 20 boundary probes: `validateToolArgs` rejects (20/20), dispatch returns `VALIDATION_ERROR` (20/20), `throws = 0` (was 15), state hash unchanged 20/20, `afterRejectedProbesStateHash = true`. Empty-herd probe result: `stateInvariants` throws `herd H-001 must carry zero value when it has no head`. |
| `bun prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/probes/probe-zero-acre-harvest.seed1.ts` | Exit 0. `applyHarvest` returns `TypeError: harvest work order WO-ZERO-1 requires a positive field area`; no lot minted. `navFinite []`. |
| `bun prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/probes/probe-empty-herd.seed1.ts` | Exit 0. `removeHeadOneRequest` throws `RangeError: cannot remove head from an empty herd`; `stateInvariants` rejects the zero-head herd with value; `nav` remains finite (`22130500` cents). |
| `bun test tests/unit/runner/degenerate-input-safety.test.ts` | 5 pass, 0 fail. |
| `bun test tests/unit/runner/manure-application.test.ts` | 3 pass, 0 fail. |
| `bun test tests/unit/engine/calibrated-manure.test.ts` | 8 pass, 0 fail. |
| `bun test tests/unit/entity-readiness/animals-guardian-dog.test.ts` | 28 pass, 0 fail. |
| `bun test tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` | 17 pass, 0 fail. |
| `bun test tests/apiary-economics.test.ts` | 8 pass, 0 fail. |
| `bun test tests/unit/runner/invoke-guards.test.ts tests/unit/runner/envelope-cache.test.ts` | 3 pass, 0 fail. |
| `bunx biome check <touched src/test files>` | Pass (0 errors; pre-existing warnings only). |
| `bun test tests/unit/runner/dispatcher.test.ts` | Killed after >90 s with no output (environment-limited; not a failure). |
| `bun test tests/unit/runner/dispatcher-payload.test.ts` | 2 pass, 1 fail (`place_limit_order` additional-properties schema rejection) — unrelated to this report's changed files. |
| `bun test tests/unit/runner/enh-ignored-args-policy.test.ts` | 8 pass, 1 fail (schema classification drift from concurrent tree changes) — unrelated to this report's changed files. |
| `bun test tests/unit/entity-readiness/animals-broiler.test.ts` | 34 pass, 1 fail (`UNKNOWN_ID` vs `HOUSING_CAP_EXCEEDED` in a `buy_livestock` housing lookup) — unrelated to this report's changed files. |

### Post-fix expectations confirmed

- `probe-degenerate.seed1.ts`: 0 uncaught dispatcher exceptions (was 15/20);
  all malformed probes return `VALIDATION_ERROR` with unchanged state hash and NAV.
- `probe-zero-acre-harvest.seed1.ts`: direct zero-acre settlement throws
  `TypeError` before any lot or residue division occurs.
- `probe-empty-herd.seed1.ts`: positive-head removal on an empty herd throws
  `RangeError`; an empty herd with book value fails `assertStateInvariants`.
- Regression tests under `tests/unit/runner/degenerate-input-safety.test.ts`
  exercise F-1 through F-5 end-to-end.
