# Stage 4 — Leasing

## Verdict

**Functional** (source-verified, current tree 2026-12-31; the pre-remediation
2026-12-28 verdict was "Partially functional", preserved below for provenance). Fixed, flex, crop-share and grazing
lease creation; share settlement; notices, renewals, Night rent and missed-notice
recovery are wired. Two defects break the effectiveness/settlement gate:
`terminate_lease` leaves the leased field plantable after rent stops (LAND-03),
and rent renegotiation is self-approved with no per-year cap (LAND-02). The
renegotiation surface is also registered twice (LAND-01).

## Evidence matrix

| Gate | Tool / action | Registration & schema | Availability | Handler → engine mutation | Night caller | Persisted / invariant | Observation / ledger | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Create lease | `create_lease` (`leases`, order 28) | `leases.ts`; ignores caller per-acre rent (uses `catalogLeaseRentPerAcreCents`) | owner-binding (`hasLeaseBindingAuthority`); parcel must be unheld | `createLeaseAgreement`, `nextFieldId`; appends agreement, leased parcel, field | `leaseRentNight` | `leases.agreements`, `land.parcels`, `fields`; unique ids | OK + fieldId | `createLeaseAgreement` | source-verified |
| Pasture / grazing | `lease_pasture` (`leases`, order 29.3) | `clampLeaseRentPerAcreCents`, `clampGrazingRatePerAumCents` | needs acres or AUM; bound field capacity cap | `grazingLeaseCents` | `leaseRentNight` | grazing agreement | `CAPACITY_EXCEEDED` | `grazingLeaseCents` | source-verified |
| Status | `get_lease_status` (`leases`, order 29.6) | read-only | always | reads agreements, `leaseNoticeRequiredDay`, `leaseRenews` | — | — | notice day, renewal state | `leaseNoticeRequiredDay` | source-verified |
| Share settlement | `settle_crop_share` (`leases`, order 29.5) | `structure:'crop_share'` / `'flex'` | active share lease | `cropShareFiftyFiftyCents`, `flexLeaseRentWithTriggerCents`, `settleDueCropShare` | `settlementSweepsNight` (crop share) | landlord/tenant split, inventory lot | ledger `crop_sales`/`rent` | `settleDueCropShare` | source-verified |
| Notice | `give_lease_notice` (`leases`, order 29.7) | accepts `leaseId`, notice day | active lease | records `lease_notice:<id>:<year>` | `renewLeasesOnNoticeDay` (day 185) | notice marker; timely if `<= noticeDay` (185) | `LEASE_NOTICE_GIVEN` | `leaseNoticeRequiredDay` | source-verified |
| Early termination | `terminate_lease` (`leases`, order 29.8) | phase `M/A/E` | active lease | sets `terminated:true`, filters scheduled items | skips terminated lease in `leaseRentNight` | **leaves parcel + field in state** | `LEASE_TERMINATED` notice; advisory settlement | `terminate_lease` | source-verified |
| Renegotiate (dup) | `negotiate_lease` (`community`, order 89) | owner-binding | active lease | pushes pending `RENEG-COMMUNITY-*` request | `expireRentRenegotiationsForState` | `landAuctions.renegotiations` | pending request | `renegotiateLeaseRent` | source-verified |
| Renegotiate | `request_rent_renegotiation` (`leases`, order 108) | phase `M/A/E` | active lease | pushes pending request via `renegotiateLeaseRent` | same expiry sweep | same array | `BELOW_FLOOR` etc. | `renegotiateLeaseRent` | source-verified |
| Decide | `decide_rent_renegotiation` (`leases`, order 108.5) | agent-callable | pending request | `decideRentRenegotiationForState` → `withLeaseAnnualRent` | — | changes `annualRentCents`, `installments`, `lastRenegotiated*` | reputation ± | `decideRentRenegotiationForState` | source-verified |
| Night rent | — | — | day 1 / 215 | `payableLeaseInstallmentCents` | `leaseRentNight` | once-key per lease/day; shortfall → uncovered obligation | ledger `rent`/`cash`; late −4 standing | `leaseRentNight` | source-verified |
| Renewal | — | — | day 185 | `leaseRenews`/`leaseRenewsAutomatically` | `settlementSweepsNight` | missed notice adds 5% uplift (`MISSED_NOTICE_RENT_UPLIFT_PCT`) | renewal notice | `missedNoticeRecurrenceDay` | source-verified |

## Trace

- **Structures**: `LEASE_STRUCTURES` admits fixed/flex/crop_share; `lease_pasture`
  records grazing. `payableLeaseInstallmentCents` returns 0 for flex/crop-share so
  those settle only through the share path — no double charge.
- **Share terms**: `flexLeaseRentWithTriggerCents` floors the landlord at the
  annual rent and triggers on the yield/price trigger; `cropShareFiftyFiftyCents`
  is the 50/50 split. `settleDueCropShare` reserves/sells the landlord lot through
  `sellSpotLot`, so the tenant cannot pick the landlord's price.
- **Notices**: `leaseNoticeRequiredDay()` returns 185; `missedNoticeRecurrenceDay`
  is `termEndDay <= 365 ? 185 : termEndDay + 185`. `leaseRenews(null|late)` is
  true; `settlementSweepsNight` renews with a 5% uplift.
- **Night rent**: `leaseRentNight` runs before `machineryLeaseNight` /
  `propertyTaxNight` in `createFinanceSystem`; one installment per lease and due
  day via `settlement:lease-rent:...` once-key; late installment docks the
  resolved landlord 4 standing points and records an uncovered obligation.
- **Auction leases**: the `bid_on_land_auction` handler books the first installment
  at settlement (one-time key) because days 250–265 are after both installment days.
- **Share settlement**: `settlementSweepsNight` processes flex/crop-share due
  settlements; a missing crop share is never silently dropped.

## Findings

- **LAND-02 (High)** — `decide_rent_renegotiation` is an ordinary agent tool that
  calls `decideRentRenegotiationForState` with only a lease/standing read; the same
  agent can issue `request_rent_renegotiation` and then immediately accept it.
  `renegotiateLeaseRent` sets `fair = currentRent * cycle * (1 + (50-score)/1000)`
  and floor `0.9 * fair`; `withLeaseAnnualRent` writes the new rent and
  `lastRenegotiatedYearIndex`, but **nothing reads `lastRenegotiatedYearIndex`** and
  there is no per-year cap. Repeating request → accept ratchets rent by ~10% per
  call toward zero and each acceptance adds +1 landlord standing. Source-derived
  arithmetic proves the decay is unbounded inside one season.
- **LAND-03 (High)** — `terminate_lease` marks the agreement terminated and removes
  its scheduled rent items, but does not remove the leased `land.parcels` entry or
  the linked `fields` entry. `assertStateInvariants` has no rule requiring a
  leased parcel/field to have a live lease, and `plant_field` has no tenure gate.
  A farmer can terminate the opening 40-acre lease on day 2 and keep farming it
  rent-free for the season (and, after an auction rent win, keep the auctioned
  acres too).
- **LAND-01 (Low)** — two separate tools (`negotiate_lease` in `community.ts`
  order 89 and `request_rent_renegotiation` in `land-auctions.ts` order 108)
  produce the same pending renegotiation and both are decided by the single
  `decide_rent_renegotiation` tool. The duplicate surface is confusing and doubles
  the entry point to LAND-02.
- Runtime probe: not performed.

> Implementation status (2026-12-31): every finding raised in this stage is remediated and verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
