# Stage 3 — Lease terms and renewal

**Verdict: Fully functional.** Lease creation, installments, flex/crop-share/structure settlement, notice-day renewal, missed-notice rollover and rent renegotiation all have live Night/tool callers and non-destructive failure paths. Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Tool / action | Registration | Handler → mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `create_lease`, `bid_on_land_auction` (rent/renewal), `settle_crop_share`, `get_lease_status`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `terminate_lease` | `leases.ts` / `land-auctions.ts` orders 380/107/1586/1894/108/108.5/2028; domains `leases`, phase `M/A/E` (status `*`) | — | — | — | — | `leases.ts:380,1586,1894,2028`; `land-auctions.ts:295–671,672–` | source-verified |
| Reachable | create/lease binding | `leaseIdentityConflict` rejects duplicate lease id and second active lease on same parcel/field; `nextLeaseSequenceId` from highest persisted suffix; `hasLeaseBindingAuthority` for repricing | — | identity gate protects invariant sweep | `UNAUTHORIZED_BINDING` with `assign_report` | — | `lease-engine.ts:186,219`; `land-auctions.ts:496–512,681–696` | source-verified |
| Executed | installments | Night | `leaseRentNight` pays on days **1 and 215**; `expireRentRenegotiationsForState` runs first; each lease+day has a stable once key; shortfall → `postUncoveredObligation` + one-time −4 landlord standing | agreement/term persisted; `LEASE_INSTALLMENT_DAYS=[1,215]` | late-installment application key; uncovered-obligation marker carries installment day | `rent` debit / `cash` credit; shortfall to payable | `lease-engine.ts:41`; `obligations-night.ts:393–482` | source-verified |
| Executed | renewal / rollover | Night `settlementSweepsNight` | `renewLeasesOnNoticeDay` fires on day **185** (`leaseNoticeRequiredDay()`), consumes term-scoped notices, renews with landlord-standing discount; missed notice → +`MISSED_NOTICE_RENT_UPLIFT_PCT` and a `LEASE_RENEWAL` notice naming `request_rent_renegotiation`; stale notice cannot end a later term | `noticeYearIndex/renewalYearIndex`, `noticeDay`, `renewalDay = missedNoticeRecurrenceDay(365)` | actionable renewal notice | rent repriced on parcel | `lease-engine.ts:1583–1702`; `lease-shared.ts:12,21,26`; `lending-night.ts:130–131` | source-verified |
| Executed | flex / crop-share / structure | `settle_crop_share` tool + Night | `flexLeaseRentCents` scales flex rent; `cropShareSettlementCents` splits delivered-lot revenue 50/50; `leaseStructureSettlement` mirrors flex/crop-share branches; `settleDueCropShare` releases the reserved lot and reports shortfall | scheduled crop-share item with `inventoryLotId`, reserved lot | `get_lease_status` publishes pending settlements with quoted landlord cents | cash/rent posting, once | `lease-engine.ts:624,557,1160,1227,1442,1487`; `leases.ts:1843–1864`; `engine/leases.ts:30` | source-verified |
| Executed | renegotiation | tool 108 / 108.5 + Night expiry | `request_rent_renegotiation` stores `pending` with 14-day deadline (`RENT_RENEGOTIATION_EXPIRY_DAYS`); `renegotiateLeaseRent` (called at `land-auctions.ts:727`) applies accepted terms to both installments and parcel rent; `expireRentRenegotiations` transitions pending → expired | request state persisted; expired request refused at decision time | deadline + enabling tool | rent repriced | `lease-engine.ts:999,1810,1861,1948`; `obligations-night.ts:401`; `land-auctions.ts:727` | source-verified |
| Effective | missed notice is a real deadline loss | — | day-185 renewal applies uplift and only timely notice suppresses it; a stale or absent notice cannot excuse the term | rent increases, standing delta | notice names the renegotiation tool | — | `lease-engine.ts:1630–1699` | source-verified |
| Observable | status | `get_lease_status` | — | — | pending crop-share/flex settlements with id, structure, due day, reserved lot, quantity, quoted landlord cents; advisory early-termination/improvement quotes labelled "no cash posts" | none (quotes) | `leases.ts:1894–2112` | source-verified |
| Recoverable | refusal paths | — | conflict/unauthorized/expired/insufficient-cash rejections return unchanged state | — | specific codes + enabling tools | none | `leases.ts:684–696`; `lease-engine.ts:186,1810` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `createLeaseAgreement` builds the agreement; term length 365, start 1, end 365 | `lease-engine.ts:236,346–352` | source-verified | Pass |
| `LEASE_NOTICE_DAY = 185` | `lease-shared.ts:12` | source-verified | Pass |
| `LEASE_INSTALLMENT_DAYS = [1,215]` and `leaseRentDueToday` pays then | `lease-engine.ts:41,421`; `obligations-night.ts:407` | source-verified | Pass |
| `splitLeaseRent` splits rent into two payments | `lease-engine.ts:306` | source-verified | Pass |
| `flexLeaseRentCents` live | `lease-engine.ts:624` (used by `leaseStructureSettlement:1227`) | source-verified | Pass |
| `cropShareSettlement` / `settleDueCropShare` live | `lease-engine.ts:1160`; `leases.ts:1843`; `lending-night.ts:130` | source-verified | Pass |
| `leaseStructureSettlement` live | `lease-engine.ts:557,1227,1487,1853`; `leases.ts:1689` | source-verified | Pass |
| `renewLeasesOnNoticeDay` runs at the right day (185) | `lease-engine.ts:1583–1588`; `lease-shared.ts:21`; `lending-night.ts:131` | source-verified | Pass |
| Missed notice = real deadline loss with actionable `request_rent_renegotiation` (14-day expiry) path, not silent renewal | `lease-engine.ts:1630–1699,1810,1861`; `land-auctions.ts:727` | source-verified | Pass |
| `pay_off_lien`/`release_lien` available for sale gating (stage 11) | `finance-credit.ts:898,998` | source-verified | Pass |

## Findings

- None in this stage. The prompt's source-current note (renegotiation pending/expiry, `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` live) is confirmed, not re-reported as dead/advisory.

## Resolved since prior audit

- Formerly dead land-rights/crop-share/lease helpers now have production callers: `cropShareSettlementCents` is consumed by `settle_crop_share` (`leases.ts:1843`); termination/improvement quotes are advisory-only as documented (`leases.ts:2085–2112`).
- Notice clearing is term-scoped and a second active lease on the same parcel is refused — earlier "stale notice bricks invariant" risk is closed.
