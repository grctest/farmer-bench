# Findings and fixes - invariant-violation probe

## 1. MEDIUM - Batch-level atomicity is not an invariant boundary

- Evidence: `src/farmbench/runner/dispatcher.ts#invokeBatch` (1766-1858) applies calls independently; each call is invariant-checked, but a later rejection does not restore earlier committed calls. `lat.md/tools.md:21` still promises transactional rollback.
- Impact: "no half-applied mutation survives" holds per call, not per batch. An agent's failed batch can leave a partially applied plan.
- Fix: align docs with behavior, or make the batch atomic (restore the snapshot on first failure) if that is the intended contract. Add a regression test with one OK and one failing call asserting the documented outcome.

## 2. LOW - `assertDomainCapabilities` throws a plain `Error`

- Evidence: `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (155-163) throws `new Error(...)`, unlike the `TypeError`/`RangeError`/`FarmBenchError` convention in `lat.md/error-model.md#Error taxonomy`.
- Impact: the dispatcher's invariant catch still maps it to `VALIDATION_ERROR`, but other callers (facade) see an untyped error that `classifyToolError` would call a harness fault if it ever escaped a handler path.
- Fix: throw `TypeError` (shape/consistency violation) or a `FarmBenchError` with a registered code.

## 3. INFO - Coverage caps intentionally switch representation

- Evidence: `src/farmbench/engine/scheduler/work-orders.ts` caps at 100,000 cells and 512 runs; above them the permille path is used with a stable fallback note (`lat.md/scheduler.md#Coverage encoding and zone commits`).
- Impact: none; `assertCoverageInvariants` accepts both forms and progress stays acres-exact. Recorded so a reviewer does not read the fallback as silent corruption.

## 4. INFO - Fallback warnings are dropped outside a scoped sink

- Evidence: `src/farmbench/core/fallback-warnings.ts#recordFallbackWarning` is a no-op outside `withFallbackWarnings`.
- Impact: a degraded path invoked from an unscoped unit or script leaves no evidence. Documented trade-off; keep the scope in any new entry point.

## Checks that held

- One hub runs on every validated tick, after every dispatched mutation, and on snapshot reads; it never repairs state.
- Org hierarchy rejects cycles, self-management, unknown managers, non-foreman supervisors and over-span reports (owner 10, foreman 5).
- Coverage invariants reject unsorted/overlapping runs; RLE caps fall back explicitly.
- Ledger postings must balance; accounts and journal reconcile; once keys are unique.
- Livestock, apiary, manure, waste and sprayer seams are bounded and cross-checked.
- Domain capabilities fail when enabled without state, at create/restore/endPhase/snapshot.
- A single rejected call leaves the session state unchanged and names the failing tool; the session remains usable.
- Money and unit helpers reject overflow, non-finite and negative physical quantities.
