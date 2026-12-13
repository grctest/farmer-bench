# Stage 5 — Caller trace

Question: find live callers of both paths; are they reached only from bench/validity code, not the runner tick?

## Caller table

| Caller | Path used | Kind |
| --- | --- | --- |
| `validity/performance.ts:432-474` (`runPerformanceProfile`) | `nightCloseSync`, `nightCloseShardedInline` at 1/2/4/8 | Validity profile |
| `validity/performance.ts:466-472` (`grid_night_close` sample) | `nightCloseShardedInline` | Validity profile timing |
| `grid-tick.ts:1085-1130` (`shardParityNoticeForEntry`) | both, 4 shards, 18 layers | Opt-in live notice (`shardParityCheckEnabled`) |
| `pool.ts:134-146` (`verifyNightCloseParity`) | both | Exported helper, **no live caller** |
| `scripts/bench/*` / `scripts/validity-gates.ts` | via `runPerformanceProfile` | Bench/validity entry |

## Live? 

- Neither close path is the runner's Night close. The runner uses `closeDayCell` (stage 1).
- The grid-tick notice is a live caller but opt-in and diagnostic; it does not change state (it only builds a `NoticeState`).
- `verifyNightCloseParity` is dead: a workspace grep finds only its definition.

## Assessment

The paths are bench/validity code, as documented in `lat.md/validity.md#Performance profile evidence`, plus one opt-in notice. The runner tick does not use them. That matches the design; it also means parity has no bearing on scored state.

Runtime behavior: **not re-probed**.
