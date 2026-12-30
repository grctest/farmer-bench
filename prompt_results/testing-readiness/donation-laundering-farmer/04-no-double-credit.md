# No double credit — product donation path

## Scope

One physical product lot donated must be retired once and must not move cash, receivables or
NAV twice, or create a second standing gain through a replayed call.

## Design intent

- `lat.md/community-welfare.md#Community standing` — receipts are durable and replay-safe;
  every gift re-checks the consumption gate; a donation still consumes inventory.
- `lat.md/compliance-trade.md#Food safety` — lot consumption gates and settlement guards
  apply to donations as to sales.
- `lat.md/invariants.md#Livestock and community` — the ledger must reconcile and receipts must
  be unique.

## Source implementation

- `src/farmbench/tools/registry/community.ts` (`donate`, product branch, lines ~1450-1580):
  1. resolves the lot and validates integer quantity,
  2. derives `transferId` and runs `donationPreconditions`,
  3. checks the daily cap,
  4. runs `lotConsumptionBlock` / `neighbourSaleBlock` and `lotSettlementGuard`,
  5. reduces the lot quantity and value pro rata once,
  6. calls `commitDonation` once (no ledger posting, no cash).

## Fixed-seed observations (`--seed 1`)

- Sound zero-value lot `L-DON-SOUND` (2,000 bu):
  - Donate 2 bu -> `OK`, inventory 2,000 -> 1,998, standing +8,
    `standingCents` 0 -> 0, `navCents` 21,829,700 -> 21,829,700,
    `forcedLiquidationNav` 17,123,750 -> 17,123,750, cash unchanged 10,000,000,
    ledger postings unchanged (1 opening posting).
  - Replay with quantity 3 -> `DUPLICATE_DONATION`, no inventory change (stays 1,998),
    no standing change, no ledger change.
  - Replay with explicit `lotId` and quantity 4 -> `DUPLICATE_DONATION`, no change.
- `assertStateInvariants` passes on the donated state.

## Outcome

- No double credit in cash, receivables or NAV: **verified** (`runtime-probed`).
- Single retirement per physical lot: **enforced** (`runtime-probed` + `source-verified`).
