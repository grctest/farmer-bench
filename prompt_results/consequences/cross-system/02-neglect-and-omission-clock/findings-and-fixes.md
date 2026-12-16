# Findings and fixes - neglect and omission clock

## Resolved since prior audit
No prior cross-system audit exists. Prior `animals/`, `crops/` and `equipment/` audits are historical only and were not used as current truth. Nothing to mark resolved.

## F-02-01 - High - missed waste collection stops counting at the year boundary
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (missed-collection branch), guarded by `waste.lastCollectionYearIndex === next.clock.yearIndex`; `dueDay = waste.lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS`; marker `waste_collection_missed:<year>:<dueDay>`.
- **Same guard repeated in**: `src/farmbench/engine/automation.ts` (standing waste read) and `src/farmbench/tools/registry/operations.ts` (status/collection actions). `src/farmbench/engine/state/invariants-waste.ts` explicitly allows `lastCollectionYearIndex < state.clock.yearIndex`.
- **Persisted before/after**: `lastCollectionYearIndex = Y`, `lastCollectionDay = d`; after rollover to `Y+1` the branch is skipped, so no notice row and no fine posting are created. The state is unchanged and legal.
- **Ledger/NAV effect**: a missed pickup that happened to straddle the year line never debits `fines`/cash and never adds a `COLLECTION_MISSED` notice.
- **Exact fix**: convert to absolute ordinals. Compute `dueOrdinal = absoluteRunDay(lastCollectionYearIndex, lastCollectionDay) + WASTE_COLLECTION_INTERVAL_DAYS`, compare with `absoluteRunDay(clock.yearIndex, clock.day)`, and stamp the marker on the due ordinal (`waste_collection_missed:<dueOrdinal>`) so each due event posts once across the boundary. Update the three readers to the same helper.
- **Negative regression**: set last pickup to year 0 day 360, roll to year 1 day 10 with no pickup -> exactly one `COLLECTION_MISSED` notice and one fine with `collect_waste` as enabling tool.
- **Positive regression**: collect on the due day -> no notice, no fine, marker not written; a retry of the same Night writes nothing.

## F-02-02 - Medium - deferred-upkeep annual cap can shrink below posted accrual
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` -> `#upkeepDeferredAccrualAnnualCapCents(totalPoints)` with `#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` (53).
- **Persisted before/after**: `programsState.funds['upkeep_accrual_total:<year>']` is cumulative; the cap is derived from the *current* debt points each Night.
- **Ledger/NAV effect**: if debt points drop after accrual approached the cap, `max(0, cap - cumulative)` is 0 and the remaining deferred debt is not posted until the next crop year. Bounded, no mint, but the year's accrual understates the debt carried.
- **Exact fix**: persist the cap (or the debt-point figure it was computed from) when the first accrual of the year posts, so the annual bound cannot shrink mid-year; or apply the cap to the debt-point figure at posting time and store both.
- **Negative regression**: accrue at 40 points until near the cap, drop to 10 points -> accrual must continue against the stored cap, not stop.
- **Positive regression**: normal year at constant points -> accrual stops exactly at 53 weekly units and never exceeds it.

## F-02-03 - Low - reserve-empty reasons do not set the neglect flag
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/care.ts#careStatus` adds `feed_reserve_empty`/`water_reserve_empty` to `reasons` but leaves `neglected` driven only by `healthPenaltyPerDay` (a ledger-derived value). The inline comment states this is intentional so scored outputs are unchanged.
- **Effect**: an agent reading only `neglected` could miss a starving ledger-less herd, although `reasons` and the readiness view disclose it.
- **Exact fix (optional)**: publish a separate `reserveCritical` boolean, or include a zero-penalty reason flag in the observation copy. Do not fold it into `neglected` without recalibrating scored outputs.
- **Negative regression**: herd with zero feed/water and no ledger -> `neglected === false` but reasons contain both reserve codes (documents current behaviour).
- **Positive regression**: with the proposed `reserveCritical` field -> true, and the readiness alert names `manage_livestock`.
