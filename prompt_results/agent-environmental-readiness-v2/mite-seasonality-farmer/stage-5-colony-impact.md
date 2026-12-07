# Stage 5 - Colony impact

**Agent goal:** uncontrolled mites weaken colonies, cut honey gain and raise winter loss.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no tool; engine |
| Registration / availability | `updateColony` in the apiary tick |
| Handler | `updateColony` (`src/farmbench/engine/bees.ts:418`) |
| Engine mutation | health debit above the gate; honey scaled by health; winter loss share |
| Scheduler / Night caller | apiary TickSystem |
| Persisted state / invariants | `healthPct`, `honeyKg`, `miteLevel` |
| Observation / alert | health alert, winter risk band |
| Ledger / NAV | hive `valueCents` scales with health (`src/farmbench/engine/bees.ts:1448`) |
| Source symbol | `src/farmbench/engine/bees.ts:443` (health debit), `src/farmbench/engine/calibrated-livestock.ts:468` |
| Evidence class | source-verified |

## Trace

Above `MITE_HEALTH_DEBIT_THRESHOLD` (0.5) a colony loses 0.5 health per tick and recovers only +1
per tick at or below it (`src/farmbench/engine/bees.ts:440`). Health multiplies nectar accumulation
(`:426`) and hive value (`:1448`). At year-end, `winterLossFraction` adds `0.25 * miteShare`
(`src/farmbench/engine/calibrated-livestock.ts:468`), so untreated mites raise overwinter death.

So mites are not cosmetic: they reduce health, honey and hive value and raise winter loss.

## Stage gates

- Exposed: through health and winter-risk readouts.
- Reachable: yes.
- Executed: yes.
- Effective: yes.
- Observable/recoverable: treat to recover.
- Settled/durable: persisted.
- Repeatable/economical: per tick.

**Verdict: fully functional.**
