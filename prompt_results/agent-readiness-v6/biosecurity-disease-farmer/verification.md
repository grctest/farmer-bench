# Verification - biosecurity-disease-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `livestockSaleGate` runs before mutation at livestock outlets | source-verified |
| Reported pathogen standstill duration is state-owned, caller days ignored | source-verified |
| Depopulation indemnity rate is a fixed 0.5 and caller rate rejected | source-verified |
| Movement certificates persist past ring eviction | source-verified |
| Undefined premises distance fails closed only for avian flocks | source-verified |

## Not proved

- Dispatcher success of each livestock action (runtime).
- Actual disease introduction and containment outcomes on a seed.
- Profitability of any biosecurity program.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: buy a swine herd, issue an ASF standstill on a second herd, omit premises distance, and attempt a sale. Current code should allow it; the fix should return `STANDSTILL_BLOCK`.
