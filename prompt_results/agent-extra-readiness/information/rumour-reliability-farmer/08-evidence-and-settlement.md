# Stage 8 - Evidence and settlement

Verdict: **partial**. Deterministic generation and real event settlement are
source-verified, but no fixed-seed 365-day evidence run exists for this lens and
none was re-probed here.

## What the stage promises

A fixed-seed 365-day year should show the trust signal driving real decisions,
or the mechanic is cosmetic.

## What the code and existing tests show

- Deterministic generation: `seededBriefingRumours` is a pure function of seed,
  year, day and market (`src/farmbench/engine/info-network.ts:349-396`);
  `tests/unit/engine/waste-rumour-ancillary.test.ts:120-160` pins the output for
  a harness seed.
- Trust fields: `tests/unit/engine/enh-slice-23b.test.ts:175-195` pins
  `reliability`, `calibratedReliability`, `confidence` and the deprecated alias.
- Flag mutation: `tests/unit/tools/information-economy.test.ts:439-451` pins
  cash, hours and the persisted flag.
- Flag effect: `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:401`
  only checks the published reduction value; no test asserts a changed decision
  or settlement.
- No test covers the seed-based price-claim truth bypass.

## What is missing for an AI agent

- No evidence that a flag changes a work order or outcome (because it does not;
  see stage 6).
- No test pinning that the rumour trust draw is not recomputable from public
  inputs.
- The 365-day evidence run was not performed: **not re-probed** by batch rule.

## Suggested evidence (for a future, authorized run)

For seed 1: read `get_run_config`, `get_observation` on a day with a price claim,
recompute the `rumour:${year}:price:truth` draw, and compare the predicted
accuracy with the claim direction against closes. A match demonstrates RR-02.
Then attend an event and diff work-order outcomes to demonstrate RR-01.

Runtime: **not re-probed**.
