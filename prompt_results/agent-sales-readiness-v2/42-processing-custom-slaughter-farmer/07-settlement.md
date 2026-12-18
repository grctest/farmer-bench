# Stage 7 — Settlement

**Question:** does `settleDueProcessing` convert the fourteen-day receivable into real cash?

**Short answer:** yes. The receivable posted by the processing outlets is collected on the Night path and cash is posted. But the seeded pickup-miss penalty reduces the payout without writing down the receivable, so the penalty never reaches NAV and a phantom receivable stays on the books forever.

## The live path

- `src/farmbench/engine/market-system.ts:549-551` calls `settleDueProcessing(next, clock)` inside the `night` branch of `createMarketSystem`.
- `settleDueProcessing` (`market-system.ts:1124-1133`) selects `kind: 'processing'` items whose `(dueYearIndex ?? current) * 365 + dueDay <= now`.
- `settleProcessingItems` (`market-system.ts:1136-1173`) posts, per item with a positive amount:

```
cash        debit  amount
receivables credit amount
```

then updates the cash mirror and removes the scheduled item.

- The receivable is an asset in NAV: `computeNav` reads `accountBalance(state, 'receivables')` (`scoring.ts:811`) and `FORCED_LIQUIDATION_HAIRCUTS.receivables` is `1` (`scoring.ts:1063`), so the value is carried at par in both bases.
- The booked receivable is the same amount the scheduled item carries: the send path debits `receivables` for `certifiedPayoutCents` (`markets.ts:1902-1913`) and the item is created with that amount (`markets.ts:1895`).

## Fixed-seed dispatcher probe (`--seed 1`)

```
send: OK, payout 301
scheduled after send: [{"id":"PROC-0-1-1","dueDay":1,"kind":"processing","amountCents":301,...}]
receivables after send: 301
cash after send: 10000000
... 3 end_phase calls (evening → night → next morning) ...
scheduled processing after night: []
receivables after night: 0
cash after night: 9859708      // includes all other Night postings; the 301 was credited
```

The receivable cleared to zero and the cash account was credited by the Night finance path. This is a real settlement, not a notice.

## The pickup-miss reconciliation bug (Medium)

On the Night an item is due, `src/farmbench/engine/livestock.ts:683-745` (the livestock system runs *before* markets in `CANONICAL_SYSTEM_ORDER`, `tick.ts:26-34`) may roll a missed pickup:

- it reduces the scheduled `amountCents` by `penaltyPct` (10–20%),
- pushes the due day out by 3,
- emits `PROCESSOR_PICKUP_MISSED`,
- docks processor standing by up to 6 points.
- It posts **no ledger entry** for the reduction.

Later `settleProcessingItems` pays only the reduced amount and removes the item. The difference between the original receivable debit and the reduced cash credit stays in the `receivables` account with no write-off path anywhere (`receivables` appears in `livestock.ts`/`market-system.ts` only at the settlement lines above).

Fixed-seed dispatcher probe (`--seed 29`, a seed where day 1's pickup draw misses):

```
send: OK payout: 301
receivables after send: 301
... night ...
scheduled processing after night: [{"id":"PROC-0-1-1","dueDay":4,"kind":"processing","amountCents":271,...}]
receivables after night: 301
miss notices: [{"code":"PROCESSOR_PICKUP_MISSED","message":"Processor pickup missed (CAPACITY); delivery rescheduled and payment cut 10%"}]
```

After the miss, the item promises 271 but the receivable is still 301. When it settles, 30 cents remain forever at par in NAV. The penalty reduces cash but not NAV, so it does not actually penalize the score, and the books carry an uncollectible asset.

## Other settlement notes

- **No buyer-default path.** The processor always pays the full scheduled amount; there is no haircut, late notice or partial payment in `settleProcessingItems`. (Compare `deferredSaleClawbackCents` and forward-contract default paths elsewhere.)
- **Idempotence by removal, not once-key.** The item id is the only identity; the posting has no ledger once-key. If two scheduled rows ever shared an id, both would post in the same pass.
- **Length-derived ids.** `PROC-<year>-<day>-<scheduled.length + 1>` is used at `markets.ts:1892`, `registry-livestock-depth.ts:831` and `livestock-processing.ts:511`. Because scheduled items are removed by many systems, the length can repeat and mint a duplicate id; the invariant hub rejects duplicate scheduled ids (`invariants.ts:1399-1400`), so the failure surfaces as a Night invariant crash rather than a clean rejection.
- **Horizon.** `pickupDay` is validated only as `>= today` (`markets.ts:1456-1468`), so a receivable can be scheduled past the 365-day attempt and will only exist as NAV at scoring.

## Verdict

**Settlement works; reconciliation does not.** Receivable → cash is real and reaches NAV, but the pickup-miss penalty strands receivable value and is NAV-neutral.
