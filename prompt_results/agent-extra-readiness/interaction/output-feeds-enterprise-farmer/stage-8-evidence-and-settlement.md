# Stage 8: Evidence and settlement

A fixed-seed 365-day year should produce observable evidence that output is
minted once, consumed once and settled.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Ledger, observations, sale gates |
| Reachable | Pass | Night labour pass and tool handlers |
| Executed | Not re-probed | runtime not re-probed (no dispatcher probe authorized) |
| Effective | Source-verified | Persisted batch/lot/ledger state |
| Observable | Pass | `get_value_added_status`, `valueAddedAlerts`, `get_enterprise_status` |
| Settled | Pass (source) | Postings and once-keys |
| Repeatable | Pass | Deterministic functions of state and clock |

## Trace

- Tool/schema: processing, post-harvest, digestate, energy tools.
- Registration/availability: tools/registry/value-added-processing.ts,
  crop-animal-expansion.ts, diversification.ts.
- Handler: see stages 2-4.
- Engine mutation: Night calls `advanceProcessingNight` and
  `advancePostharvestNight` (engine/labor-system.ts:500-501).
- Scheduler/Night caller: labour-system Night pass.
- Persisted state/invariants: batches, graded lots, diversified records.
- Observation/alert: value-added and enterprise views.
- Ledger/NAV: transformation cost, premium, digestate application, energy
  capital and decommission, shelf-life write-down, once-keyed disposal.
- Source symbols: `advanceProcessingNight`, `advancePostharvestNight`.
- Evidence class: source-verified; runtime evidence absent.

## Notes

The mechanic is not cosmetic: each stage mutates persisted state and posts
ledger entries. What is missing is a fixed-seed runtime transcript. The audit
does not claim one. Verdict for this stage: source-verified, runtime not
re-probed.
