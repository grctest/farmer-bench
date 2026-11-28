# Stage 07 — Observation and alerts

Verify terms/disclosure and identify caller-labelled fields. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Corn-only spot | quotes.ts:659 `marketPrice(state.market,'corn')` used for every contract row | source-verified | FWD-01 |
| Caller claim flags | quotes.ts:667-671 passes `filed`/`inspectorSignoff`/`weatherRecord` from caller | source-verified | FWD-02 |
| Deadline gap | finance.ts:220 skips cross-year delivery | source-verified | FWD-03 |
| Settlement authority | marketing-contracts.ts `appealEvidenceSatisfied` enforces persisted evidence | source-verified | readout-only defect |

## End-to-end trace

- **Exposed**: `get_contract_terms`
- **Reachable**: phase '*'
- **Executed**: state reads plus caller flags
- **Effective**: spot/claim readout can mislead; settlement itself is state-bound
- **Observable**: three disclosure gaps
- **Settled / durable**: n/a
- **Repeatable**: stable

## Verdict

Partially functional. Finding: FWD-01, FWD-02, FWD-03 (open).
