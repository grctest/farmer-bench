# Stage 7 — Failure modes and recovery

## Claim under audit

Are a missing counterparty key, out-of-range standing, blocked sale, missed lease notice and caller-forged band specific, non-destructive and recoverable?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Missing key | source-verified | neutral 50 fallback in `landlordReputationKey`/`getReputationScore` |
| Out-of-range standing | source-verified | clamped in `adjustReputation:199-242` |
| Blocked sale | source-verified | `neighbourSaleBlock` code (`community.ts:822-829`) |
| Missed lease notice | source-verified | `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (`lease-shared.ts:17-27`) |
| Cash-less clawback / wrong key | source-verified | no-op at `lease-engine.ts:1319`; generic key at `advanced-systems.ts:387` |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | out-of-range / forged band | clamp + state read | clean | n/a | no corruption | band | — | `reputation.ts:199-242` | source-verified |
| Gap | zero-cash breach | clawback caps at cash | no-op | Night | no payable | notice only | no clawback | `lease-engine.ts:1315-1319` | source-verified (gap) |
| Gap | non-commercial trade | no kind gate | sale proceeds | n/a | — | — | role collapse | `community.ts:730-760` | source-verified (gap) |

## Verdict

**Partially functional.** Clamp/fallback guards are clean; cash-capped clawback (**LH-02**), wrong key (**LH-01**) and kind gap (**NB-01**) remain. Runtime not re-probed.

## Regression scenarios

Positive: out-of-range/forged inputs leave state clean. Negative: after LH-01/LH-02, a zero-cash breach posts a payable and negotiation uses named key.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LH-01`, `LH-02`. No runtime provider or full suite was run.
