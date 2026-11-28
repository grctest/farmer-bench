# Stage 4 — Standing effects (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

`get_reputation`/`get_community` are live reads; `hire_contractor`/`cancel_contractor_booking` have reputation/capacity helpers. The `manage_harvest action=crew` fixed-cost path has no standing feedback into price/terms — an advisory seam only.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_reputation` / `get_community` (`*`) | `community.ts:289` / `:357` | source-verified |
| Reputation adjustment | `reputation.ts#adjustReputation:199` | source-verified |
| Capacity-by-reputation | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:483` | source-verified |
| Crew fixed-cost path | `harvest-logistics.ts#bookCustomCrew:117` (no standing call) | source-verified |

## Complete trace

- **Public tool/action & schema:** two `phase:'*'` read tools.
- **Registration & availability:** `community.ts#communityToolEntries`.
- **Handler:** read-only standing/community state.
- **Engine mutation:** `hire_contractor`/`cancel_contractor_booking` call `adjustReputation`; crew path does not.
- **Scheduler/Night caller:** `reputationAdjustedContractorCapacityPct` influences future capacity on the contractor path.
- **Persisted state/invariants:** reputation persists.
- **Observation/alert:** standing visible via reads.
- **Ledger/NAV settlement:** no standing-driven price on the crew path.
- **Exact source symbols:** `reputation.ts#adjustReputation`, `contractor-capacity.ts#reputationAdjustedContractorCapacityPct`, `community.ts#communityToolEntries`.

**Assessment:** Advertised standing feedback is live on the contractor-market path; the crew fixed-cost path is advisory-only. No new severity-ranked finding (partial by persona relevance).
