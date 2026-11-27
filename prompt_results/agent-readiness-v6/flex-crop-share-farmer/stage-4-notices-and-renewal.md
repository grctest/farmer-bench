# Stage 4: Notices and renewal — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — filing dates are engine-stamped, but notice keys omit the year and can be reused at a later renewal.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Deadline math | `give_lease_notice` returns `timely: filedDay <= agreement.noticeDay` `registry/leases.ts:1518`; `leaseNoticeRequiredDay` `leases.ts:15` | source-verified | pass |
| Caller filing date ignored | `const filedDay = state.clock.day`, `ignoredArgs` for `filedDay` `registry/leases.ts:1481-1482` | source-verified | pass |
| Missed-notice recurrence | `missedNoticeRecurrenceDay` `leases.ts:52-57`; renewal day `lease-engine.ts:1244` | source-verified | pass |
| Night renewal | `renewLeasesOnNoticeDay` `lease-engine.ts:1193-1260`, called `lending-night.ts:129` | source-verified | pass |
| Immediate termination | `terminate_lease` `registry/leases.ts:1528+`; stops installments/shares | source-verified | pass |
| Notice year binding | key `lease_notice:${leaseId}:${filedDay}` `registry/leases.ts:1483`; renewal parses only day `lease-engine.ts:1208-1214` | source-verified | **gap (F1)** |

## Complete trace
- **Tool**: `give_lease_notice` (leases, M/A/E) writes application key + notice `LEASE_NOTICE_GIVEN-...`.
- **Night**: at `clock.day === noticeDeadline` `:1198`, renewal reads application key without year.
- **Observation**: notice payload includes `timely`, `noticeDay`.
