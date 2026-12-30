# Stage 3 — Lease terms and renewal

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `create_lease` (28), `settle_negotiated_lease` (28.5), `get_lease_status` (29.6), `give_lease_notice` (29.7), `terminate_lease` (29.8), `settle_crop_share` (29.5), `lease_pasture` (29.3), `request_rent_renegotiation` (108), `decide_rent_renegotiation` (108.5) |
| Reachable | pass (write) | `create_lease` requires binding authority via `managerId`; `create_lease` for `hill_quarter_160` fails `ALREADY_HELD` if the parcel is owned |
| Executed | source-verified only | `createLeaseAgreement` builds the agreement; `leaseRentNight` (Night) pays installments; `renewLeasesOnNoticeDay` (Night) renews on day 185 |
| Effective | pass (with caveat) | rent installments settle via `leaseRentDueToday`; flex/crop-share settle via scheduled Night item; notice day is 185 |
| Observable & recoverable | pass | `get_lease_status` exposes structure, rent, installments, notice/renewal days, `noticeMissed`, pending settlements; `observation.deadlines` pushes lease notice/renewal; refusal codes named |
| Settled & durable | **finding F2** | termination marks the agreement terminated but leaves the parcel/field in state; see below |
| Repeatable & economical | partially | renewal runs each year; terminated leases cannot be re-acquired via `create_lease`/`buy_land` (F2) |

## Evidence matrix

| Step | Public tool/action | Schema / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Create lease | `create_lease` | `parcelId`/`parcel_id`, `acres`, `structure`, `landlordId`/`landlord_id`, `leaseId`; phase M/A/E | `leases.ts#create_lease` | `createLeaseAgreement`; writes lease + leased parcel + field | — | agreement with `noticeDay: 185`, `renewalDay: 185`, two installments | result returns lease + `fieldId` | no posting at creation; Night pays rent | `leases.ts:541-686`, `lease-engine.ts#createLeaseAgreement` | source-verified |
| Terms constants | — | — | — | `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]`, `LEASE_TERM_LENGTH_DAYS = 365` | — | — | exposed via `get_lease_status` | — | `engine/lease-engine.ts:41-44`, `engine/lease-shared.ts:10` | source-verified |
| Rent settlement | auto (Night) | — | `obligations-night.ts#leaseRentNight` | `leaseRentDueToday` on days 1 and 215; `splitLeaseRent` splits odd totals | `finance-system.ts` → `obligations-night.ts` | ledger + `finance.cashCents`; late installment docks landlord standing 4 points | `get_upcoming_obligations` / `observation.cashFlow` includes lease rent | `rent` debit / `cash` credit; uncovered share via `postUncoveredObligation` | `engine/finance/obligations-night.ts`, `lease-engine.ts#leaseRentDueToday` | source-verified |
| Renew / terminate on notice day | auto (Night) | — | `renewLeasesOnNoticeDay` | at `clock.day === 185`: no notice → renew at 1.05× (`MISSED_NOTICE_RENT_UPLIFT_PCT = 5`) and update parcel `annualRentCents`; timely notice → `terminated: true` | `finance/lending-night.ts:178` | notices `LEASE_RENEWAL`; `lease_notice:` markers cleared | message names `request_rent_renegotiation` after a missed notice | no direct posting | `lease-engine.ts:1615-1750`, `lease-shared.ts#missedNoticeRecurrenceDay` | source-verified |
| Give notice | `give_lease_notice` | `leaseId`/`lease_id`; phase M/A/E | `leases.ts#give_lease_notice` | stores `lease_notice:<id>:<day>:<year>` marker and emits `LEASE_NOTICE_GIVEN` | — | marker read by `renewLeasesOnNoticeDay` | result `timely` flag | none | `leases.ts:2294-2360` | source-verified |
| Renegotiation request/decide | `request_rent_renegotiation`, `decide_rent_renegotiation` | lease/request ids; decision `accept|refuse`; binding authority required | `land-auctions.ts` handlers | `renegotiateLeaseRent`; pending request with 14-day deadline; acceptance writes annual rent, installments and parcel rent | `expireRentRenegotiationsForState` called from `obligations-night.ts:401` and `financial-lifecycle.ts:354` | `landAuctions.renegotiations`; `expired` transition is live | pending/expired status visible through `get_land_auctions` and observation deadlines | new rent applied to next installments | `land-auctions.ts:820-1005`, `lease-engine.ts:1031-1140, 1842-1990` | source-verified |
| Flex / crop-share | `settle_crop_share` | lease id, lot/qty for crop-share; flex path reads state | `leases.ts#settle_crop_share` | schedules `crop_share_settlement`; reserves bushels; Night `settleDueCropShare` releases and posts; `cropShareSettlementCents` and `leaseStructureSettlement` are called | `lending-night.ts:177` | scheduled items, `cropshare_*` funds, reservation released | `get_lease_status` publishes pending settlements | landlord/tenant split posted through `crop_sales`/rent | `leases.ts:1919-2225`, `lease-engine.ts:1192-1440` | source-verified |
| Termination detail | `terminate_lease` | `leaseId`/`lease_id`; phase M/A/E | `leases.ts#terminate_lease` | marks agreement `terminated`; does **not** remove parcel/field | — | agreement state only | notice `LEASE_TERMINATED` | stops future rent | `leases.ts:2361-2448` | source-verified |

## Findings

- **F2 (High)** — Neither `lease-engine.ts#renewLeasesOnNoticeDay` nor `leases.ts#terminate_lease` removes the leased parcel from `state.land.parcels` or its field from `state.fields`. After a timely notice is actioned (or an immediate termination), the agreement is terminated but the ground remains usable with no rent; `create_lease` returns `ALREADY_HELD` because the parcel record still exists, and `buy_land` rejects it because it is held and not a `starting_lease` buyout. Paddock/pasture release is not handled either. Fix and regression in `findings-and-fixes.md`.
- Missed notice is **not** silent renewal: `renewLeasesOnNoticeDay` applies a 5% rent uplift, emits a notice that names `request_rent_renegotiation`, and sets `renewalDay` via `missedNoticeRecurrenceDay`. The 14-day renegotiation window is enforced on both the decision path and the Night sweep.
- Term-scoped notices are respected: the day-185 sweep consumes `lease_notice:` markers it acted on, and `terminate_lease` clears them, so a stale notice cannot end a later term.
- `leaseEarlyTerminationCents` and `leaseImprovementCompensationCents` appear only in the `terminate_lease` `settlementAdvisory` block (`note: published advisory settlement values; no cash posts until an enabling tool settles the notice`) — consistent with the source-current note and not a finding.
- `leaseIdentityConflict` rejects duplicate lease ids and a second active lease on the same parcel, and `nextLeaseSequenceId` allocates from the highest persisted suffix.

## Stage verdict

**Partially functional** — lease creation, installments, notice/renewal/renegotiation and crop-share/flex settlement are wired; termination fails to release the parcel/field (F2). No dispatcher execution was performed.

