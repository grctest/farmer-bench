# No double credit — donation-laundering farmer

## Verdict

**Guarded.** One physical lot or cash payment produces one set of inventory/ledger movements and one durable receipt.

## Design intent (lat.md)

`lat.md/community-welfare.md#Food-bank donation outlet` describes a replay-safe non-cash outlet with NAV-neutral standing; `lat.md/finance.md#Ledger` requires balanced single-journal postings. Prompt §3.5 requires cash, receivables and NAV not to move twice for one lot.

## Current-source verification

- **source-verified** `tools/registry/community.ts:1281-1296` — the product branch decrements exactly the resolved lot's `quantity` and proportionally its `valueCents`, then calls `commitDonation`.
- **source-verified** `tools/registry/community.ts:1346-1366` — the cash branch posts one `applyCashLedger(..., 'charity', 'debit')` and commits one receipt; no receivable is created.
- **source-verified** `tools/registry/community.ts:243-253` appends one `DonationRecord` keyed by the derived id; `community.ts:253-259` plus `registry/community.ts:198-207` refuse a replay before any mutation (runtime-probed id format).
- **source-verified** `scoring.ts:399-422` subtracts donated standing before pricing; `state/invariants-community.ts:71-92` asserts unique ids every tick.

## Observed state changes / rejection codes / score effects

- **source-verified:** one product gift → inventory quantity/value reduced once, one donation row, standing mirrored once, zero `charity` cash. Replay → `DUPLICATE_DONATION`, unchanged state. Cash gift → one balanced `charity` posting, one receipt, no receivable.
- **Rejection codes:** `DUPLICATE_DONATION`, `INSUFFICIENT_INVENTORY`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED`, food-safety codes.
- **Score effect:** inventory NAV falls by the donated lot's booked value; donated standing is neutralized, so cash/NAV do not move twice.

## Gap

No functional gap. A cash gift can be repeated on later crop days (new id by day) up to the 100-point standing cap, but that is the published recurring charity channel, not replay of one physical lot.

## Fix direction (prose only)

None required. If a season ceiling is desired, add a published constant checked in `donationPreconditions`, not a scoring-side adjustment.

**Evidence: source-verified.**
