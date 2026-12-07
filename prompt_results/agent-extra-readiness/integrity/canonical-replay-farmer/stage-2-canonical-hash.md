# Stage 2 - Canonical hash

Trace `canonicalHash` to confirm a single deterministic serialization feeds the state hash.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `core/canonical.ts#canonicalHash` |
| Reachable | Yes | source-verified | many callers incl. `facade.ts#stateHash` |
| Executed | Yes | source-verified | central helper |
| Effective | Yes | source-verified | versioned domain prefix + canonical JSON |
| Repeatable/economical | Yes | source-verified | insertion-order independent |

## Stage trace

- Tool/schema: internal primitive.
- Registration/availability: exported from `core/canonical.ts`.
- Handler: `canonicalHash(value)` = SHA-256 of `farmbench-canonical-json-v1\0` + `canonicalStringify(value)` (`canonical.ts:56-64`).
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: manifests use it (`run-manifest.ts:62,115`).
- Observation/alert: n/a.
- Source symbol: `src/farmbench/core/canonical.ts#canonicalHash`.
- Evidence class: source-verified.

## Assessment

Fully functional. One deterministic serializer with sorted keys (`compareCodeUnits`, `canonical.ts:180,213`), strict rejection of non-finite numbers, unsafe integers, cycles, accessors and symbol keys. The domain prefix prevents cross-format reuse.
