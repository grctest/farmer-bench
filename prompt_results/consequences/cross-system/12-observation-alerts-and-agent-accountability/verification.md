# Verification - observation, alerts and agent accountability

## Source-derived checks performed
- Read `src/farmbench/providers/prompt.ts` alert ranking, tool-name curation and truncation (270-429) and the truncation call plus window counters (860-939).
- Read `src/farmbench/engine/food-safety.ts` shared gates (820-1014).
- Read `src/farmbench/core/ids.ts` notice id helpers (315-374).
- Read `src/farmbench/engine/enabling-tool-integrity.ts` symbol set (installed names, strict/loose validation) via grep.
- Read `src/farmbench/engine/observe-alerts.ts` alert severity type (4538) and enabling-tool resolution (4563-4568).
- Grepped `OBSERVABILITY_LEVELS` at `src/farmbench/runner/observability.ts:21`.

## Replay / year-boundary assertions
- Notices carry `yearIndex`, so a prior-year notice is not current.
- Notice ids are stable/unique; re-emission invariants reject suffixed twins under the summary gate.
- `droppedCriticalEnablingTools` and dropped counts are part of the returned prompt window, so truncation is disclosed.
- No phantom alert was found because alerts are recomputed from current state each round.

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- Reduced observability levels were reasoned from source, not executed.
- All verdicts are source-derived; no runtime disclosure behaviour is claimed.
