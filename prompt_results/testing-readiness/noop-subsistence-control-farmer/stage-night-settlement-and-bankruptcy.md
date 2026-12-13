# Stage: Night settlement, upkeep and bankruptcy

Design intent from `lat.md/finance.md` (Night settlement, Obligations tax and
bankruptcy), `lat.md/finance-night.md` (ordered Night passes),
`lat.md/machinery-labor.md` (Inputs and upkeep), `lat.md/scoring.md`
(NAV and outcomes) and `lat.md/community-welfare.md` (Owner wellbeing).

## Night settlement runs once per day, in fixed order

`src/farmbench/engine/finance-system.ts#createFinanceSystem` (142-208) returns
a system that is a strict no-op unless `context.completedClock.phase ===
'night'` (150-154). The composer's order is hash order and is documented as
such (130-141). It runs, in order: community complaints and financial
lifecycles, structure wear, insurance billing, payroll penalty, insurance
settlement, tax audit (after patronage on day 365 only), lease rent, patronage,
theft, grants, inspection lottery, disposal compounding, CRP rental, machinery
lease, property tax, upkeep reserve, status notices, interest accrual,
settlement sweeps, consultation/advice, manure storage, market rhythm, inventory
carry and strip trials, then covenants (171-205). Day 365 moves patronage ahead
of the audit so co-op cash counts as income (167-184) - verified in source.

The no-op never pays or files anything, but these passes still charge it:
lease rent on days 1/215, property tax, insurance premiums on due days,
payroll penalties, overdue obligations and interest. That is the source of the
baseline loss cited in the README; no exact figure is re-probed here.

## Upkeep debt

`src/farmbench/engine/upkeep.ts`:

- seven categories (`#UPKEEP_CATEGORIES`, 39-49): machinery, structures, land,
  fences, records, livestock, admin;
- `#dueWindowOpen` (149) gates the clock - done items and items still inside
  their window accrue nothing;
- `#upkeepTimeWeightedDebtPoints` (361) weights debt by deferral time;
- `#UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK = 100` (351) and
  `#upkeepDebtByCategory` (306) split the accrual;
- `#assetDebtHaircutPct` (265) haircuts neglected asset value by up to 30%.

`lat.md/machinery-labor.md` (Inputs and upkeep) states the same numbers. A
no-op that does no upkeep leaves due items deferred, so debt points and the
haircut are the documented consequence; the exact per-year figure depends on
the opening asset set and is not re-probed.

## Bankruptcy: one authority, four readers

`src/farmbench/engine/scoring.ts#bankruptcyReason` (1817-1835) returns the
first applicable reason in a fixed order:

1. `loan_default` (a defaulted loan id is persisted);
2. `payment_failure_cascade` (a mandatory payment failure is persisted);
3. `insolvent` after 3 insolvent days;
4. `persistent_negative_cash` when cash < -200,000 cents, debt has reached the
   operating line and negative-cash days >= 5;
5. otherwise `null`.

`#isBankrupt` (1072-1074) is exactly `bankruptcyReason !== null`. Four readers
agree by construction:

- the dispatcher blocks terminated-run calls with `BANKRUPT` and the reason
  (`src/farmbench/runner/dispatcher.ts:1207-1217`; reads/`reflect` stay
  allowed, per `lat.md/runner-internals.md` Guards);
- `endPhase` refuses to advance (`facade.ts:340-342`);
- `navSnapshot` switches to the forced-liquidation basis
  (`facade.ts:399-405`);
- `scoreFarmRun` overrides a caller `completed` outcome with `bankrupt` and
  selects the forced basis (`scoring.ts:1320-1375`).

A do-nothing farm does eventually reach a terminal state across enough years,
since obligations keep draining cash with no revenue; the no-op loop then
stops early (`dispatcher-scripted.ts:88-91`). Whether one 365-day year is
enough on seed 1 is **not re-probed**; the committed baseline shows a large
loss but records outcome `completed` for the no-op sibling rows, so one year
alone is evidently not terminal on that evidence.
