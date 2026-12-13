# Stage 8 - Profit and repeatability

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Costs/revenue reconcile to cash and NAV | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/nav.ts#detailedNavSync` | One journal |
| Batch cost stack is visible | source-verified | `processValueAddedBatch` (labour + energy + packaging memo); `get_value_added_status` readout | Per-batch costs returned |
| Expiry does not mint value | source-verified | `advanceProcessingNight` (cash-neutral write-down) | Losses only
| Second batch/sale cycle | source-verified | batch capacity resets daily; disposal frees records | Repeatable
| Year boundary | source-visible | `assertValueAddedState` bounds; batches carry produced year/day | Durable
| Profitability | not established | - | Requires a fixed-seed dispatcher run

## Trace

- Public tool/action + schema: `get_value_added_status`, `get_nav_breakdown`, finance reports.
- Registration/availability: observe/finance reads.
- Handler: projections. Engine mutation: none on read.
- Scheduler/Night: full Night pass.
- Persisted state/invariants: lines, batches, ledger.
- Observation/alert: value-added alerts.
- Ledger/NAV: scored NAV and liquidation basis.
- Repeatability: second cycle.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes by design. Economical: **not verified**.

Stage verdict: technically supported; profitability not claimed. Line capital (1.2M-1.8M cents) plus labour/energy dominate, and prices are provisional `estimate`/`low`.
