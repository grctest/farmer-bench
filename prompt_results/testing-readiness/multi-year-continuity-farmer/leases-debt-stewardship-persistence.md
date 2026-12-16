# Leases, upkeep debt, tax, certification, stewardship, persistence

Docs: `lat.md/land-water.md#Leases`; `lat.md/machinery-labor.md#Inputs and upkeep`; `lat.md/compliance-trade.md#Certifications`; `lat.md/provenance-integrity.md`; `lat.md/persistence.md`.
Source: `src/farmbench/engine/lease-shared.ts`, `upkeep.ts`, `property-tax.ts`, `certifications.ts`, `src/farmbench/runner/stewardship.ts`, `src/farmbench/persistence/run-store.ts`, `archive.ts`.

## Observed (source-verified)

### Leases - bounded, with one convention hazard

- `leaseInstallments` splits annual rent into two dated payments; `LEASE_NOTICE_DAY = 185` is the termination-notice deadline.
- On renewal the engine stores `renewalDay: missedNoticeRecurrenceDay(365)` = 185 with `renewalYearIndex = clock.yearIndex + 1` (lease-engine.ts:1658-1663), so the next term's deadline is correctly year-stamped.
- `missedNoticeRecurrenceDay(termEndDay)` returns `LEASE_NOTICE_DAY` for any `termEndDay <= 365` and `termEndDay + LEASE_NOTICE_DAY` otherwise (lease-shared.ts:23-28). The function therefore accepts both day-of-year and absolute-day inputs but returns different coordinate systems; a caller that passes an absolute first-year day (e.g. 300) gets 185, a day that may already be in the past.

### Upkeep debt - accrual is year-blind

`upkeepTimeWeightedDebtPoints(items, currentDay)` (upkeep.ts:351-366) computes `currentDay - item.deferredFromDay`, clamped at 0. `deferredFromDay` is written as `state.clock.day` (finance tool, registry/finance.ts:969) - a day-of-year with no year index. When the crop year rolls from 365 to 1 the difference becomes negative and is clamped to zero, so an item deferred in year 1 restarts its time-weighted accrual at the year boundary. The per-week debt (`deferredDebtPoints`, upkeep.ts:209-217) and the asset haircut (`assetDebtHaircutPct`) both consume this age.

### Property tax - guarded

`applyPropertyTax` posts only when `clock.day === 1` and the accrual year differs from the persisted `propertyTaxAccrualYearIndex` (property-tax.ts:37-41), so it is once per crop year across a multi-year run.

### Certification - guarded

`certificationDaysRemaining` (certifications.ts:143) compares absolute-day ordinals (`certificationOrdinal`), so multi-year transition, expiry and suspension windows continue correctly.

### Stewardship and persistence

`buildStewardshipReport` (stewardship.ts:44) compares opening vs terminal soil organic matter, compaction, erosion, welfare, reputation and NAV delta. Run store/archive chain validity is covered by `lat.md/provenance-integrity.md`: manifests re-verify state and catalog hashes, archives rebuild the tree and compare canonical roots, and retention keeps replacement-only evidence bounded.

## Verdict

- leases: **guarded** (convention hazard in helper)
- upkeep accrual: **unguarded across the year boundary**
- property tax: **guarded**
- certification: **guarded**
- stewardship/persistence: **guarded**
