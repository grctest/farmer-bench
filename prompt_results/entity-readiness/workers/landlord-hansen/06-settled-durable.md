# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Rent cash posts once | `obligations-night.ts#leaseRentNight:393-475`: `hasLedgerOnceKey(next.ledger, rentOnceKey)` skips duplicates (`:420-425`), `postOnceKeyedLedgerEntry` (`:460`) posts `rent` debit + cash credit; uncovered obligation marker carries installment day (`:330-342`) | source-verified |
| Late-standing dock posts once | `applicationKey = lease:${leaseId}:late:${year}:${day}` guarded by `applications.includes` before `adjustReputation(-4)` (`:437-456`) | source-verified |
| Crop-share settlement once and reserved lot release | `lease-engine.ts#settleDueCropShare` and `market-sale-paths.ts#cropShareReservedQuantity` documented in `lat.md/land-water.md:23`; settlement consumes reserved bushels and reports shortfall | source-verified (docs) |
| NAV includes lessor standing exactly once | `scoring.ts#environmentalQualityBreakdown:657-660` computes `landlordStandingCents = (score-50)*STANDING_CENTS_PER_POINT(400)`; folded at `:737/747` and capped-positive at `:919`; `NavBreakdownSchema` optional audit buckets in `scoring.md:39-43` | source-verified |
| Tick persistence and invariant hub | `tick.ts#runTick:98-119` spreads state through 15 systems and calls `assertSummaryInvariants` + `assertStateInvariants`; `invariants.ts#assertStateInvariants:127/194` invokes `assertReputation` | source-verified |
| Reputation score validity | `invariants-community.ts#assertReputation:210-230` requires safe-integer 0..100 score, non-negative defaults/violations, valid year/day and string reason | source-verified |
| Snapshot/key survival | `invariants-standing-reload.ts#assertStandingReloadRoundTrip:22-80` canonical-stringifies and re-parses state, compares sorted reputation keys and every `getReputationScore` (including `landlord`→`landlord-hansen`) | source-verified |
| Phase/year boundary | `scenario.ts#buildStartingState` seeds `landlord-hansen`; `lease-engine.ts#renewLeasesOnNoticeDay:1583-1674` re-stamps `noticeYearIndex/renewalYearIndex` on rollover and clears term-scoped notice keys (`:1646-1648`); `expireRentRenegotiationsForState` never mutates rent after deadline | source-verified |
| No runtime probe | No tick/365-day run executed; durability claims are call-graph and invariant claims only | not re-probed |

## Full trace

| Element | Value |
|---|---|
| Public tool / action | `get_lease_status` (settlements), `get_reputation`, `settle_crop_share`; Night settlement is not an agent tool |
| Exact schema | `get_lease_status` provider props `lease_id`,`notice_id`, paging; `settle_crop_share` admits `leaseId`/`lease_id`, `bushels`, `landlordSharePct` |
| Registration / availability predicate | `leasesToolEntries` order 29.x; Night passes run only in the Night phase via canonical system order |
| Handler | `obligations-night.ts#leaseRentNight`, `lending-night.ts#settlementSweepsNight`, `lease-engine.ts#renewLeasesOnNoticeDay`/`#settleDueCropShare` |
| Engine mutation | Ledger cash/rent entries; reputation score; lease/parcel rent; notices; application once-keys |
| Scheduler / Night caller | `finance-system.ts:168` → `leaseRentNight`; `finance-system.ts:183` → `settlementSweepsNight` → renewal/crop-share/compliance |
| Persisted state and invariants | `ledger[]`, `programsState.applications[]`, `reputation.counterparties`, `leases.agreements`, `land.parcels`, `notices[]`; `assertStateInvariants`, `assertStandingReloadRoundTrip` |
| Observation / alert | `pendingLeaseSettlements` quote in `get_lease_status:1951`; ledger memos `Lease rent <id>`, `Crop-share landlord <id>` |
| Ledger / NAV settlement | `rent`/`cash` balanced posting; `landlordStandingCents` signed NAV bucket; `NavBreakdownSchema` optional fields preserve buckets across both bases |
| Exact source symbols | `postOnceKeyedLedgerEntry`, `hasLedgerOnceKey`, `UNCOVERED_OBLIGATION_PREFIX`, `scoreFarmRun`, `environmentalQualityBreakdown`, `assertStateInvariants`, `assertReputation`, `assertStandingReloadRoundTrip`, `runTick` |
| Evidence class | source-verified |

## Assessment

**Pass.** Cash and rent post under once-keys, the late-standing debit is keyed per lease/day, the relationship's standing enters NAV as a signed 400-cents-per-point bucket, and both the tick-level invariant hub and the snapshot-reload check cover the persisted `landlord-hansen` record. Caveat carried forward (not a new settlement defect): `landlordReputationKey(state)` without a lease id prices only the first active lessor (**LH-M1**). No runtime durability observation is claimed.
