# Stage 4 — Rent and settlement

Intended behavior: rent must be a visible, dated payable and must settle to real, balanced ledger postings — never a no-op or notice-only result. `lat.md/finance#Obligations, tax, and bankruptcy` requires `get_upcoming_obligations` to aggregate lease rent into the payable wall (also visible in `Observation.cashFlow`); `lat.md/land-water#Leases` requires two-installment rent and crop-share settlement; `lat.md/enterprise-economics` and `lat.md/finance#Night settlement` fix the Night posting order.

## What works now (verified, seed 1)

- `leaseRentDueToday` returns the correct installment on days 1/215 (`src/farmbench/engine/lease-engine.ts:196-209`); `leaseInstallments` splits annual rent into two equal halves (`src/farmbench/engine/lease-shared.ts:11-19`).
- Night posting is real and guarded. `leaseRentNight` posts `rent` debit / `cash` credit on days 1/215 via `payableLeaseInstallmentCents`, which returns 0 for non-positive amounts and for `flex`/`crop_share` structures (P3/P4; `src/farmbench/engine/finance/obligations-night.ts:278-330`, `:291-294`; `src/farmbench/engine/lease-engine.ts:216-226`). The v2 zero-rent crash (N1) is fixed; creation-time validation also blocks it.
- 50/50 crop-share is live: `settle_crop_share` now defaults `landlordSharePct` to 0.5 (P3; `leases.ts:602`), and `cropShareSettlement` routes a 0.5 split through `cropShareFiftyFiftyCents` (P3; `src/farmbench/engine/lease-engine.ts:287-310`, `:293-306`; `src/farmbench/engine/parcel-transfers.ts:80-115`). Verified: 1,000 bu × 200¢ → 100,000¢ landlord / 100,000¢ tenant.
- `settleDueCropShare` settles scheduled share/flex items at Night with balanced postings: a crop-share delivery posts `cash` debit / `crop_sales` credit for gross revenue plus a `rent`/`cash` posting for the landlord share; a flex lease posts a single `Flex lease settlement` rent amount (P3/P4; `src/farmbench/engine/lease-engine.ts:871-1008`).
- Flex cycle scaling is live and reachable: `settle_crop_share {structure:'flex',commodityCycleIndex:1.2,flexSharePct:50}` → 1,760,000¢ landlord (1,600,000 × [1 + 0.2×0.5]) posted at Night (P4; `leases.ts:516-591`; `lease-engine.ts:332-370`).
- Grazing/AUM rent persists and posts: `lease_pasture` AUM lease yields a 500,000¢ agreement with `[250000,250000]` installments (P2), charged by `leaseRentNight` as a fixed-style grazing lease (`payableLeaseInstallmentCents` only excludes flex/crop_share).
- Rent is a visible dated payable and deadline (P1; `obligations-night.ts:181-200`; `src/farmbench/engine/observe.ts:1722-1733`).

## Broken / missing now

- **NEW-1:** `upcomingObligationItems` lists base-rent payables for flex and crop-share leases that Night never charges (P6; `obligations-night.ts:181-200`). With a `crop_share` lease (800,000¢ installments) and a `flex` lease (2,240,000¢ installments) created, `get_upcoming_obligations` shows those base lines for days 1, 215 and next-year day 1, while `leaseRentNight` skips them. The payable wall, cash-flow projection and `lease_rent` deadlines therefore overstate tenant liabilities.
- **NEW-3:** `settle_crop_share` accepts any existing `leaseId` and a caller-supplied `structure` (default `'crop_share'`) without checking the agreement's `structure` (P3; `leases.ts:493-514`). Scheduling a share against the seeded **fixed** lease posts both the 450,000¢ base rent and the 100,000¢ landlord share — a self-inflicted double charge if the agent misuses the tool. The intended flow (create a `crop_share` lease first, then settle) is correct.
- **NEW-2:** trigger-revenue flex args are handler-valid but schema-rejected (P8), so only cycle-scaled flex settlement is reachable through the public tool surface.

## Exact fixes

- NEW-1: gate lease-payable emission in `upcomingObligationItems` (`obligations-night.ts:181-200`) on `(agreement.structure ?? 'fixed')` not being `'flex'`/`'crop_share'`, matching `leaseRentNight`/NAV; optionally emit a single dated share-settlement line from `state.scheduled`. Add a test asserting no base-rent payable exists for a flex/crop-share lease.
- NEW-3: in `settle_crop_share` (`leases.ts:493-514`), after resolving `agreement`, reject with `VALIDATION_ERROR` unless `structure` matches `(agreement.structure ?? 'fixed')` and that structure is `'crop_share'` or `'flex'`; derive the share from the agreement rather than trusting a free-form `structure` arg.
- NEW-2: expose `triggerCents`/`bonusSharePct` in the dispatcher schema (see Stage 2 fix) so the trigger-flex formula is reachable.
- Keep guards in `leaseRentNight` (`obligations-night.ts:292-294`) and `payableLeaseInstallmentCents` (`lease-engine.ts:221-225`) so zero/legacy rent never produces an invalid ledger posting.
