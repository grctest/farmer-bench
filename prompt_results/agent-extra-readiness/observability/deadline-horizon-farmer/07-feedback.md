# Stage 7 - Feedback

**Verdict:** BROKEN

**Question:** once an obligation is discharged, does the deadline slice update?

## What works

The observation itself is rebuilt from the new state after a mutation:
`cachedObservation` is keyed by state identity plus `observationCacheKey`
(`src/farmbench/engine/observe.ts:4719`, cache key at 597-613 in
`src/farmbench/providers/prompt.ts`), and the dispatcher commits the replacement
state before the next round (`lat.md/tools.md:7`, 21). Deadlines that are
projected from a collection disappear when the underlying record disappears:

- scheduled items settle and are removed from `state.scheduled` (e.g.
  `machineryLeaseNight`, `obligations-night.ts:548-553`; co-op
  `coop-system.ts:218`, 275; crop share `lease-engine.ts:1136`), so
  `scheduledDeadline` stops emitting them;
- option/futures rows stop when the position closes (only `status === 'open'` /
  existing positions are pushed, `observe-alerts.ts:673-693`);
- term-loan rows stop when the loan is repaid (694-704);
- generator refuel and power outage rows clear when fuel is restored or
  `power.gridUp` returns (939-965);
- non-crop renewal rows clear through `policyActive` (831-856);
- compliance filing rows clear through `complianceFiledDay` (857-876).

Paid lease rent also clears from the wall: a past installment is dropped when
its ledger once key (or uncovered key) exists (`obligations-night.ts:86-88`,
228-241; `postOnceKeyedLedgerEntry` at `ledger.ts:283-297`). This was verified
statically; it is not the source of a defect.

## What is broken or missing

- **Lease notice and renewal rows never reflect `give_lease_notice`.** The
  marker is written (`registry/leases.ts:1979-1990`) and read by the renewal
  engine (`lease-engine.ts:1598-1648`) and by `get_lease_status`
  (`leases.ts:1912-1949`), but `namedDeadlines` only checks `terminated`
  (`observe-alerts.ts:783-801`). The agent keeps seeing the date it already acted
  on until day 185.
- **The compliance lease-notice row clears while the real renewal deadline does
  not change.** `file_report` writes `filed:lease_notice:<day>`
  (`compliance.ts:551-628`); the renewal engine never reads it. Acting on the
  visible row gives no feedback in the lease state, and the lease still renews.
- **Certification expiry rows never clear.** The guard reads
  `application.status === 'expired'` (`observe-alerts.ts:761`), a stored label no
  writer sets; the derived status is ignored (`certifications.ts:79-140`). After
  expiry the row persists as `-7`.
- **Global RMA rows never clear.** They are re-emitted every round from the
  catalog calendar regardless of whether the policy exists, was renewed, or was
  paid (`observe-alerts.ts:705-735`). Their only state change is from a positive
  countdown to the pinned `-7`.
- **Tax and lender rows never clear.** `tax:estimated:*` and `tax:annual`, plus
  `lender:review/line/covenant`, are pushed unconditionally
  (`observe-alerts.ts:966-984`, 1061-1084) and survive payment/filing as `-7`.
- **A lease-rent shortfall disappears from the wall after the due day** because
  the uncovered marker counts as settled for `pastUnpaid`
  (`obligations-night.ts:228-241`), even though the liability remains in
  `accounts_payable` (`postUncoveredObligation`, 342-389) with no clearing tool.

## Fix

- Feed the filed-notice marker into the lease deadline producer (same term-scoped
  lookup as `renewLeasesOnNoticeDay`), and drop the renewal row once a timely
  notice exists.
- Use the derived certification status, and roll or expire RMA/tax/lender rows
  with the overdue policy from stage 4.
- Keep an uncovered lease-rent remainder on the wall until its `accounts_payable`
  balance is discharged, or provide a payment tool and a completion key.

## Evidence chain

Action -> dispatcher commit (`dispatcher.ts:944`) -> new `FarmState` ->
`cachedObservation` (`observe.ts:4719`) -> `buildObservationTail`
(`observe-views.ts:5109-5150`) -> next prompt (`providers/prompt.ts:523-539`).
The broken rows are those whose producer ignores the persisted marker.
