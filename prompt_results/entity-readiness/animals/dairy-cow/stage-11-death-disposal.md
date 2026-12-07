# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | cattle baseline via `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) | source-verified |
| Mastitis/HPAI failure | mastitis mortality input; dairy HPAI milk hold (14 d) blocks milk; isolation flag set | source-verified |
| Death bookkeeping | death movements appended; head removed | source-verified |
| Deadstock | `DEADSTOCK_NOT_SALEABLE` shared by outlets | source-verified |
| Invariants | `assertStateInvariants` -> livestock/manure modules | source-verified |

## Findings

- DC-F02 (age clock) applies.
- Disposal as a distinct paid work path was not traced in this session.
