# Stage 5 - Feed reserves

## What works (source-verified)

- `reserveCoverageDays` projects days of cover and `dailyMortality` settles shortage mortality; `reserveQualityReport` alerts on low feed quality, frozen water and under-one-day cover. Drought raises demand, so cover falls faster.
- Hay/silage can be bought, bales made and stored feed reserved; winter top-ups cover only the remaining ration.
- Condition drift from feed shortage lowers condition and production, and mortality removes book value through the shared write-down.
- `insuranceSettlementNight` and forage disaster aid can offset losses.

## Gaps for an agent

- Cover days are per herd and do not account for the pasture contribution once pasture withers (the report reads stored reserves) (Low).
- No herd-level "days until drought mortality" projection exists (Low).

## Verdict

**Functional**: drought-driven demand consumes reserves and drives losses.
