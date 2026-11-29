# Stage 9 — Observation and auditability of the margin — flower budget

Verdict: **Not supported**. `buildObservation` still has no flower revenue/cost/cull/headroom/margin view; the helper `flowerEnterpriseObservation` has no caller. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `buildObservation` flower match only `floweringHotDays` | source-verified | `observe.ts:850-852` | reproduces FBE-03 |
| Margin helper unwired | source-verified | grep of `flowerEnterpriseObservation` callers | reproduces FBE-03 |
| `get_field_budget` is caller-authored plan | source-verified | field-plan tools | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | no flower margin observation |
| Exact schema | n/a |
| Registration / availability | none |
| Handler | none |
| Engine mutation | none |
| Scheduler/Night caller | none |
| Persisted state / invariants | ledger only |
| Observation / alert | missing margin view |
| Ledger / NAV settlement | read-only gap |
| Exact source symbols | `buildObservation`, `flowerEnterpriseObservation` |
| Evidence class | source-verified |

## Findings raised here
FBE-03 (High, source-verified, open): wire a `flowerEnterprise` observation view from the budget helper plus florist capacity and cull share, with enabling tool hints.
