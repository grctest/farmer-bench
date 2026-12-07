# Stage 4 - Future-store probe

Open a store newer than `MIGRATIONS`' latest version; is it rejected rather than silently accepted?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | both open modes |
| Reachable | Yes | source-verified | `run-store.ts:305-311` |
| Executed | Yes | committed-artifact | `run-store.test.ts:282-290` |
| Effective | Yes | source-verified | `RangeError` |
| Observable/recoverable | Yes | source-verified | message names both versions |

## Stage trace

- Tool/schema: `openRunStore` (readonly or writable).
- Registration/availability: public.
- Handler: writable -> `migrate` rejects `version > latestVersion` (`run-store.ts:824-828`); readonly -> `assertCurrentSchema` rejects it (`862-866`).
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: version compared to `MIGRATIONS` last entry.
- Observation/alert: `run store schema N is newer than supported schema M`.
- Source symbol: `src/farmbench/persistence/run-store.ts#assertCurrentSchema`.
- Evidence class: source-verified + committed-artifact test.

## Assessment

Fully functional. A future schema is rejected on both paths; it is never silently accepted or downgraded.
