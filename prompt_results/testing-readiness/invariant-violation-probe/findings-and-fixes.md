# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 2, Low 3.

## INV-01 (Medium) Coverage overlap check only compares adjacent runs

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (lines 1396-1427).
- Why: runs are assumed sorted by `(r0,c0)` and each run is compared only with the immediately previous run. A narrow run contained inside a wide earlier run becomes the new previous, so a later run that overlaps the wide run is never compared with it. Example accepted today: A `(0,0,5,10)`, B `(1,15,2,16)`, C `(2,5,3,6)`; C overlaps A.
- Exact fix: track all prior runs for the rows they cover, e.g. a per-row interval list or a sweep line keyed by `r0`, and reject when any `[c0,c1)` of a run intersects a previous run whose row range contains `r0`. The run cap (512) bounds an O(n²) check, so a simple nested loop over prior runs is acceptable.
- Regression: positive - the three-run example above must throw `RangeError`; negative - a sorted, disjoint set such as `(0,0,1,10),(1,0,2,10),(2,0,3,10)` must pass.

## INV-02 (Medium) Coverage cell cap is not enforced on run area or rows

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (lines 1400-1413), cap at line 875.
- Why: only `c1` is compared with `WORK_ORDER_MASK_CELL_CAP`; `r1` is unbounded and `(r1-r0)*(c1-c0)` is never checked, so `(0,1000,0,999)` (~1e6 cells) passes. The comment at lines 880-881 claims run validation applies the cell cap directly, which is false.
- Exact fix: for each run require `r1 <= cap` and `(r1-r0)*(c1-c0) <= cap`; accumulate total cells across runs and reject above `WORK_ORDER_MASK_CELL_CAP`.
- Regression: positive - a run with area above the cap throws `RangeError`; negative - a run exactly at the cap and a multi-run set summing at the cap pass.

## INV-03 (Low) Domain capability failure throws an untyped Error

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (lines 110-117); classifier `src/farmbench/tools/tool-codes.ts#classifyToolError` (942-955).
- Why: `throw new Error(...)` is classified as `HARNESS_ERROR` with `harness: true`, attributing a state/domain misconfiguration to the harness. `lat.md/error-model.md:15` defines the throw-kind taxonomy.
- Exact fix: throw `TypeError` (shape) or a `FarmBenchError` with a stable code such as `DOMAIN_NOT_CONFIGURED` registered in `ERROR_CODES`; alternatively fold the check into `assertStateInvariants` so it shares the hub attribution.
- Regression: positive - an enabled domain with absent state yields a non-harness typed rejection; negative - a consistently configured state passes.

## INV-04 (Low) `assertLedgerBalanced` is weaker than the ledger writer

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (377-407) vs `#validateEntries` (552-571).
- Why: the invariant checks only sums. A corrupted persisted posting with negative or zero amounts, duplicate accounts, or unknown accounts that still sums to zero passes, although `postLedgerEntry` would reject it.
- Exact fix: run the same per-posting validation as `validateEntries` inside `assertLedgerBalanced` (extract it to a shared exported function), and assert entry amounts are positive safe integers with known, unique accounts.
- Regression: positive - a balanced posting with a negative entry throws; negative - a normal balanced posting passes.

## INV-05 (Low) Handler invariant violation attributed to agent validation

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts` (1519-1534).
- Why: a handler producing invalid state is a programming fault, but the envelope is `VALIDATION_ERROR` with `harness: false`, which the error model reserves for agent mistakes (`lat.md/error-model.md:15`; `tool-codes.ts:938-955`).
- Exact fix: return `HARNESS_ERROR` with `harness: true` for post-handler invariant violations (still a recoverable envelope so the session stays usable), or split the check into agent-argument validation versus post-handler state validation.
- Regression: positive - a handler returning corrupt state yields a harness-flagged code; negative - a malformed argument still yields `VALIDATION_ERROR`.
