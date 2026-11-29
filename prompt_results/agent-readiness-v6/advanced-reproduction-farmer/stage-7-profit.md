# Stage 7 — Profit (advanced-reproduction farmer)

**Stage verdict: Not verifiable.** Source shows fees, conception and births settle, but no assisted-vs-omitted counterfactual exists and no probe was run.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Protocol/transfer fees balanced; productive head & NAV included | `postLedgerEntry` `engine/ledger.ts:141`; `scoreFarmRun:968` | source-verified | pass (mechanics) |
| No assisted-reproduction lens in committed counterfactual set | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (120 lenses; names checked) | committed-artifact | AR-04 (Low) |

## Complete trace

- **Public tools:** booking/transfer/status tools above.
- **Registration / availability:** n/a for accounting.
- **Handler → engine → settlement:** `postLedgerEntry:141`, `scoreFarmRun:968`.
- **Scheduler / Night caller:** Night resolution/gestation.
- **Persisted state / invariants:** bounded records, unique ids, `assertStateInvariants:115`.
- **Observation / alert:** status readouts.
- **Ledger / NAV:** fees post once; NAV counts productive head.
- **Repeatability:** not runtime-probed.

**AR-04 (Low):** publish a fixed-seed assisted-reproduction lens with a reviewed floor. Positive: a working protocol shows a positive productive-head/NAV delta. Negative: a failed protocol shows fee loss without production gain. Economic viability remains **Not verifiable**.
