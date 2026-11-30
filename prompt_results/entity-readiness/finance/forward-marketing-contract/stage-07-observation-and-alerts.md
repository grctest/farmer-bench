# Stage 7 — Observation and alerts — forward marketing contract

Verdict: **Partial**. Deadline wall is complete, but `get_contract_terms` prices every row off the corn quote and reports force-majeure status from caller booleans. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Single corn spot for all rows | source-verified | `tools/registry/quotes.ts:682-686` | reproduces FWD-01 |
| Caller-labelled force-majeure flags | source-verified | `quotes.ts:690` | reproduces FWD-02 |
| Cross-year deadlines present | source-verified | `namedDeadlines` | FWD-03 fixed |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_contract_terms` |
| Exact schema | read-only; `filed`/`inspectorSignoff`/`weatherRecord` booleans admitted |
| Registration / availability | markets domain, phase '*' |
| Handler | `spot = marketPrice(state.market,'corn')`; `claim = forceMajeureClaimStatus({caller booleans})` |
| Engine mutation | none |
| Scheduler/Night caller | observation refresh |
| Persisted state / invariants | settlement enforces evidence via `appealEvidenceSatisfied` |
| Observation / alert | contract deadlines and term readout |
| Ledger / NAV settlement | read-only |
| Exact source symbols | `get_contractTerms`, `forceMajeureClaimStatus` |
| Evidence class | source-verified |

## Findings raised here
FWD-01 (Medium) and FWD-02 (Medium), both source-verified/open.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Post-remediation context: FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
