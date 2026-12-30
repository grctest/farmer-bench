# Stage 5 — Bunching labour

**Status: works on cash; the flower-enterprise budget fails to count it (finding F3).**

## What must happen

`directLabourCostCents` posts the real cutting/bunching/delivery cost against cash,
and `DIRECT_LABOUR_CENTS_PER_HOUR` traces to a loaded wage.

## Inspected source

- `src/farmbench/engine/direct-channels.ts#directLabourCostCents`,
  `#DIRECT_LABOUR_CENTS_PER_HOUR` (1,800 c/h = $18/h, provisional).
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  (`sell_direct`: `labourCents = directLabourCostCents(labourMinutes, quantity)`,
  posted as `Direct-market labour: <channel.name>`).
- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`
  (`labourLedgerPostings` reads only `Flower cut labour (` and
  `flowerCutLabour` records).
- `src/farmbench/engine/automation.ts`, `diversified-enterprises.ts`
  (other `DIRECT_LABOUR_CENTS_PER_HOUR` callers).

## Live callers

- `directLabourCostCents` → `sell_direct` (both livestock and non-livestock paths).
- `DIRECT_LABOUR_CENTS_PER_HOUR` → `directLabourCostCents` default arg,
  `automation.ts:282`, `diversified-enterprises.ts:716`. Loaded wage is shared.

## Fixed-seed probe (`--seed 1`)

```
honest sale 100 bunches: labourCents 6000,
   cashAfter 9664900, cashDelta 64900 (= 70900 gross - 6000 labour)
2400-bunch sale: labourCents 144000
observation.flowerEnterprise.byCrop[cut_flowers].labourCents: 0
   costCents 400625, revenueCents 174450, marginCents -226175
```

## Assessment

- The labour debit is real and correct: 2 min/bunch × 100 bunches × 1,800 c/h / 60
  = 6,000 c, and the ledger cash delta is exactly gross minus labour. The hourly
  constant has multiple live consumers beyond this path.
- **Finding F3 (HIGH):** `flowerEnterpriseBudget` only counts flower-cut labour
  postings (`Flower cut labour (`) and `flowerCutLabour` records. The `Direct-market
  labour: Direct florist buyer` posting is invisible to it, so after four sales that
  posted 159,000 c of direct labour the budget still reports `labourCents: 0` and a
  margin overstated by that amount. The observation's `cashFlow` ledger is correct;
  only the flower-enterprise cost stack lies.
- Minor (F9): the non-livestock path computes labour from `quantity` (lot units)
  rather than the converted `channelQuantity` used by the capacity gate; equal for
  bunches, drift risk for `lb`/`bu` channels.
