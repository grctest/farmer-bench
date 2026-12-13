# Stage 5 - Shortfall

Does a missed or short delivery trigger a real shortfall charge through
`contractSettlementCents`, rather than a notice-only warning?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sign florist with
  `quantity: 100`, settle a 60-bunch lot, then leave a second contract unsettled past its
  due day, and diff cash and standing.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). The expected deltas below are
  read from the code path, not observed.

## Source symbols inspected

- `specialty-contracts.ts#specialtyShortfallCents` (:1100-1117).
- `markets-specialty.ts:1396-1417` (shortfall units, penalty, payable).
- `markets-specialty.ts:444`, :513-515 (committed quantity at signing).
- `market-system.ts#applyDeliveryWindowMisses` (:1026-1134) and
  `#deliveryMissPenaltyCents` (:1012-1019).
- Search for other callers of `specialtyShortfallCents`: only `markets-specialty.ts:1405`.

## Verdict: mint defect

Works:

- When a contract has `committedQuantity` and the delivered quantity is smaller, the
  penalty is priced from the programme terms (15c/bunch) and subtracted from payable cash
  before the ledger post (:1401-1417). The rate is never caller-supplied.

Broken:

- A **completely missed** delivery is never charged. No nightly driver walks signed
  specialty contracts; the only caller of `specialtyShortfallCents` is the settlement
  tool itself. If the agent never settles, nothing happens: no cash penalty, no standing
  change, no notice beyond the deadline entry. The ordinary haul-booking miss detector
  skips the signing booking because it has no quantity (stage 4).
- `committedQuantity` is caller-optional: `numberArg(input, 'quantity', 0)` at :444 and
  the field is only written when > 0 (:513-515). A contract signed without a quantity
  pays the full premium on any partial delivery with zero shortfall.
- The penalty is capped at the delivery's payable: `ipPayableCents = max(0, ipBaseCents -
  oversupply - shortfallPenaltyCents)` (:1414-1417). A shortfall larger than the sale
  value silently forgives the remainder instead of booking a receivable.
- `recurring: true` is stored (:516) but there is no renewal, cadence or expiry driver
  for signed specialty contracts; the contract stays `signed` forever.

Fix:

- Add a Night pass over due `signed` contracts: charge
  `specialtyShortfallCents(programmeId, committedQuantity)` to cash, move standing,
  emit a priced notice, then renew or expire the contract.
- Require (or default from terms) a committed quantity for recurring programmes.
- Book the uncapped shortfall remainder as a receivable or a negative cash posting
  instead of clamping at zero.

Findings: F62-04, F62-05, F62-08.
