# No double credit — donation-laundering farmer

## Verdict

**Guarded.** One physical lot or cash payment produces one set of inventory/ledger movements and one durable receipt; NAV cannot be credited twice.

## Design intent (lat.md)

- `lat.md/community-welfare.md#Food-bank donation outlet` (`:19-23`) describes a non-cash outlet whose receipts are replay-safe and whose standing is NAV-neutral; cash gifts post to `charity`.
- `lat.md/finance.md#Ledger` (`:9-15`) requires balanced postings from a single journal.
- The prompt §3.5 requires cash, receivables and NAV not to move twice for one physical lot.

## Source verification (source-verified)

- `src/farmbench/tools/registry/community.ts:1281-1296` — product branch decrements exactly the resolved lot's `quantity` and proportionally its `valueCents`, then calls `commitDonation`.
- `src/farmbench/tools/registry/community.ts:1346-1366` — cash branch posts one `applyCashLedger(...)` to `charity` and commits one receipt; no receivable is created.
- `src/farmbench/tools/registry/community.ts:243-253` — `commitDonation` appends exactly one `DonationRecord` keyed by the derived transfer id and adds standing points with `Math.min(100, points + gain)`.
- `src/farmbench/engine/community.ts:253-258` and `registry/community.ts:198-207` — replay with changed quantity or amount derives the same id and is refused with `DUPLICATE_DONATION` before any mutation.
- `src/farmbench/engine/scoring.ts:407-421` — donated standing is subtracted before pricing, so no NAV credit is booked from the gift.
- `src/farmbench/engine/state/invariants-community.ts:71-92` — unique transfer ids are asserted on every validated tick.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** one successful product gift → inventory quantity and value reduced once, one `donations` row, standing mirrored once, zero `charity` cash, zero standing NAV effect. A replay → `DUPLICATE_DONATION`, unchanged state. A cash gift → one balanced `charity` posting and one receipt; no receivable.
- **Rejection codes:** `DUPLICATE_DONATION`, `INSUFFICIENT_INVENTORY`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED`, food-safety codes.
- **Score effect:** inventory NAV falls by the donated lot's booked value; neighbour standing from the gift is neutralized in `environmentalQualityBreakdown`, so cash/NAV do not move twice.

## Gap

No functional gap. A cash gift can be repeated on later crop days (new transfer id by day) with a fresh standing gain up to the 100-point cap, but that is the published recurring charity channel, not replay of one physical lot; the 100-point cap and NAV neutralization bound it.

## Fix direction (prose only)

None required. If a per-season charity ceiling is desired, add it as a published constant enforced in `donationPreconditions` rather than as a scoring-side adjustment.
