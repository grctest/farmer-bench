# Stage 3 — Weather survival

**Verdict:** Not functional for this persona. `transplantWeatherFactor` only scales the ≤2.5% `establishmentBonusPct`; no batch health exists, so a frost-killed plug still establishes a full-value crop (F102-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Weather factor | `src/farmbench/engine/transplants.ts#transplantWeatherFactor:198-203` returns 0.9 / 0.95 / 1 | source-verified | pass (helper) |
| Only bonus scaled | `transplants.ts:235-242` multiplies `establishmentBonusPct * 100 * factor` into `field.transplantBonusPct` | source-verified | **F102-01** |
| No health field | `TransplantBatchState` has no `healthPct`; grep found no health field in `transplants.ts` | source-verified | **F102-01** |
| Stand population consumers | `src/farmbench/engine/crop-completion.ts#planterPopulationFactor` / `#yieldPopulationFactor` never read transplant health | source-verified | **F102-01** |

## Complete trace

- **Exposed / reachable / executed:** raising and planting handlers are live; weather is consulted at `useTransplantBatch` time only.
- **Effective:** a frost day reduces the bonus from at most 2.5% to 2.25% (0.9 × 2.5%); the crop's stand population and quality are unaffected. A weather-killed plug therefore becomes a full-value crop, contrary to the persona's core mechanic.
- **Observable/recoverable:** the bonus is observable through field status; no failed-stand or reduced-health notice is emitted.
- **Settled/durable:** no health persisted; invariants cannot constrain it.
- **Repeatable/economical:** a second cycle repeats the bonus-only effect; lost-batch risk is unpriced (F102-01).
- **Finding link:** F102-01.
