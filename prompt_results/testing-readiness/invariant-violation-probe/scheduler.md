# Scheduler (coverage, work orders, RLE fallback)

**Verdict: PARTIAL.** `assertCoverageInvariants` is a correct local guard but is not part of the hub; the RLE cap fallback is correct math but its "logged" notice has no production sink.

## Intent

`lat.md/scheduler.md#Coverage and zones` and `#Coverage encoding and zone commits` say coverage masks are bounded by `WORK_ORDER_MASK_CELL_CAP`/`WORK_ORDER_MASK_RUN_CAP`, that `assertCoverageInvariants` checks runs are sorted and non-overlapping, and that beyond the run cap legacy permille bands are used "with a logged fallback". `lat.md/scheduler.md#Work orders` lists the supported operations. `lat.md/error-model.md#Fallback warnings` says recoverable degradations must be recorded as warnings rather than swallowed.

## Reality

- `src/farmbench/engine/scheduler/work-orders.ts:596-603` defines the caps (`100_000` cells, `512` runs) and the fallback note string.
- `:610-616` `noteMaskFallback` emits only through an optional `onNote` callback; it does **not** call `recordFallbackWarning` from `src/farmbench/core/fallback-warnings.ts:24`.
- `:767-771` `advanceWorkOrder(..., onNote?)`; the fallback branches at `:853-868`.
- Production callers pass no sink: `scheduler/index.ts:387` and `tools/registry/scheduler.ts:553-560`. Therefore no note is logged and no `FallbackWarning` reaches the attempt manifest, despite the docs.
- `:971-1019` `assertCoverageInvariants` rejects non-finite/negative `doneAcres`, `progressPct` mismatch, malformed rectangles, unsorted runs, and same-row overlap with `RangeError`. It is called only at `:800` and `:884` inside `advanceWorkOrder` — not by the hub (`invariants.ts:88-146`, `:438-537`), so injected invalid runs survive a full `assertStateInvariants`.
- `WORK_ORDER_OPERATIONS` (`:15-38`) is a closed type-level list; no runtime membership check exists in the engine hub.

## Probe evidence

`probe-scheduler.ts`, seed 1, engine-level:

```
sorted, non-overlapping runs: NO GUARD FIRED
unsorted runs: FIRED [RangeError] coverage runs must be sorted and non-overlapping
overlapping same-row runs: FIRED [RangeError] coverage runs must be sorted and non-overlapping
doneAcres > order acres: FIRED [RangeError] coverage doneAcres must be within [0, orderAcres]
progressPct != doneAcres/acres: FIRED [RangeError] progressPct must equal doneAcres/orderAcres*100
caps: CELL_CAP=100000 RUN_CAP=512
RLE cell-cap fallback: notes=1 :: ["[work-orders] mask cap exceeded; falling back to permille bands: WO-BIG (404686 cells over cap)"]
RLE fallback result: progressPct=100.00 doneAcres=100.00 runCount=1 firstRun={"r0":0,"r1":1,"c0":0,"c1":100}
production call (no onNote sink) throws? no; progressPct=100.00 — no warning recorded anywhere in state
```

Combined with `probe-hub.ts`: `unsorted + overlapping coverage runs: NO GUARD FIRED (state survives invalid)` and `unknown work-order operation: NO GUARD FIRED (state survives invalid)`.

The fallback math is sound: progress stays acres-exact and the permille band (`c1=100`) is invariant-valid. The defect is exclusively observability (and the hub coverage gap).

Cross-relevance: no v2 scenario specifically records the silent RLE fallback; `agent-readiness/v2/crops-only-farmer/findings-and-fixes.md#N-03` records a different scheduler gap (`autoResumeDecision`/`autoResumePlan` have no caller), which this audit did not re-probe and treats as out of the named families. `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md#CF-1` confirms work-order binding/capacity, which is orthogonal.

## Classification

| Probe | Class |
|---|---|
| malformed/unsorted/overlapping runs via `assertCoverageInvariants` | guarded (`RangeError`) |
| RLE cell-cap fallback math | guarded (acres-exact, permille band) |
| RLE fallback notice | partial → effectively unguarded in production (no `onNote` caller, no fallback warning) |
| coverage runs and unknown operation at hub | unguarded |
