# Settlement — does `identityPreservedSettlementCents` post the premium to cash or a receivable?

## Answer

**It posts to cash, not a receivable. The helper has one live caller and the premium reaches the ledger.**

## Live caller chain

`settle_specialty_contract` → `identityPreservedSettlementCents` (`markets-specialty.ts:1533`) → `ipPayableCents` (`ipSettlementCents` when persisted gates are used) → `postSpecialtySettlement` → `postLedgerEntry` (`cash` debit, `crop_sales` credit) and `finance.cashCents = accountBalanceCents(ledger, 'cash')`.

There is no receivable leg for specialty settlement. (A receivable is used by deferred-payment/forward paths, not here.)

## Probe (seed 1)

Good IP corn lot, 100 bu, market quote 460c/bu, programme premium 50c/bu:

- `settle_specialty_contract` → `OK`
- `priceCentsPerUnit: 460`, `ipPremiumCentsPerBu: 50`, `ipSettlementCents: 51000`, `settlementCents: 51000`, `payableCents: 51000`
- `finance.cashCents` delta: **+51,000c** (46,000 commodity + 5,000 premium)
- No receivable created; `grade_1`, `settlementUnit: bu`.

Flat comparison in the same probe: a lot with no contract and no persisted identity settled at 46,000c (commodity only, `ipPremiumCentsPerBu: 0`) — see F-10.

## Findings

### S-1 (Medium) — Documented failed-lot price branch is dead on the live settlement path

`identityPreservedSettlementCents` has a `passedSpec: false` branch that returns `failedLotPriceCents` (commodity − 40c/bu). In `settle_specialty_contract`, that branch is unreachable:

1. any failing gate returns `IDENTITY_GATES_FAILED` before the helper is called;
2. if `usesPersistedGates` is false, `ipBaseCents = usesPersistedGates ? ipSettlementCents : amount`, so the helper's result is discarded;
3. if `usesPersistedGates` is true, `gates.allMet` is already true, so `passedSpec` is always true.

The only live use of `failedLotPriceCents` is the canola `diversion: 'feed'` path (`markets-specialty.ts:1284`). Yet `lat.md/compliance-trade.md` and the programme traps say a failed lot "is paid commodity price less the published discount".

- Fix: either route failed lots through the `passedSpec: false` price (minus the 40c discount) instead of hard rejecting, or correct the docs/traps so they say failing identity gates refuse settlement.

### S-2 (Low) — Settlement echo can show the wrong programme's terms

See C-1. The cash is correct for the bound contract, but the `programmeTerms` payload comes from caller `contractKind`.

### S-3 (Low) — No buyer-standing effect

Specialty settlement posts cash and consumes the lot but does not move buyer standing. Programme trap text (e.g. `ethanol_processor`: "Missed windows lose the basis and cost counterparty standing") implies a standing consequence that has no live writer in this path.

- Fix: either apply the documented counterparty standing delta on late/missed specialty deliveries or remove the standing claim from the trap text.
