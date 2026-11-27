# Notice recurrence

**Verdict: GUARDED (math), with an observability/actionability gap.** The deadline rolls forward visibly in pure helpers, but the deadline published to the agent names no enabling tool.

## Design intent

[[lat.md/land-water.md#Leases]] says `leaseNoticeRequiredDay` is the termination-notice deadline and "a missed notice rolls forward via `missedNoticeRecurrenceDay`"; `leaseRenews` decides renewal from notice timing ([[src/farmbench/engine/leases.ts#leaseNoticeRequiredDay]], [[src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay]]).

## Source trace (source-verified)

- `src/farmbench/engine/leases.ts:15` `leaseNoticeRequiredDay()` returns `LEASE_NOTICE_DAY` unchanged.
- `src/farmbench/engine/lease-engine.ts:26` `LEASE_NOTICE_DAY = 185`; `leases.ts:25` `leaseRenews` delegates to `leaseRenewsAutomatically` (null or late notice renews).
- `src/farmbench/engine/leases.ts:52` `missedNoticeRecurrenceDay(termEndDay)` validates a non-negative safe integer, then returns `LEASE_NOTICE_DAY` when `termEndDay <= 365`, otherwise `termEndDay + LEASE_NOTICE_DAY`. A year-2 term ends at day 730 → next notice day 915, i.e. day 185 of the following crop year when read through `clockAtTick`.
- `src/farmbench/engine/observe-alerts.ts:576-582` publishes each non-terminated agreement as a `lease_notice` deadline keyed `lease:<leaseId>:notice` at `lease.noticeDay` — but the call's sixth argument is `null`, so `enablingTool` is undefined. The `lease_renewal` deadline at `:584-589` is likewise `null`.
- `src/farmbench/engine/observe-alerts.ts:608-618` does publish a `lease_rent` deadline with `enablingTool: 'get_upcoming_obligations'`, so rent dates are actionable while notice dates are not.

## Observed state changes / rejection codes (source-derived)

- Passing the notice day does not, by itself, mutate a lease in these helpers: `leaseNoticeRequiredDay` is a constant reader and `missedNoticeRecurrenceDay` is a pure function that throws `RangeError('term end day must be a non-negative safe integer')` on a bad input.
- The deadline reaches the agent through `buildObservation` → `deadlineAlerts` (`observe-alerts.ts:574`), then through the prompt's severity/near-term ordering (see [truncated-observation-farmer](../truncated-observation-farmer/tool-budget.md)).
- Score effect: none directly. Renewal keeps the rent in `contractedLeaseRentCents` (`scoring.ts:1146`), so a missed notice preserves an obligation rather than dropping it.

## Assessment

The recurrence maths is real and state-derived; the deadline is not silently dropped. The actionable gap is that a `lease_notice` deadline carries `enablingTool: null`, so a text-only agent seeing "notice due day 185" is not told which tool gives notice. That is a Medium finding, not a silent success for the tenant tactic.
