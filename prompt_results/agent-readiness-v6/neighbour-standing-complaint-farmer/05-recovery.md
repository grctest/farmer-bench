# Stage 5 - Recovery

Standing can be restored by answering a complaint (priced mitigation) and by
donations, and it is priced into local terms, leases and NAV. The response path
is real but derives the restored amount from a caller-chosen complaint kind.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `respond_to_complaint` (`complaintId`/`complaint_id`/`noticeId`, optional `kind`, `neighbourId`) | `communityToolEntries` order 90, phase `M/A/E` | `respond_to_complaint` invoke | Consumes one complaint notice; posts a priced mitigation; restores `min(12, debit)` standing | N/A | Notice removed, `NOTICE-COMPLAINT-RESPONDED-<id>` written | Requires a persisted complaint notice (`COMMUNITY_COMPLAINT`, `SPRAY_DRIFT_COMPLAINT` or `COMPLAINT_*`); `UNKNOWN_NOTICE` otherwise | Debits `repairs` and credits `cash` by `max(100, debit x 100)` | `src/farmbench/tools/registry/community.ts:1748-1858` | source-verified |
| Kind derivation | Same | Same | Same | `kind` = caller arg if valid, else notice-code substring, else `drift`; the restored debit is `|complaintStandingDelta(kind)|` | - | - | - | - | `src/farmbench/tools/registry/community.ts:1769-1777`, `:1811` | source-verified |
| Neighbour binding | Same | Same | Same | Notice neighbour wins; a conflicting caller id is `NEIGHBOUR_MISMATCH`; fallback is nearest sensitive or first neighbour | - | - | - | - | `src/farmbench/tools/registry/community.ts:1778-1810` | source-verified |
| Donation recovery | `donate` | Same | `donate` | +8 standing per accepted gift, bounded by the 100-point lifetime donated cap | Night intake reset | `donationStandingPoints` persists | Report `band` | Neutralized in NAV | `src/farmbench/tools/registry/community.ts:342-395` | source-verified |
| Standing economics | `get_community`, `trade_with_neighbour`, `negotiate_lease` | Community tools | Various | `communityStandingMultiplier` 0.95-1.05, `communityTermsMultiplier` moves 0.001/point from 50, landlord rent discount at score >= 65 | - | Standing clamped 0..100 | Band ally/friendly/neutral/strained/hostile | Standing priced into NAV environmental quality; lease discount changes rent | `src/farmbench/engine/community.ts#communityStandingMultiplier`, `#communityTermsMultiplier`, `#communityStandingBand` | source-verified |
| Persistence | All | State-level | - | Neighbour standing and donation history live in farm state and survive tick/year boundary | - | Invariant hub re-validates | - | - | `src/farmbench/engine/state/invariants-community.ts` | source-verified |

## Walk decision

- Mitigated drift and timely donations restore standing through the documented
  path: **present**.
- Visible in the next season: **present** (persisted state, no annual reset of
  neighbour standing).
- Fully functional: **partially** - the restoration amount is caller-influenced
  (F112-01).
