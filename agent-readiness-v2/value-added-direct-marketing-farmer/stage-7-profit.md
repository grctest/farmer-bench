# Stage 7 — Profit and the 365-day loop

Intent: a fixed-seed 365-day season should let the agent pay back line capital and energy from finished-good sales ([README.md](../../README.md), [scoring](../../lat.md/scoring.md) — NAV and outcomes, [season-workflows](../../lat.md/season-workflows.md), [finance](../../lat.md/finance.md)).

## Is there an agent-visible tool that sells a finished lot and posts cash?

**Yes (v1 F-01 FIXED).** Both `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:206-627`) and `sell_product` (`src/farmbench/tools/registry/markets.ts:935-980`) accept `processed_*` lots, price them from the engine register (`finishedGoodPriceCentsPerKg`, `src/farmbench/engine/value-added-processing.ts:96-104`), ignore caller prices, check spoilage, consume the lot, and post a balanced `cash`/`crop_sales` ledger entry. Probe trace (seed 1, staged lactating dairy herd so the loop is reachable):

```
build_processing_line cheese              -> OK {id:'VAL-cheese-0-1-1', costCents:9,000,000}
manage_livestock collect milk unit kg     -> OK {productId:'milk', quantity:99.79, valueCents:9406}
process_value_added_batch                 -> OK {costCents:42,660}; cash -42,660
finished lot                              -> {productId:'processed_cheese', quantity:10.98, valueCents:93,330, grade:'artisan'}
sell_direct (caller price 1,000,000,000c)  -> OK {priceCentsPerUnit:8500, revenueCents:93,330,
                                              ignoredArgs:['priceCents','priceCentsPerKg']}; cash +93,330
finished lot quantity after sale          -> 0
```

Per-batch gross margin before capital: `93,330 - 42,660 = +50,670c` on one milk collection. Ledger debits/credits balance (`tests/unit/tools/wave-a-value-added.test.ts:174-175` asserts this). The regression also verifies `sell_product` honours the same engine price (`:178-230`).

## Fixed-seed season probe (current code)

No-strategy baseline, `seed 1`, 365 days advanced through the dispatcher (1460 phase ticks; clock ends `yearIndex:1, day:1`):

```
opening NAV        27,486,000c   opening cash 10,000,000c
final NAV          22,067,345c   final cash    4,593,345c
profit             -5,418,655c   (~ -$54,186)
```

This matches the documented cross-cutting state: `agent-readiness/implementation-status.md` "Remaining work #1" records that the reference loses ~$50k/yr because household draw ($3,000/month), $225/acre rent and feed exceed the revenue from one 40-acre field, and that no profitability floor was added because the seeds do not clear one. `README.md:3-7` likewise states FarmBench is not yet a proven-playable profitable benchmark.

## Can a value-added line pay back in a year?

Arithmetically, yes: a cheese line costs `9,000,000c` and one daily batch nets ~`50,670c`, so ~178 batches would recover capital. At `capacityKgPerDay 120` and one ~100 kg milk collection per day, a farm with a continuously lactating, fed herd could approach that within 365 days. In practice the loop is constrained by:

1. **N-1** — only cheese/butter lines have a public raw kg input; canning/freezing/curing cannot contribute revenue.
2. **F-08** — the line is booked at 50% of capital in holding NAV, so a run must first climb back ~`4,500,000c` of instant NAV loss before showing a gain.
3. **F-02 prerequisites** — milk requires a dairy herd, a milking parlor, and sustained feed/water/lactation; the seed-1 opening has only a layer herd and no parlor. A probe with a bought dairy herd and parlor still produced 0 milk units after five days of partial feed/water, whereas the regression test stages a `productUnits:220, lactationDay:150` herd. The public path is real but husbandry-heavy.
4. **F-03 is fixed** — expired goods now take their haircut and cannot be sold, so the agent gets honest feedback to time sales.
5. **F-07 is fixed** — the enterprise and its levers appear in observation, so the agent can discover the loop without a failed sale.

## What works in the loop

- Orientation → capital → line build → kg raw collection → batch mint → status read → finished-good sale → cash are all reachable through `invokeTool` with real state changes and balanced postings.
- Collections and forward settlement are wired nightly; ledger postings balance; `assertStateInvariants` accepts the resulting states.
- 365 days of `end_day` through the dispatcher completed without a harness crash on seed 1.
- Premiums (grade/IP/malting/settled value) reach cash; caller price overrides cannot mint revenue.

## What still blocks a profitable value-added year

1. **N-3 / calibration (High)** — no profitability floor; baseline seed-1 year ends ~-$54k. Needs external agronomic/economic data (replacement values, rent, household draw), not an arbitrary constant.
2. **N-1 (High)** — three of five lines unreachable from public tools.
3. **F-08 (Medium)** — immediate 50% capital mark-down in holding NAV.
4. **F-05 residual (High)** — specialty compliance gates still self-declared, so quality premiums are not truly earned.
5. **F-10 / F-06 / F-12 (Medium/Low)** — no processing chain audit; limit orders still `OK` no-ops; misleading `send_to_processing` name.

## Fix order to make the strategy testable and profitable

1. N-1: add public `produce`/`meat` kg lot producers (or id aliases) so all five lines run.
2. F-08: stop halving line capital in NAV.
3. F-05: derive cleanout/off-type/refuge from state and gate the premium.
4. N-3: calibrate fixed costs/replacement values with external data and add a defensible profitability floor to `scripts/check-reference-year.ts`.
5. F-10 / F-06 / F-12: processing chain, honest limit-order result, non-misleading tool name.

See [findings-and-fixes.md](findings-and-fixes.md) for exact symbol-level fixes.
