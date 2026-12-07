# Stage: hash integrity

## Claim under test

"`canonicalHash` refuses or neutralises non-finite values rather than producing a stable
poisoned hash."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `canonicalStringify`, `canonicalHash` (`src/farmbench/core/canonical.ts:11-13`, `56-64`). |
| Registration/availability | Exported core primitive used by snapshots, bundles, scoring. |
| Handler | `encode` number branch (`canonical.ts:98-108`). |
| Engine mutation | N/A (pure). |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | State hash computed via `stateHash` → `canonicalHashCached`. |
| Observation/alert | Throws `TypeError('Canonical JSON does not allow non-finite numbers')` and `TypeError('Canonical JSON integer values must be safe integers')`. |
| Ledger/NAV | Any poisoned value aborts hashing rather than being silently serialized. |
| Source symbol | `src/farmbench/core/canonical.ts#encode`; `#canonicalHash`. |
| Evidence class | source-verified |

## Trace

```ts
if (!Number.isFinite(value)) {
  throw new TypeError('Canonical JSON does not allow non-finite numbers');
}
if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
  throw new TypeError('Canonical JSON integer values must be safe integers');
}
return Object.is(value, -0) ? '0' : JSON.stringify(value);
```

`-0` is normalised to `0`; non-finite and unsafe integers throw. Expressions such as
`1/0` are refused. A stable poisoned hash is impossible.

## Verdict

Fully functional.
