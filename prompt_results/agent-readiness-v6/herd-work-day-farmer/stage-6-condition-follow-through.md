# Stage 6: Condition follow-through

## Verdict

**Partially functional.** BCS and condition drift helpers have production callers; some depth helpers remain advisory-only.

## Public surface and trace

- **Public tool / action:** track_condition mode=start|stop, get_welfare_report, manage_livestock action=inspect|reserves|feed, get_herd_status
- **Exact schema / aliases:** mode aliases; no caller bodyConditionScore input accepted.
- **Registration & availability predicate:** Foundation/animal-care registries.
- **Handler:** animal-care.ts:776, :846 bcsTrend; foundation.ts:305.
- **Engine mutation:** bodyConditionScore (livestock-depth.ts:18), bcsTrend (:44), feedHazardTrigger (:91), conditionDrift (livestock-reserves.ts:136).
- **Scheduler / Night caller:** advanceHerdForTick consumes conditionDrift (livestock.ts:294).
- **Persisted state & invariants:** herd.conditionScoreHistory, bodyConditionScore, healthPct.
- **Observation / alert:** welfare report and herd status expose trend.
- **Ledger / NAV settlement:** Condition affects mortality/growth and sale value via valuation.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple read tools (source-verified). |
| Reachable | Herd state required (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Condition reaches tick (source-verified). |
| Observable | Welfare/herd status (source-verified). |
| Settled | No direct cash (source-verified). |
| Repeatable | History bounded (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| bodyConditionScore/bcsTrend have production callers | source-verified | livestock-tick-helpers.ts:289; animal-care.ts:776 |
| conditionDrift consumed in livestock.ts | source-verified | livestock.ts:294 |
| feedHazardTrigger caller localized in livestock-depth.ts | source-verified | livestock-depth.ts:129 |

## Notes

No additional stage-specific notes.
