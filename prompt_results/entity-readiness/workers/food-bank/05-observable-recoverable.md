# Gate 5 — Observable and recoverable

**Verdict: Partial** (source-verified).

- `get_community` returns neighbours, bands, standing, `donatedPoints`,
  `pricedStanding`, donation rules, intake remaining and the receipt list;
  `get_reputation` resolves the `neighbour:` key; `buildObservation` publishes
  donation count/history and standing ledger.
- Refusals carry specific codes and `enablingTool` hints, and return unchanged
  state.
- Gaps: FB-H1 misclassifies a hold refusal as `HARNESS_ERROR`; no alert or
  opportunity names `donate` (FB-L4); `pricedStanding` readout can disagree with
  scoring below 50 (FB-L6); the phase lock reuses the capacity code (FB-L1).

See [08-performance-and-autonomy.md](08-performance-and-autonomy.md) and
[07-safety-and-traceability.md](07-safety-and-traceability.md).
