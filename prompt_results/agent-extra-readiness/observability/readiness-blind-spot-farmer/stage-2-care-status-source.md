# Stage 2: Care status source

Trace `careStatus` to see how due days and neglect are computed for the herd.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| reasons from the care ledger | Pass | `care.ts:402-453` |
| feed/water/bedding/vet/inspection thresholds | Pass | `care.ts:410-430` |
| reserve-empty reasons without ledger | Pass | `care.ts:431-440` |
| neglect is penalty-scoped | Pass | `neglected: healthPenaltyPerDay > 0` `care.ts:449` |
| reason names a chore or tool | **No** | `reasons` are bare strings (`'feed'`, `'water'`, ...) | source-verified |
| per-reason due day | **No** | one aggregate computed later in `observe.ts:2770-2819` | source-verified |

## Stage trace

- Tool/schema: `CareStatus` (`care.ts:376-387`).
- Handler: `careStatus` is called by `herdCare` (`observe-views.ts:3134,3142`) and by `herdIsNeglected` (`care.ts:457`).
- Engine mutation: none; reads the stored ledger.
- Scheduler/Night caller: nightly livestock systems consume the same ledger (doc: `lat.md/community-welfare.md` Animal care).
- Observation/alert: `due: [...status.reasons]` (`observe-views.ts:3163`).
- Ledger/NAV: health penalty, not cash.

**Stage verdict: partially functional.** Due reasons are correct; they are not chore-resolved.

