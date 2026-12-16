# Stage 5 — Invocation

Question: does a listed info tool reach `invokeTool` and return a real `ok` envelope?

## What works

- `get_info_network` (`src/farmbench/tools/registry/observe.ts`, order 60, phase `'*'`, read-only by `get_` prefix) delegates to `informationNetworkSnapshot` and returns `code: 'OK'` for any state (the snapshot tolerates an absent info seam via `readInfo` defaults and `activeSensors(undefined)`).
- `scout_field_visit` returns `UNKNOWN_FIELD` or `VALIDATION_ERROR` for bad input and otherwise persists a scouting record and debits cash; in an interactive phase it is a real mutation.
- `invokeToolCore` applies the guards in a fixed order and the handler result is committed only after invariants (source-verified).

## What is broken or missing

- At night, `scout_field_visit` is listed but rejected: with night's zero round budget the call first hits `ROUND_BUDGET_EXHAUSTED`, and with rounds remaining it would hit the night `PHASE_NOT_ALLOWED` gate (F1). Either way the advertised tool cannot succeed.

## Evidence

- Source-verified: `observe.ts` lines 1518–1535; `info-economy.ts` lines 628–660; `dispatcher.ts` lines 1178–1262.
