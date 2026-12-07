# Stage 4: Opportunity coverage

Opportunities for a new domain must appear and refresh in observations.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `visibleProfitOpportunities` (engine/profit-opportunities.ts:924) |
| Reachable | Pass | Called by provider prompt (providers/prompt.ts:355) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Recomputed from state on every call (927-948) |
| Observable | Pass | Opportunity list enters the prompt |
| Settled | Pass | No stored opportunity list |
| Repeatable | Pass | Sorted deterministic list (933-936) |

## Trace

- Tool/schema: opportunity objects with `tool` and `requires`.
- Registration/availability: `PROFIT_OPPORTUNITIES` catalog
  (profit-opportunities.ts:22-413) and `AVAILABILITY_CASE_IDS` (415-479).
- Handler: `visibleProfitOpportunities` maps, filters by
  `opportunityAvailable`, sorts by relevance and validates the tool reference
  (924-948).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: coverage assertion at module load (500).
- Observation/alert: prompt-level, not observation JSON.
- Ledger/NAV: none.
- Source symbol: `visibleProfitOpportunities`.
- Evidence class: source-verified.

## Notes

Because the list is recomputed per call, activating a domain cannot leave a
frozen opportunity slice. Domain-specific entries exist for livestock
(`herd`, `dairy`, `poultry`, `wool`, `health`), apiary/bees (`bees`,
`pollination_contract`), storage (`storage`), machinery (`automation`,
`bootstrap_machine`) and aquaculture (`pond`). Manure has no dedicated entry
(see 10-F3).
