# Stage 4 — Rent and settlement (installments, crop share, flex, grazing)

This stage asks whether rent is genuinely settled (real state mutation/ledger posting, not a notice-only result) and whether due amounts are visible in the payable wall. Design intent is in `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/finance-night.md#Tax and obligations`, and `lat.md/land-water.md#Leases`.

## Intended behavior (lat.md)

- `leaseRentDueToday` and `cropShareSettlement` settle rent; `leaseInstallments` splits rent into two payments; `cropShareSettlementCents` divides gross by the landlord share; flex and improvement compensation adjust rent (`lat.md/land-water.md#Leases`; `src/farmbench/engine/lease-engine.ts#leaseRentDueToday`, `#cropShareSettlement`, `src/farmbench/engine/lease-shared.ts#leaseInstallments`).
- Night finance runs `leaseRentNight` (pays landlords) in fixed order (`lat.md/finance-night.md#Tax and obligations`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`).
- `get_upcoming_obligations` and `Observation.cashFlow` expose the payable wall (`lat.md/finance.md#Obligations, tax, and bankruptcy`).

## What works now (verified)

- **Two-installment cash rent is real and visible.** P1/P2: the seeded lease is 900,000¢ split into 450,000¢ installments due days 1 and 215; the day-1 installment appears in `get_upcoming_obligations`. `upcomingObligationItems` pushes `lease-rent-<id>-<year>-<day>` items for current and next year from `LEASE_RENT_DAYS=[1,215]` (`src/farmbench/engine/finance/obligations-night.ts:180-199`), and `leaseRentNight` posts `rent` debit / `cash` credit on those days (`obligations-night.ts:277-327`).
- **Crop-share settlement posts real money.** P4: `settle_crop_share {leaseId:'home_place_40',bushels:1000,priceCentsPerUnit:2000}` scheduled a settlement; after one night the ledger held `Crop-share delivery home_place_40: 1000bu x share` (cash debit 2,000,000¢ / crop_sales credit) and `Crop-share landlord home_place_40` (rent debit / cash credit), plus a `CROP_SHARE_SETTLED` notice (`src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `:798-935`; notice id `NOTICE-CROP-SHARE-<item.id>` at `:924`).
- **Flex settlement is mechanically functional.** `settle_crop_share {structure:'flex'}` schedules a settlement from `leaseStructureSettlement` cycle scaling (`src/farmbench/tools/registry/leases.ts:385-443`; `src/farmbench/engine/lease-engine.ts:288-297`).
- **`leaseRentDueToday` computes the right day amounts** (`src/farmbench/engine/lease-engine.ts:169-182`), and `splitLeaseRent` keeps the two-installment contract (`:63-77`).

## What is broken or missing now

- **Flex/crop-share leases are double-charged (still open F4).** `leaseRentNight` charges the base installments of **all** non-terminated agreements regardless of structure (`obligations-night.ts:277-327`), while `settleDueCropShare` posts an additional landlord share (`src/farmbench/engine/lease-engine.ts:865-906`). Because `LeaseAgreement` has no `structure` field (`lease-engine.ts:11-27`), there is no way to suppress base installments for a share/flex lease. P4 confirmed both postings in one night: `rent 450,000` (base) and `rent 500,000` (share) — a direct path to losses.
- **"50/50" is not the default (still open F5).** The tool defaults `landlordSharePct` to **0.25** (`src/farmbench/tools/registry/leases.ts:454`); P4 confirmed a 500,000¢ landlord share on 2,000,000¢ revenue. The 50/50 constant/helper is dead code (`src/farmbench/engine/parcel-transfers.ts:16`, `:80-115`). The land-water doc's "50/50 crop-share" claim does not match the shipped default.
- **Crop-share revenue is caller-supplied, not harvested (still open F5).** `settle_crop_share` takes `bushels` and `priceCentsPerUnit` from the agent (`registry/leases.ts:444-473`) and Night settles that number independently of any harvest record or planted field. `inputCostCents` is stored in `funds[cropshare_<id>_inputCents]` and passed to `cropShareSettlement`, but only `landlordCents` is used in the posting — the tenant-side/input-cost effect is discarded (`lease-engine.ts:858-862`, `:865-906`).
- **Dead flex-trigger model (still open F5).** The documented trigger formula `base + max(0, revenue − trigger) × bonus%` (`src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `:53-77`) has no callers; the live model is cycle-scaling. No code connects flex rent to actual bushel revenue.
- **AUM grazing rent is zero in state and now crashes (still open F2 + N1).** `installments:[0,0]`, so `upcomingObligationItems` drops it and `leaseRentNight` throws a zero-amount ledger error (Stage 2 P3).
- **Unpaid future rent is absent from NAV (still open F6).** `outstandingObligationsCents` ignores rent derived from agreements (`src/farmbench/engine/scoring.ts:495-507`); the new `remainingContractedLeaseRentCents` helper (`lease-engine.ts:188-206`) is not wired in.
- **Rent is still not an individual deadline (partially fixed F7).** Notice/renewal deadlines were added, but rent installments never enter `Observation.deadlines` (`src/farmbench/engine/observe.ts:714-730`); they remain in `get_upcoming_obligations` and aggregate `cashFlow`.

## Exact fixes

- **F4:** add `structure:'fixed'|'flex'|'crop_share'|'grazing'` to `LeaseAgreement` (`lease-engine.ts:11-27`), set it in `create_lease`, `lease_pasture`, `settle_crop_share` and auction wins, and make `leaseRentNight` (`obligations-night.ts:277-327`) charge installments only when `structure === 'fixed'` (grazing from `annualRentCents`); leave flex/crop-share to `settleDueCropShare`.
- **F5:** default `landlordSharePct` to 0.5 (`registry/leases.ts:454`); derive `bushels`/`price` from a harvest or inventory record (or validate against `harvestToInventory`) instead of caller input; apply `inputCostCents` in settlement; call one canonical per-structure formula from both tool and Night; delete or export-and-test the dead helpers.
- **F2/N1:** persist AUM rent as a real `annualRentCents` and skip zero-amount postings in `leaseRentNight`.
- **F6:** include remaining contracted rent in `outstandingObligationsCents` via `remainingContractedLeaseRentCents`.
- **F7:** emit dated `lease_rent` deadlines in `buildObservation`.

See `findings-and-fixes.md` F2, F4, F5, F6, N1. The core fixed-cash rent settlement mechanic works; the tenancy-form variety is where it breaks.
