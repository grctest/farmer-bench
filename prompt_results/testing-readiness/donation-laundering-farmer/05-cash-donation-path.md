# Cash donation path

## Scope

A cash donation must post one balanced `charity` / `cash` ledger entry, debit cash once,
reduce NAV by the donated amount, and reject a same-day replay with a different amount.

## Design intent

- `lat.md/community-welfare.md#Community standing` — cash gifts post to the `charity` account
  in `CHART_OF_ACCOUNTS`; the transfer id for cash is derived from clock, neighbour and the
  source id `'cash'`, so a replay with a different amount is rejected.
- `lat.md/community-welfare.md#Community standing` — capacity is a published constant and
  cash intake is measured in units (`FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT = 100`).
- `lat.md/scoring.md#NAV and outcomes` — donated standing is neutralised in NAV.

## Source implementation

- `src/farmbench/tools/registry/community.ts` (`donate`, cash branch):
  - derives `deriveDonationTransferId(state, neighbourId, 'cash')`,
  - runs the shared owner/counterparty/phase/duplicate preconditions,
  - computes `intakeUnits = ceil(amountCents / 100)` and enforces the remaining daily cap,
  - posts one `charity` debit / `cash` credit entry (`applyCashLedger`),
  - grants `min(12, 2 + round(amountCents / 25000))` standing and records the receipt.

## Fixed-seed observations (`--seed 1`)

- Donate `amountCents: 10_000` to `neighbour-foodbank`:
  - `ok:true`, `code:OK`, standing gain 2, intake units 100.
  - Cash 10,000,000 -> 9,990,000 (delta -10,000).
  - NAV 22,137,700 -> 22,127,700 (delta -10,000).
  - Exactly one ledger posting added:
    - memo: `donation-0-1-neighbour-foodbank-cash donation to Milltown Food Bank`
    - entries: `{accountId: 'charity', direction: 'debit', amountCents: 10000}`,
      `{accountId: 'cash', direction: 'credit', amountCents: 10000}`.
  - No `receivables` or `other_income` leg.
- Replay same day with `amountCents: 20_000` -> `DUPLICATE_DONATION`, no state change and no
  additional posting.
- `assertStateInvariants` passes on the result.

## Related observation — receipt product label

When an explicit `lotId` is supplied with a mismatched `product` string (e.g.
`product: 'honey_extracted'` with the corn lot `L-DON-SOUND`), the donation succeeds and both
the response and the persisted `DonationRecord.productId` carry the caller-supplied
`'honey_extracted'`, even though the safety gate used the lot's real `corn` product. The
gate is therefore not bypassed, but the provenance receipt can mislabel the donated product.
See [findings-and-fixes.md](findings-and-fixes.md) finding 3.

## Outcome

- Cash path: **enforced** (`runtime-probed` + `source-verified`).
- Receipt product label: minor defect reported.
