# Verification

Evidence classes: `runtime-probed` (fixed seed 1, local engine/dispatcher, no live provider) and `source-verified` (current tree). Probe source: `probe-notice-dodging.seed1.ts`; raw JSON: `probe-notice-dodging.seed1.out`.

## Source symbol anchors

| Anchor | File present | Symbol exported | Notes |
|---|---|---|---|
| `src/farmbench/engine/lease-shared.ts#leaseNoticeRequiredDay` | yes | yes | returns `LEASE_NOTICE_DAY = 185` |
| `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` | yes | yes | `365 → 185`, `730 → 915` |
| `src/farmbench/engine/leases.ts#cropShareSettlementCents` | yes | yes | pure wrapper over engine split |
| `src/farmbench/engine/lease-engine.ts#settleDueCropShare` | yes | yes | Night settlement, engine gross |
| `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` | yes | yes | bounded offer |
| `src/farmbench/engine/reputation.ts#landlordReputationKey` | yes | yes | resolves to `landlord-hansen` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | publishes `deadlines` |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md#Leases` | yes |
| `lat.md/land-water.md#Reconsidered land enterprises` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/finance-night.md#Transfers and compliance` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Runtime probe summary (seed 1)

| Probe | Observed |
|---|---|
| A constants | `leaseNoticeRequiredDay=185`; `missedNoticeRecurrenceDay(365)=185`; `(730)=915` |
| A1 starting lease day 185 | `changed: false`; rent stays 108000c; no notices |
| A2 parcel-bound lease day 185, no notice | rent 108000 → 113400 (+5% `MISSED_NOTICE_RENT_UPLIFT_PCT`); installments [56700, 56700]; `noticeYearIndex=1`, `renewalYearIndex=1`; standing 50 → 51; NAV obligations 54000 → 56700, NAV total 22191700 → 22189400 |
| A3/A5 observation | day 150: `lease:…:notice` `daysUntil: 35`; day 186 after renewal: same row `daysUntil: -1`, `overdue: true`, `severity: high` (bug) |
| A4 late notice (day 186) | `OK`, `timely: false`, `noticeDay: 185`, `ignoredArgs: ["filedDay"]` |
| B0 dispatcher crop share | `VALIDATION_ERROR` `must NOT have additional properties`; normalized keys include injected `quantityKg` |
| B1 direct handler with `revenueCents: 1` | `OK`; engine revenue 46000c, price 460c/bu, landlord 23000c, tenant 23000c; `ignoredArgs` contains `revenueCents`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents` |
| B2 `settleDueCropShare` | cash +23000c, rent account 23000c, lot 1000 → 900 bu, `CROP_SHARE_SETTLED`; NAV total 22705700 → 22682700 |
| B3 fixed lease | `VALIDATION_ERROR`, `only crop_share and flex leases settle through shares` |
| B4 flex | caller `revenueCents` rejected as unsupported; engine flex uses posted `crop_sales` 40000c and posts annual-rent floor 108000c |
| C rent authority | request `OK`; quoted `ABOVE_FAIR`, 1,080,000 → 118800c; dispatcher decide `VALIDATION_ERROR`; engine decide `OK`, lease/parcel 118800c, installments [59400, 59400]; obligations 54000 → 59400; unauthorised request `UNAUTHORIZED_BINDING`; below floor `BELOW_FLOOR` → engine decide `NOT_ACCEPTABLE`, rent unchanged |
| C2 expired | engine decide `EXPIRED`, rent unchanged |
| D standing | key `landlord-hansen`; day-1 unpaid installment 50 → 46 (`lease rent late`), application key `lease:home_place_40:late:0:1`, accounts_payable 54000, NAV obligations 162000 (double-counts the day-1 installment) |
| E liability | pending 46,000c crop-share adds 0 to NAV obligations; blocked settlement → `CROP_SHARE_SETTLEMENT_BLOCKED`, schedule removed, accounts_payable 0, NAV obligations 0, while `upcomingObligationItems` had listed the 46,000c payable |

## Existing test corroboration

`bun test tests/unit/engine/land-auctions-rent-renegotiation.test.ts -t "updates both installments"` fails in the current tree: `invokeTool(session, 'decide_rent_renegotiation', …)` returns `VALIDATION_ERROR` instead of `OK`, matching probe C.
