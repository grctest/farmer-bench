# Stage 5 — Renewal and exit

**Persona:** pure tenant farmer (lease-only, zero owned acres).
**Evidence parameters:** seed `1` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Day-185 notice semantics, automatic renewal, missed-notice recurrence,
terminated possession, field/parcel release, and the rent-renegotiation recovery
path.

## Tool surface

| Tool | Domain | Phase | Registration | Engine path |
| --- | --- | --- | --- | --- |
| `get_lease_status` | leases | `*` | `leasesToolEntries` 29.6 | `leaseNoticeStatus`, `pendingLeaseSettlements` |
| `give_lease_notice` | leases | M/A/E | `leasesToolEntries` 29.7 | writes `lease_notice:<id>:<day>:<year>` |
| `terminate_lease` | leases | M/A/E | `leasesToolEntries` 29.8 | sets `terminated`, drops scheduled share items |
| `request_rent_renegotiation` | leases | M/A/E | `landAuctionsToolEntries` 108 | `renegotiateLeaseRent` → pending request |
| `decide_rent_renegotiation` | leases | M/A/E | `landAuctionsToolEntries` 108.5 | `decideRentRenegotiationForState` |
| `negotiate_lease` | community | M/A/E | `communityToolEntries` 89 | second pending-request creator |
| Night renewal | — | Night | `lending-night.ts` → `renewLeasesOnNoticeDay` | renew/terminate at day 185 |

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | unique names; `give_lease_notice`/`terminate_lease` get `leaseId`/`lease_id` from `REQUIRED_TOOL_ARGS` | source-verified | Pass except PTF-04 |
| Reachable | no state gate; opening lease exists; `decide_rent_renegotiation` requires a pending request | source-verified | Pass except PTF-04 |
| Executed | `renewLeasesOnNoticeDay` runs on day 185 from the Night lending sweep | source-verified | Pass |
| Effective | renewal updates rent/installments/notice year; a timely notice sets `terminated`; a termination does **not** end field use | source-verified | Fail (PTF-01) |
| Observable | lease deadlines appear in `observe-alerts`; `get_lease_status` exposes notice state | source-verified | Partial (PTF-17) |
| Settled/durable | terminated agreements stay in state; parcels and fields stay in state; rent stops | source-verified | Fail (PTF-01) |
| Repeatable | second term uses cleared notices; no stale notice blocks a later term | source-verified | Pass |

## PTF-01 (Critical) — a lease can end and the land stays, rent-free

**Claim.** Ending a lease (by `terminate_lease` or by a timely notice at day 185)
stops the rent obligation but never releases the leased parcel or the field
materialized for it. The land remains fully farmable for the rest of the run and
the parcel stays stuck in `tenure: 'leased'`, so it can never be re-leased, bought
or sold.

**Evidence.**

- `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`terminate_lease`,
  order 29.8) returns changes to `state.leases`, `state.programsState`,
  `state.scheduled` and `state.notices` only. It never touches `state.land.parcels`
  or `state.fields`.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` marks a timely
  noticed lease `terminated` but leaves parcels and fields untouched; it only
  updates `annualRentCents` on renewal.
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` skips every
  `agreement.terminated`, so no further rent posts.
- `src/farmbench/engine/lease-engine.ts#leaseRightsForTerm` computes
  `possessionThroughTerm = !agreement.terminated` and
  `continuesNextTerm = possessionThroughTerm && !timelyTermination` — the engine
  already models possession as ended, but no field-work gate consults it and the
  helper has no production caller (PTF-18).
- `src/farmbench/engine/state/invariants.ts#assertLand` checks only that an owned
  parcel has a market value and a leased parcel has no mortgage. It never
  requires a leased parcel to have an active lease.
- `create_lease` and `bid_on_land_auction` refuse a parcel already in
  `state.land.parcels` (`ALREADY_HELD`), and `sell_land` refuses leased tenure, so
  the stale parcel is unrecoverable.

**Economic path (source-derived).** On day 1, `create_lease` any catalog parcel
(no cash, credit or standing gate; PTF-06), then `terminate_lease` before the
Night. The day-1 and day-215 installments are both skipped, and the field stays
plantable for the season. Repeating across catalog parcels yields the whole
catalog rent-free. The same works after collecting a CRP payment: `crpRentalNight`
pays only while the lease is active, so terminate after the day-275 sweep. Even
the intended `give_lease_notice` exit leaves the tenant farming the field after
day 185 while the second installment is skipped.

**Fix.** Add an engine `releaseLeaseHoldings(state, agreement)` that removes the
leased `LandParcelState` row and the field materialized for the agreement (track
`fieldId` on `LeaseAgreement`), or starts a bounded possession window and
refuses all field work after it. Call it from `terminate_lease`, from the
termination branch of `renewLeasesOnNoticeDay`, and from lease expiry. Add an
invariant that a `tenure: 'leased'` parcel has an active lease. Keep rent accruing
through the possession end (prorated), not merely to the termination day.

**Regression scenarios.**

- Positive: lease a parcel, farm it, `terminate_lease`; the parcel leaves
  `land.parcels`, the field is no longer plantable, and the final rent is
  prorated or fully posted.
- Negative: terminating a grazing lease bound to an owned field must not delete
  the owned field or its crop; only the pasture assignment is released.
- Negative: a terminated lease with a stale notice cannot block a later term.

## PTF-12 (Medium) — there is no clean renewal path

`src/farmbench/engine/lease-engine.ts#leaseRenewalTerms` renews only when
`leaseRenewsAutomatically(noticeDay)` is true (no notice or a late one) and the
landlord score is ≥ 15. A **timely** notice makes `renews` false and the
termination branch runs: the tenant cannot use the notice to renew. A missed
notice renews with `MISSED_NOTICE_RENT_UPLIFT_PCT` = 5% added
(`renewLeasesOnNoticeDay`), so a tenant that wants to continue is charged a
compounding 5% every year (the renewed rent becomes the new base). With a
landlord score below 15 and no notice, neither branch runs: the agreement stays
active with the old rent (holdover), no renewal notice, and no field change.
There is no explicit `renew_lease` tool.

## PTF-11 (Medium, currently latent behind PTF-04) — self-dealt renegotiation

`request_rent_renegotiation` and `negotiate_lease` only *record* a pending
request; `decide_rent_renegotiation` is an agent tool that accepts it.
`src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState` prices the
offer with `renegotiateLeaseRent`, applies it through `withLeaseAnnualRent` and
raises landlord standing by +1. `lastRenegotiatedYearIndex`/`lastRenegotiatedDay`
are written by `withLeaseAnnualRent` but never read anywhere, so repeated
request/accept cycles in one year compound the discount (each accept can go to
0.9 × fair, and the new lower rent becomes the base). The rent is not re-clamped
to the published Story County band.

## PTF-04 (High) — the renegotiation decision cannot be expressed

`decide_rent_renegotiation` has no hand-written schema, no entry in
`REQUIRED_TOOL_ARGS`, and no per-tool fallback keys. Its provider schema is
therefore `action` plus `COMMON_TOOL_ARG_KEYS` (which contains `id`, so
`requestId` can be aliased, but not `decision`). Its dispatch schema is the
closed leases migration schema, and `decision`/`answer` are not in
`VALIDATION_ARG_KEYS` at all, so passing either is a `VALIDATION_ERROR`. The
handler resolves `decisionArg = stringArgAny(input,'decision','answer')`; it can
never be `accept` or `refuse`. Every pending request can only expire. That makes
the advertised renegotiation loop dead, and it is also what currently keeps
PTF-11 from being exploitable.

## PTF-17 (Low) — `noticeMissed` is true too early

`src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` sets `noticeMissed`
when `noticeFiledDay` is absent, without comparing the current day with the
term's day-185 deadline. On day 1 of a fresh lease it reports a missed notice,
and immediately after a renewal (which consumes the notice entries) it reports a
missed notice again even though the next deadline is a year away.
`upcomingRent[].unpaid` is likewise a static `day >= clock.day` rather than a
read of the settlement once keys.

## PTF-18 (Low) — possession helpers with no caller

`src/farmbench/engine/leases.ts#leaseRenews`,
`src/farmbench/engine/lease-engine.ts#leaseTermWindow`,
`#leaseNoticeSchedule`, `#leaseRightsForTerm` and `#leaseTerminatedByNotice` have
no production caller (the live renewal path uses `leaseRenewalTerms` →
`leaseRenewsAutomatically`). They are published API but not an implemented
possession loop.

## Lease-notice compliance row

`src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` lists
`lease_notice` due day 185 with zero daily penalty, zero cap and
`missedOutcome: 'lease_auto_renews'`. `give_lease_notice` writes no
`complianceFiledKey`, so the row is never satisfied, but the zero penalty means
`sweepComplianceFilings` takes the `penaltyCents <= 0` branch and applies no
reputation hit. The row is inert rather than harmful.

## Trace contract

| Required field | Result | Class |
| --- | --- | --- |
| Public tool/action and exact schema | `get_lease_status` (generated), `give_lease_notice`/`terminate_lease` (required `leaseId`), `request_rent_renegotiation` (generated), `decide_rent_renegotiation` (no schema; `decision` unexpressible), `negotiate_lease` (generated) | source-verified |
| Registration and availability predicate | `leasesToolEntries` 29.6–29.8, `landAuctionsToolEntries` 108/108.5, `communityToolEntries` 89; phase M/A/E or `*`; no state prerequisite | source-verified |
| Handler | the respective registry entries; `decideRentRenegotiationForState` | source-verified |
| Engine mutation | `renewLeasesOnNoticeDay`, `withLeaseAnnualRent`, `renegotiateLeaseRent`, `decideRentRenegotiationForState`, `expireRentRenegotiationsForState` | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `renewLeasesOnNoticeDay`; `leaseRentNight` → `expireRentRenegotiationsForState` | source-verified |
| Persisted state and invariants | `leases.agreements`, `land.parcels`, `programsState.applications`, `landAuctions.renegotiations`; unique lease and leased-parcel checks | source-verified |
| Observation/alert | `get_lease_status` notice fields; lease notice/renewal deadlines in `observe-alerts`; `LEASE_RENEWAL` notice | source-verified |
| Ledger/NAV settlement | rent installments; `withLeaseAnnualRent` changes `leaseRentLiability`; no release posting on termination | source-verified |
| Exact source symbol | `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | source-verified |

## Stage verdict

**Partially functional.** Notice, renewal and termination transitions run at day
185 and stale notices are cleared, but terminating a lease does not end
possession, renewal is only reachable through a missed notice, and the
renegotiation recovery path is unreachable through the public schema.

## Proposed regression scenarios (summary)

- Positive: a timely notice ends possession at renewal and releases the parcel/field, with prorated rent.
- Negative: terminating one lease leaves other parcels and owned fields untouched.
- Positive: a tenant can renew explicitly without the 5% missed-notice uplift.
- Negative: an expired renegotiation request cannot change rent.
- Positive: after renewal the status readout reports the next notice deadline, not a missed notice.
