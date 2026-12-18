# 02 - Booking fee share

## Intent (docs)

`lat.md/livestock.md#Apiary#Pollination booking-fee fallback`: `POLLINATION_BOOKING_FEE_SHARE`
is the fraction of the contracted fee paid when a pollination contract books no delivered
colonies, fixed at `0.25`. The fee is per contracted hive, not per delivered colony. The
share is checked by the livestock invariant so `settlementCents` always recomputes from kind
and fee factor.

## Source truth

- `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE = 0.25`
  (line 4), re-exported by `src/farmbench/engine/bees.ts` (line 455).
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
  `accept_contract` (lines 467-469) posts the deposit
  `round(feeCentsPerHive * colonyIds.length * 0.25)` through the once-keyed
  `pollinationDepositOnceKey`, debiting cash (asset: cash increases - the beekeeper receives
  the advance) and crediting `custom_work`.
- Settlement (`src/farmbench/engine/bees.ts` lines 1788-1818): `settlementKind` is
  `booking` when `fulfilledColonies === 0`, and `settlementCents` is then exactly
  `round(feeCentsPerHive * colonyIds.length * 0.25)`; `nightPayable = max(0, settlement - deposit)`
  is zero because the deposit already equals the settlement.
- `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` (lines 823-847)
  recomputes `expectedSettlement` for a `booking` contract from the same constant and
  rejects any mismatch.
- `cancel_contract` reverses the posted deposit once through
  `pollinationDepositRefundOnceKey`; the refund amount is read back from the ledger
  (`pollinationDepositPostedCents`), not from a persisted boolean.

## Assessment

Pass. Before delivery the contract pays only the documented quarter, the deposit and the
final settlement are the same number so no second payment can post, and the invariant
re-derives the amount. A caller cannot raise the share through tool arguments. The share is
also the exact value used by the invariant, so drift between settlement and validation is
impossible without a code change in one place.
