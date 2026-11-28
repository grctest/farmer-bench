# Stage 5: Mortality — body-condition and reserve farmer

## Stage verdict

Fully functional (source-verified).

## Scope

Shortage mortality from Night sufficiency through head loss, movement records, cash/asset value and sale eligibility; timely top-ups avert it.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Mortality and herd-status readouts published | source-verified |
| Reachable | Shortage seam required | source-verified |
| Executed | `dailyMortality`/`settleMortality` run in `advanceHerdForTick` | source-verified |
| Effective | Head/value loss and movement records persist | source-verified |
| Observable | Condition/reserve alerts disclosed | source-verified |
| Settled | Asset value and ledger updated | source-verified |
| Repeatable | Unique records; invariant checks | source-verified |

## Positive path

A timely top-up keeps sufficiency high and no heads die at Night.

## Negative / guard path

A prolonged shortfall removes heads/value once with a movement record; `assertLivestock` guards state.

## Exact source citations

- src/farmbench/engine/livestock-reserves.ts#dailyMortality#conditionDrift
- src/farmbench/engine/livestock-tick-helpers.ts#settleMortality#herdSufficiency
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick; src/farmbench/engine/state/invariants-livestock.ts#assertLivestock

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
