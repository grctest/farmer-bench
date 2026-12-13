# Stage: tick authority and invariant gate

Design intent: `lat.md/simulation.md#Tick ordering` - one choke point (`runTick`) runs the
canonical system order and then checks invariants; `lat.md/livestock.md#Herds` - live head/value
changes settle through `advanceHerdForTick` and `settleMortality`; `lat.md/invariants.md` - the
hub validates state and never repairs it.

## Source chain (source-verified)

- `src/farmbench/engine/tick.ts#runTick` advances the clock, runs each `TickSystem` in
  `CANONICAL_SYSTEM_ORDER`, then calls `assertStateInvariants` (default `validate: true`; the
  facade may skip non-Night phases on the documented cadence).
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` is the livestock system body:
  - fox raids (`applyFoxRaid`), then `advanceHerdGestation` on Night (real birth head and
    `daysSinceBirth`/lactation writes) at line 787;
  - disease (`advanceHerdDisease`), detail SEIR, mortality terms, then `settleMortality`;
  - explicit removals (orphan, depopulation, night calving losses) use
    `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- `src/farmbench/engine/livestock-growth.ts#advanceReproduction` is an advisory one-step
  projection (114-day sow gestation, 10-piglet litter) with **no caller in `src/`**; the real
  breeding authority is `advanceHerdGestation` plus
  `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` bounds herd fields
  (`invariants-livestock.ts`: non-negative reserve outputs, health 0..100, genetics ledger cap,
  vaccination record shape, movement shape, apiary contracts). It validates persisted records; it
  has no projection input and cannot receive a projected head count.

## Observed state changes

Only the tick writers above change `herd.head`/`valueCents`. Projection helpers return arrays or
numbers; tools return the same `state` object they were given.

## Rejection codes

`TypeError` from the invariant hub at the phase boundary (e.g. an invalid herd field), plus the
dispatcher's `PHASE_NOT_ALLOWED`/`ROUND_BUDGET_EXHAUSTED` guards. A projection has no state to
reject.

## Verdict

- Projected head counts cannot enter state: **PASS** (runtime **not re-probed**).
- Only canonical systems change head counts: **PASS**.
