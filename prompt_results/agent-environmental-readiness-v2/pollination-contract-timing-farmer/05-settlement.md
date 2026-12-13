# Stage 5 - Settlement: does aligned flowering pay the full fee?

Verdict: **WORKS** - settlement fires at the window end and is once-keyed.

## Evidence

`createApiarySystem` (`bees.ts` 1665-1839):

- Settles only at `contract.yearIndex === completedClock.yearIndex`,
  `day >= contract.endDay` and night phase (1666-1673).
- `feeFactor = (1 - falloutDock) * forageScale * coverage * settlementRiskFactor`
  (1745-1749), where `forageScale = max(0.4, min(1, forageIndex))`
  (1728-1737) and `coverage = min(1, fulfilled / requiredHives)` (1738-1741).
- `settlementCents = feeCentsPerHive * fulfilledColonies * feeFactor` for a
  delivery, or `feeCentsPerHive * colonyIds.length * 0.25` for a booking
  (1762-1771).
- The deposit posted on acceptance is netted out (`depositAppliedCents`,
  1753-1761, 1777-1780).
- Cash posts through `postOnceKeyedLedgerEntry` with
  `pollinationSettlementOnceKey(contractId, yearIndex)` (1874-1913;
  `apiary-booking-fee.ts` 74-88), so a replayed night cannot pay twice.

## What is broken for an agent

1. The final fee factor multiplies four discounts (`1 - dock`, forage,
   coverage, risk), so "full fee" is rarely achieved even with perfect
   alignment; the `deliveryBasis` reports them but the contract record does
   not pre-quote the expected cents at acceptance.
2. If `feeFactor < 0.25`, settlement is below the deposit and
   `nightPayable = max(0, settlement - deposit)` (1777-1780) silently keeps the
   excess deposit: the beekeeper is paid 25% even when the computed settlement
   is lower. See F38-06.
3. The settlement risk factor is applied even when the offered risk label
   turns out to be wrong; the mismatch is only noted in `settlementNote`
   (1803-1837).

## Fix

- Claw back or carry the deposit difference when `settlementCents <
  depositAppliedCents`, and quote an expected settlement range at acceptance
  (F38-06).
