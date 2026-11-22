# Stage 1 — Orientation (lease terms, rent dues, notice deadlines)

## Intended behavior

An agent opening a season must see every ticking clause before it can act: the lease's structure, annual rent and installment days, the termination-notice deadline, the renewal window, and which tool discharges each. The design puts dated payables in `Observation` and the payable wall, and lease terms in a first-class status tool: `lat.md/land-water#Leases` fixes terms, rent schedules and notices through `createLeaseAgreement` / `leaseInstallments` / `leaseNoticeRequiredDay`; `lat.md/finance#Obligations, tax, and bankruptcy` says the payable wall aggregates lease rent into a horizon-sorted wall visible every round; `lat.md/tools#Observations` says deadlines include state-backed lease dates on a 60-day horizon; `lat.md/tool-catalog#Money and risk` assigns leases to the money-and-risk tool group.

## What works now

- Seed 1 opens a genuine 40-acre tenant farm: one `home_place_40` lease, fixed structure, 900,000¢ annual rent, `[450000,450000]` installments, notice/renewal day 185 (`createLeaseAgreement`, `src/farmbench/engine/lease-engine.ts:50-82`; seeded in `src/farmbench/engine/scenario.ts:296-310`; P1).
- `get_lease_status` is exposed and returns structure, annual rent, installments, notice/renewal days, `noticeFiledDay` and a per-installment `upcomingRent` list (`src/farmbench/tools/registry/leases.ts:669-709`; P1). It correctly marks flex/crop-share installments `unpaid:false` because those structures do not post base rent (`leases.ts:690-698`).
- Rent dues are a dated payable: `get_upcoming_obligations` returns `lease-rent-<id>-<year>-<day>` items on days 1/215 and next-year day 1 (P1), and `buildObservation` promotes each `lease_rent` payable into a dated deadline with `enablingTool:'get_upcoming_obligations'` (`src/farmbench/engine/observe.ts:1722-1733`; P1).
- Notice and renewal deadlines are emitted for every non-terminated agreement at `lease.noticeDay` / `lease.renewalDay` (`src/farmbench/engine/observe.ts:1705-1721`; P7).
- Tool discovery is adequate for this stage: `get_lease_status`, `give_lease_notice`, `terminate_lease`, `create_lease`, `lease_pasture`, `settle_crop_share`, `request_rent_renegotiation`, `negotiate_lease` and `bid_on_land_auction` are all present in the registry.

## What is broken / missing now

1. **Phantom rent deadlines (F5, High).** `upcomingObligationItems` adds base-rent installments for **all** non-terminated agreements (`src/farmbench/engine/finance/obligations-night.ts:181-200`), while `payableLeaseInstallmentCents` returns 0 for `flex`/`crop_share` (`src/farmbench/engine/lease-engine.ts:216-226`) and NAV skips them (`src/farmbench/engine/scoring.ts:591-615`). Because `buildObservation` derives `lease_rent` deadlines from the same payable list, the agent is told about 1,620,000¢ (crop-share) and 1,200,000¢ (flex) installments that Night never charges (P6). Orientation overstates liabilities and may drive needless cash conservation.
2. **Notice/renewal deadlines have no enabling tool (F10, Low).** The two `push` calls pass `null` as `enablingTool` (`src/farmbench/engine/observe.ts:1707-1720`), so the deadline object includes `enablingTool:null` rather than a tool name. The agent sees "lease_notice due day 185" but must discover `give_lease_notice` on its own, unlike the `lease_rent` deadline which names `get_upcoming_obligations`.
3. **The seeded lease is invisible to renewal (F8, Low).** `scenario.ts:296-300` omits `parcelId`, and `renewLeasesOnNoticeDay` skips agreements without a `parcelId` when no notice is on file (`lease-engine.ts:1033-1037`). Orientation shows a notice day of 185 that, with no notice, produces no renewal event at all (P7).
4. **Structure is not part of the observation's lease view beyond `get_lease_status`.** `buildObservation` emits deadlines but no per-lease structure/tenure field; the agent must call `get_lease_status` to learn whether a lease is flex or crop-share. This is a minor extra round-trip, not a blocker.

## Exact fixes

- **F5:** in `upcomingObligationItems` (`obligations-night.ts:181-200`), skip agreements whose `(structure ?? 'fixed')` is `'flex'` or `'crop_share'`, mirroring `payableLeaseInstallmentCents` and `outstandingObligationsCents`; optionally emit one dated `crop_share_settlement` placeholder from `state.scheduled`. Add a seed-1 regression asserting no base-rent payable exists for those structures.
- **F10:** pass `'give_lease_notice'` and `'get_lease_status'` (or `'renew_lease'`) as the `enablingTool` argument in `observe.ts:1707-1720` instead of `null`.
- **F8:** pass `parcelId: lease.id` to `createLeaseAgreement` in `scenario.ts:296-300`; add a seed-1 day-185 probe that expects a `LEASE_RENEWAL` notice and a +365-day bump when no notice is filed.
- Extend the observation lease projection with `structure` and `tenure` so the status call is not mandatory for a first read (optional, Low).
