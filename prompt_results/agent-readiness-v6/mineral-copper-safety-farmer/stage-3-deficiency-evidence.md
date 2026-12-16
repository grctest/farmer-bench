# Stage 3 — Deficiency evidence

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `set_mineral_deficiencies` (aliases `set_deficiencies`/`record_deficiencies`) validate `deficiencyFlags`, and can caller flags create/clear effects without state-backed diagnosis?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock action=set_mineral_deficiencies` |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies` (272), `#mineralStatus` (215) |
| Validation | flags checked against the published deficiency set (copper/selenium/zinc/iodine thresholds in `livestock-depth.ts#mineralDeficiency`)
| Authority | The engine has no independent diagnostic; flags are persisted inputs, and `mineralStatus` derives its report from them. Callers cannot inject arbitrary strings, but they can report a deficiency the engine did not measure.
| Persisted state | `herd.minerals.deficiencyFlags`
| Observation | status block derives from persisted flags
| Ledger/NAV | health/mortality effects via `dailyMortality` mineral term
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
The prior "caller-forged deficiency flags" concern is refuted as a validation bypass (closed set), but the flags remain caller-reported evidence - documented as an input seam, not a diagnosis.
