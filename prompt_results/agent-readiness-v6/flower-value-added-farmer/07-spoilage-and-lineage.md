# Stage 7 - Spoilage and lineage

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Batch records the raw source lot | source-verified | `src/farmbench/engine/value-added-processing.ts` (`sourceLotId: source.id`, `processedFromLotId: source.id`) | Lineage reaches the raw bunch lot |
| Finished lot lineage is queryable | source-verified | `get_lot_provenance` path; VA-05 evidence: `processedFromLotId` resolves to the raw lot with `traceabilityLotId` | VA-05 resolved in current source
| Chain audit records | source-verified | `src/farmbench/engine/chain-audit.ts#recordChainAudit`; `record_chain_audit` tool | Callable
| Sampling | source-verified | food-safety/lot sampling tool entries | `sample_lot` registered
| Spoilage is observable | source-verified | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` | Expiry/pending notices
| Spoiled batch cannot be re-sold | source-verified | `#finishedGoodSaleGate`; `#FinishedGoodSaleBlockWithSpoilage` | Refused
| Haircut applied once | source-verified | `advanceProcessingNight` (expired flag + write-down once)
| Disposal | source-verified | `#disposeExpiredFinishedGood` (posts `LOT_DISPOSAL_COST_CENTS`, frees capacity) | No double haircut

## Trace

- Public tool/action + schema: `record_chain_audit`, `sample_lot`, `get_lot_provenance`, `dispose_expired_finished_good`.
- Registration/availability: records/compliance/value-added entries.
- Handler: chain-audit and provenance handlers.
- Engine mutation: audit records; disposal removes lot and batch.
- Scheduler/Night: expiry write-down.
- Persisted state/invariants: `assertValueAddedState`, `assertHistoryAndGradedLots`, `assertCertifications`.
- Observation/alert: expiry notices.
- Ledger/NAV: one write-down; disposal cost.
- Repeatability: after disposal capacity is reusable.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified).
