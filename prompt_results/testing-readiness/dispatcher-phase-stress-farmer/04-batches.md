# 04 — Batches and transactional rollback

**Docs:** `lat.md/tools.md#Transactional batches`. **Source:** `runner/dispatcher.ts:1627-1741`, `runner/session-snapshot.ts:10-160`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `invokeBatch` with a failing call mid-batch | earlier calls rewritten with `ROLLED_BACK`/`rolledBack:true`/`failedIndex` | guarded |
| Oversized batch | `BATCH_TOO_LARGE` (`:1631-1637`) | guarded |
| Phase advance not final | `PHASE_ADVANCEMENT_NOT_FINAL` (`:1640-1652`) | guarded |
| Persisted rows after failure | `truncateRunAfter(checkpoint)` (`session-snapshot.ts:151-159`) | guarded |
| Telemetry of attempts | `sessionOperatorTelemetry` (`dispatcher.ts:543`) + transcript entries | guarded |

## Verdict

**HELD.** Rollback includes store checkpoint truncation and transcript tail restore; no phantom phases. Transcript entry records error codes (`:897-903`).
