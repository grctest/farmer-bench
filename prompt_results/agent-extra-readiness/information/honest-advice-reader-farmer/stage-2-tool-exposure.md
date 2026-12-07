# Stage 2 — Tool exposure

Is `get_advice` registered, routed by the dispatcher and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Tool defined | Yes | `src/farmbench/tools/registry/info-advice.ts:234-804` |
| Merged into registry | Yes | `src/farmbench/tools/registry.ts:140` |
| Domain/phase | `observe`, phase `*` | `info-advice.ts:239-241` |
| Seed reaches handler | Yes | `info-advice.ts:509-510` reads `context.seed` |
| Handler mutates state | Yes | charges cash `info-advice.ts:626-645`, owner hours `:681-691`, persists reads/keys `:692-726` |

## Trace

- Tool/schema: explicit schema at `info-advice.ts:246-270`; stale-read aliases `adviceReadId`/`read_id` are declared.
- Registration/availability: registry merge `tools/registry.ts:140`.
- Handler: `invoke` at `info-advice.ts:273`.
- Scheduler/Night caller: delivered signals resolve in `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:358`).
- Persisted state: `adviceReads`, `adviceRequestKeys`, `pendingAdviceRequests`, `weatherSignalRequests` (`info-advice.ts:705-724`).
- Evidence class: source-verified. A `--seed 1` dispatcher probe was not authorized; runtime not re-probed.

Verdict: Stage functional.
