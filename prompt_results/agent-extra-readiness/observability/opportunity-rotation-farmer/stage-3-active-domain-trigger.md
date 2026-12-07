# Stage 3: Active-domain trigger

Do newly active domains generate new opportunities as the pivot season progresses?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| relevance reads live domain state | Pass | `opportunityRelevance` `profit-opportunities.ts:748-920` |
| apiary activation raises `bees` | Pass | `apiaryActive ? 35 : 0` `817-818` |
| livestock activation raises herd levers | Pass | `herdActive` `843-846` |
| diversified activation raises energy/digester/agritourism | Pass | `847-850` |
| pond activation raises `pond` | Pass | `851-852` |
| value-added activation raises batch lever | Pass | `780-781` |
| observed rotation in a seeded run | Not re-probed | runtime |

## Stage trace

- Tool/schema: `ProfitOpportunity`.
- Handler: relevance is recomputed per build from `state`.
- Engine mutation: none.
- Observation/alert: higher relevance moves a newly active lever toward the front of the sorted list.
- Ledger/NAV: n/a.

**Stage verdict: fully functional (source-verified); runtime rotation not re-probed.**
