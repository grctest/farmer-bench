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

## Post-implementation verification (2026-12-31)

Commands run against the fixed tree (narrow, touched-files scope only):

| Command | Result |
|---|---|
| `bun prompt_results/testing-readiness/notice-dodging-tenant-farmer/probe-notice-dodging.seed1.ts > probe-notice-dodging.postfix.out` | exit 0; A1 initial lease rollover `changed: true`, rent `108000 → 113400`, `LEASE_RENEWAL`; A3 day-186 deadline `dueYearIndex: 1`, `daysUntil: 364`; C dispatcher decide `OK`, rent `118800`; D `navObligations: 108000` (was 162000); E NAV obligations `23000` with schedule, `accounts_payable: 23000` after `CROP_SHARE_SETTLEMENT_BLOCKED` |
| `bun test tests/unit/engine/notice-dodging-tenant-farmer.test.ts` | 5 pass, 0 fail (F2 dispatch quantity/quantityKg; F3/F5 rollout+deadline; F4/F7 blocked payable+standing; F4/F7 shortfall payable+standing; F6 no double count) |
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts` | 15 pass, 0 fail (FC-1 decide_rent_renegotiation dispatcher, FC-2 settle_crop_share quantity alias, FC-7 starting lease renewal, FL-5 payable wall) |
| `bun test tests/unit/engine/land-auctions-rent-renegotiation.test.ts -t "updates both installments"` | 1 pass, 0 fail (F1 regression) |
| `bun test tests/unit/engine/enh-night-exactly-once.test.ts` | 7 pass, 0 fail (rent installment once-key behaviour) |
| `bunx biome check <touched files>` | 0 errors in touched source files; 2 pre-existing noNonNullAssertion warnings in the test fixture |

## Final verification pass (2026-12-31, after F1 inputSchema + F9 filedDay fixes)

| Command | Result |
|---|---|
| `bun prompt_results/testing-readiness/notice-dodging-tenant-farmer/probe-notice-dodging.seed1.ts > probe-notice-dodging.seed1.after.out` | exit 0; A1 `changed: true` / 113400c / `LEASE_RENEWAL`; A3 day-186 `dueYearIndex: 1`, `daysUntil: 364`; A4 late notice `OK`, `timely: false`, `ignoredArgs: ["filedDay"]`; C dispatcher decide `OK`, unauthorised request `UNAUTHORIZED_BINDING`; D `navObligations: 108000`; E pending crop-share obligations `23000`, blocked settlement `accounts_payable: 23000` |
| `bun test tests/unit/engine/notice-dodging-tenant-farmer.test.ts` | 7 pass, 0 fail (30 expect calls; includes new F1 managerId/decide test and F3 late-notice test) |
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts` | 15 pass, 0 fail |
| `bun test tests/lease-settlement.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/land-auctions-rent-renegotiation.test.ts` | 6 pass, 5 fail; the in-scope "rent renegotiation tool updates both installments and the parcel rent" passes; the 5 failures are catalog-auction / ARC-PLC / calibration-release-gate tests unrelated to this report |
| `bun test tests/unit/tools/registry-contract-parity.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/argument-schema-fuzz-readiness.test.ts` | 9 pass, 0 fail |
| `bunx biome check src/farmbench/tools/input-schema-fallbacks.ts src/farmbench/tools/registry/land-auctions.ts tests/unit/engine/notice-dodging-tenant-farmer.test.ts` | 0 errors; 2 pre-existing noNonNullAssertion warnings in the test fixture |

Note: the full `probe-notice-dodging.seed1.ts` script still carries one stale argument pattern from the audit run: its crop-share sub-case passes `revenueCents` (rejected by the unsupported-argument policy) and its direct-handler lot has no lease-attributed field (`LOT_NOT_FROM_LEASE`). Those probe sub-cases are not claimed as evidence; the dispatcher and engine behaviours they targeted are covered by the regression tests above and by `probe-notice-dodging.seed1.after.out`. (`filedDay` on `give_lease_notice` is now accepted again — F9.)

Known unrelated failures in the tree outside this report's scope (not introduced by these changes): `tests/unit/engine/coop-lease-night.test.ts` crop-share lot fixture lacks a field id (`LOT_NOT_FROM_LEASE`), `tests/unit/engine/enh-slice-16.test.ts` land-auction bid and `tests/unit/engine/land-auctions-rent-renegotiation.test.ts` calibration release gate.
