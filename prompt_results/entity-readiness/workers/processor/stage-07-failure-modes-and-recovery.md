# Stage 7 — Failure modes and recovery

## Claim under audit

Are missing admission data, forgery attempts, rejected welfare/transport and negative standing all specific, non-destructive and recoverable?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Missing weight / unknown carcass | source-verified | `VALIDATION_ERROR` at `markets.ts:1256-1265` |
| Below-floor delivery/transport | source-verified | `DELIVERY_REJECTED` with reasons (`:1336-1370`) |
| Forged grade/weight/multiplier | source-verified | `ignoredArgs` strips them (`:1305-1319`) |
| Invalid payout | source-verified | `INVALID_SALE` (`:1379-1387`) |
| Negative welfare | source-verified | bounded negative processor delta (`reputation.ts:374-378`) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | bad/forged input | admission + validation | clean reject before mutation | n/a | no change | specific code + reasons | no receivable | `markets.ts:1250-1387` | source-verified |
| Guard | negative welfare | bounded delta | processor score docks | n/a | score persists | band | no payout on reject | `reputation.ts:374-378` | source-verified |

## Verdict

**Mostly functional.** Failure paths are specific, non-destructive and recoverable. Runtime not re-probed.

## Regression scenarios

Positive: a rejected delivery leaves herd, ledger and score unchanged. Negative: a forged `grade`/`priceMultiplier` must not change payout.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
