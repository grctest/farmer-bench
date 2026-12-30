# Stage 12 — Economics, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day run through rent, clawbacks, crop-share settlement and standing
effects into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; repeat a second lease
cycle; prove guard paths fail safely. Report technical support and economic viability separately.

> **No fixed-seed 365-day run was executed.** The prompt forbids running `bun test` / the check
> chain and a dispatcher probe requires explicit operator authorization that was not given.
> Everything below is source-derived arithmetic and invariant inspection — **not** runtime success.

## Source-derived economic walk (illustrative)

Fixed-seed example shape (no actual run):
1. Opening lease: `landlord-hansen`, `annualRentCents = annual_rent_cents_per_acre × acres ×
   STARTING_LEASE_ANNUAL_RENT_FACTOR` (exact value in catalog), two installments (1, 215).
2. Day 1: `leaseRentNight` posts `rent` debit / `cash` credit, once key
   `settlement:lease-rent:<leaseId>:<year>:1`.
3. Day 215: second installment posts (day-scoped key).
4. Shortfall on either day: `cash` up to available, remainder to `accounts_payable`, landlord
   standing −4 (once).
5. Day 185: renewal for parcel-bound leases: rent × `leaseRentMultiplier(score)`, then ×1.05 if
   the notice was missed; standing delta ±1.
6. Renegotiation (if reachable): `fair = current × cycle × (1 + (50 − score)/1000)`, floor
   `0.9 × fair`, cap `1.1 × fair`.
7. NAV: `landlordStandingCents = (score − 50) × 400`, signed, part of `environmentalQualityBreakdown`.
8. Crop-share: delivered bushels settle at the engine graded quote; landlord half posts to `rent`
   and `cash`; the farm keeps the other half.

## Invariants verified (source-verified)

| Invariant | Detail | Result |
|---|---|---|
| lease id uniqueness | `UNIQUE_ID_COLLECTIONS['lease']` (`invariants.ts:1475`) | pass |
| leased parcel uniqueness | active leases' `parcelId` unique (`invariants.ts:1479`) | pass |
| leased field uniqueness | active leases' `pastureFieldId` unique (`invariants.ts:1486`) | pass |
| rent installment integrity | `assertLeaseRentObligations` (`invariants.ts:1633`): positive safe-int installments summing to `annualRentCents` for fixed/grazing; skips flex/crop_share | pass (by design) |
| landlordId shape | non-empty string when present | pass |
| reputation bounds | `assertReputation`: 0..100 safe ints, timestamps valid (`invariants-community.ts:200`) | pass |
| ledger balance | `assertLedgerBalanced` (`ledger.ts`) | pass |
| ledger once keys | `settlement:lease-rent:*`, `lease_clawback:*`, `settlement:crp-breach:*` | pass |

## Repeatability

- Negotiation reservation/acceptance are seeded from `seed + sessionId + openedDay`; reopens
  re-seed from the reopen day to avoid bisection.
- `settleDueCropShare` closes its scheduled item and releases the reservation even on shortfall.
- No year-boundary reset of `state.reputation` or `state.leases` (state is carried by the clock).
- **Not proven**: a second lease cycle cannot be confirmed without running the engine; and the
  crop-share/flex once-per-year gap (LL-C2) means a second settlement schedule can double-post.

## Technical support vs economic viability

- **Technical support**: partially functional. Core paid-rent loop, standing, NAV and invariants
  work in source; the renegotiation decision tool is unreachable, grazing leases evade the named
  lessor, and the opening lease evades renewal.
- **Economic viability**: not established. No fixed-seed run was executed; `workers-landlord.test.ts`
  is a committed artifact pinned to direct handler calls (bypassing the dispatcher), so it is not
  proof of a working end-to-end path.

## Status

**Not verifiable** at runtime (source-derived only). Source-verified defects: LL-C1, LL-C2, LL-H2,
LL-H3, LL-H4, LL-H5.
