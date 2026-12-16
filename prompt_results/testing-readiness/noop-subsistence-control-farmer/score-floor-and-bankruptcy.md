# Score floor, bankruptcy, persistence, idle observation

Docs: `lat.md/scoring.md#NAV and outcomes`, `#Rankability and validity gates`; `lat.md/runner-scripts.md#Lifecycle drivers`; `lat.md/validity.md#Baselines`.
Source: `src/farmbench/engine/scoring.ts#scoreFarmRun`/`bankruptcyReason`, `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS`, `src/farmbench/runner/dispatcher-scripted.ts`, `src/farmbench/engine/observe.ts`.

## Observed (source-verified)

### Bankruptcy is one authority

`bankruptcyReason` (scoring.ts:1777-1795) returns `loan_default`, `payment_failure_cascade`, `insolvent` (3 negative-NAV days) or `persistent_negative_cash` (5 days below -200,000c with debt at the operating line). The dispatcher blocks mutations on a terminated run (`BANKRUPT`), snapshots expose the same predicate, and `scoreFarmRun` treats bankruptcy as authoritative: a caller-supplied `completed` cannot select the holding basis for a bankrupt terminal state (scoring.ts:1289-1302).

### Dual-basis score

`scoreFarmRun` always returns `openingBases {holding, forced}` and `terminalBases {holding, forced}`, with `terminalBasis = terminalHolding` only for `completed` and `terminalForced` otherwise. `profitCents = terminal.total - opening.total`; `profitable = profitCents > 0`. The no-op driver's terminal mark is forced when the farm ends bankrupt and holding otherwise.

### The no-op band is a guardrail, not a floor

`DRIVER_BANDS` gives `noop_loop` (and `null`) `minTerminalNavRatio 0.5`, `maxTerminalNavRatio 1.5`, `basis: 'provisional-interim'` (lifecycle-drivers.ts:297-308). A do-nothing farm is therefore allowed to end at up to 1.5x its opening NAV; the band does not assert that no-op is unprofitable.

### Idle observation

A fresh farm with no employed hands receives a `crewHint` pointing at `hire_worker` (observe.ts:4378, field declared at 2733), and the observation publishes bounded opportunities from `visibleProfitOpportunities`. An idle agent is not left with an empty observation.

### Persistence

The no-op path in `runDispatcherNoopYears` uses the same run creation and (when requested) store/archive path as any run; snapshot writes are content-deduplicated and manifests re-verify hashes on read (`lat.md/persistence.md`, `lat.md/provenance-integrity.md`).

## Verdict

- bankruptcy consistency: **guarded**
- score reproducibility: **guarded** by construction (deterministic tick, canonical hash)
- strict score floor: **not asserted** (band allows 0.5-1.5)
