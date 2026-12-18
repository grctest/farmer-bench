# Verification log - dispatcher / phase-budget stress farmer

## Probes executed

Probe script (scratch): `/tmp/opencode/fb-probes/probe-dispatcher-a3.ts`, run from `/workspace/farmer-bench`:

```
timeout 240 bun /tmp/opencode/fb-probes/probe-dispatcher-a3.ts
```

It used the real `createRun`, `createSession`, `invokeTool`, `invokeBatch`, `sessionOperatorTelemetry`, `toolStatusForCode` and `parseSleepRequest`:

1. Nine `get_finance` reads (rounds 1..9).
2. Clock repositioned to a valid Night clock; mutation, read-only and dry-run calls dispatched.
3. Clock repositioned to a daytime clock; three identical failing `get_zone_detail` calls plus a fourth; telemetry read.
4. callId reuse: same id with a different tool, then an exact repeat.
5. `invokeBatch` with one succeeding memory write and one failing call; memory re-read.
6. `invokeBatch` with `end_phase` first.
7. `parseSleepRequest` over 1, 2, 30, 31, 2.5 and `'2'`; `MAX_END_DAY_TRANSITIONS`.
8. `toolStatusForCode` over twelve representative codes.

A `play` session was also used earlier for the multi-year probe and the realism/water probes in sibling reports.

## Not executed

- A tenth-round call in the morning (it performs a full phase tick). Under the shared machine load (~19 concurrent `bun` processes from other sessions in this environment) each tick exceeded the practical probe budget; the path is `closePhaseAtRoundLimit` (`dispatcher.ts:776-836`) and was source-verified.
- A multi-day sleep (`end_day {wake_in_days: N}`) for the same reason: it advances N x 4 phases through the full tick. Parser and bounds were probed/read instead.
- Bankruptcy-gate bypass attempts (needs a bankrupt run).
- A store-backed replay of phase commits (SQLite round trip).
- No `bun test`, coverage, golden, `check` chain or benchmark script; no live model provider.
