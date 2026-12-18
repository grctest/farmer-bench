# Leases, upkeep debt, tax, certification, stewardship, persistence

Docs: `lat.md/land-water.md#Leases`; `lat.md/machinery-labor.md#Inputs and upkeep`; `lat.md/finance.md#Obligations, tax, and bankruptcy`; `lat.md/compliance-trade.md#Certifications`; `lat.md/information-programs.md#Programs`; `lat.md/persistence.md`; `lat.md/provenance-integrity.md`; `lat.md/validity-evidence.md#Errata and retention`.

Source: `src/farmbench/engine/lease-shared.ts`, `lease-engine.ts`, `upkeep.ts`, `property-tax.ts`, `certifications.ts`, `programs.ts`, `src/farmbench/runner/stewardship.ts`, `src/farmbench/persistence/run-store.ts`, `archive.ts`, `src/farmbench/validity/retention.ts`.

## Leases - bounded, one coordinate hazard

- `LEASE_NOTICE_DAY = 185` is the termination-notice deadline for a one-year term (`lease-shared.ts:16`).
- On renewal the engine stamps the next term's deadline with `missedNoticeRecurrenceDay(LEASE_TERM_END_DAY)` and pairs it with `renewalYearIndex = clock.yearIndex + 1` / `noticeYearIndex = clock.yearIndex + 1` (`lease-engine.ts:1650-1665`), so the paired year index keeps the next deadline meaningful across the boundary.
- `missedNoticeRecurrenceDay(termEndDay)` returns `LEASE_NOTICE_DAY` for any `termEndDay <= 365` and `termEndDay + LEASE_NOTICE_DAY` otherwise (`lease-shared.ts:26-33`). It accepts both day-of-year and absolute-day inputs and returns different coordinate systems for each. Current callers pass `LEASE_TERM_END_DAY` (365) or `agreement.noticeDay` (a day-of-year, `tools/registry/leases.ts:242`), so today's call sites are safe; a future caller with an absolute first-year day would get a past day-of-year. Low severity, source-verified.

## Deferred upkeep - the one real defect

- `UpkeepItem.deferredFromDay` is a day-of-year (`upkeep.ts:144`), written by `deferUpkeepItem(item, day)` from `state.clock.day` (`upkeep.ts:154-160`, `tools/registry/finance.ts:969-977`).
- The invariant hub *requires* it to be 1..365 (`state/invariants-extra.ts:1324-1327`), so the state cannot even represent "deferred on day 300 of year 1" after rollover.
- `upkeepTimeWeightedDebtPoints(items, currentDay)` computes `max(0, currentDay - fromDay)` (`upkeep.ts:354-366`), and `postUpkeepTimeWeightedAccrual` consumes it with `clock.day` (`upkeep.ts:387-405`).
- Runtime-probed: an item with `deferredFromDay: 300` and 10 debt points scores 90 points at day 360, but **0 points at day 5 of the next year** (a true 65-day deferral would be `deferredDebtPoints(10, 65) = 100`). The item survives the boundary; its age clock restarts. Debt accrual at 100 cents/point-week and the asset haircut both under-charge for every item deferred across the boundary.
- See [findings-and-fixes.md](findings-and-fixes.md) finding MY-1.

## Property tax - guarded

`applyPropertyTax` accrues on day 1 only when `finance.propertyTaxAccrualYearIndex !== clock.yearIndex`, and stamps the year (`property-tax.ts:35-72`). Runtime-probed across the boundary: year 2's day-1 Night close stamped year index 1 and posted the annual liability; the day-2 close did not repeat it. Installment settlement reads `propertyTaxInstallmentsPaid` from the same persisted record.

## Certification and programs - guarded by absolute ordinals

- `certificationOrdinal(clock) = yearIndex * 365 + day` (`certifications.ts:62-64`); status, expiry, suspension and `certificationDaysRemaining` all compare ordinals (`certifications.ts:82-154`), so a transition, expiry or suspension window spanning the boundary continues correctly.
- FSA/program records are keyed by crop year (`fsaProgramYearIndexFor`, `acreageReportKey`, `fsa_paid:<year>:<crop>`), and settlement is once-per-year via persisted markers (`lat.md/information-programs.md#Programs`, `#Final program readout`). A prior year's filing cannot suppress the next year's obligation.

## Stewardship - a pure multi-year projection

`buildStewardshipReport` (`stewardship.ts:44-77`) takes opening and terminal states plus a caller `horizonDays` and reports organic-matter delta, compaction, erosion, welfare, reputation average and NAV delta. It is a read model: it holds no clock and cannot reset at the boundary. It is only as good as the states passed in, so a multi-year caller must pass the true opening and terminal states.

## Persistence, archives, and retention - guarded

- Every phase commit binds state, `state_hash`, transcript slice and grid records for one snapshot id (`lat.md/persistence.md#Run store`; `src/farmbench/persistence/run-store.ts#openRunStore`).
- Snapshots re-verify stored hashes on read (`persisted-json.ts#parsePersistedState`, `snapshot-storage.ts#parseSnapshotRow`), so a multi-year run cannot silently continue from tampered state.
- Archive manifests rebuild the tree and compare canonical roots instead of trusting the stored manifest (`archive.ts#buildRunArchive`/`#verifyRunArchive`); the `run_opening` table is immutable and separate from pruned snapshots, so multi-year pruning cannot rewrite the scoring baseline (`lat.md/persistence-formats.md#Migrations module`).
- Harness-error replacement is bounded by `assertReplacementOnlyForHarnessError` (same seed, retained original, linked `replacementOfRunId`) in `src/farmbench/validity/retention.ts` (`lat.md/validity-evidence.md#Errata and retention`).

## Verdict

- leases: **guarded** (helper coordinate hazard, no current caller affected)
- upkeep debt across years: **unguarded** (runtime-probed)
- property tax: **guarded** (runtime-probed)
- certification/programs: **guarded** (source-verified)
- stewardship: **guarded as a pure projection**
- persistence/archives/retention: **guarded** (source-verified; no store round-trip was run)
