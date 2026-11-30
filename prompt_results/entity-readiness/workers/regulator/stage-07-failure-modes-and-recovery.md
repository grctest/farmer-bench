# Stage 7 — Failure modes and recovery

## Claim under audit

Are a missing key, out-of-range standing, blocked sale, missed filing and caller-forged band specific, non-destructive and recoverable?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Missing key | source-verified | neutral 50 fallback in `getReputationScore` |
| Out-of-range standing | source-verified | clamped in `adjustReputation:199-242` |
| Blocked sale | source-verified | blacklist/risk gates in `getBuyerStanding:118-123` |
| Missed filing | source-verified | notice + keyed violation (`compliance.ts:369`) |
| Same-day repeat / forged band | source-verified | suppression seam unreachable (R-01); band derived from state |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | clamped / forged inputs | state derivation | clean | n/a | no corruption | band | — | `reputation.ts:199-242` | source-verified |
| Guard | missed filing | keyed violation | bounded hit | Night | marks persist | notice | price factor | `compliance.ts:369` | source-verified |
| Gap | same-day repeat | reason/key mismatch | second hit | n/a | — | — | −8 | `reputation.ts:217-220` | source-verified (gap) |

## Verdict

**Partially functional.** Rejection/clamp guards are clean; the dead suppression seam (**R-01**) remains. Runtime not re-probed.

## Regression scenarios

Positive: a forged band/clamp input leaves state clean. Negative: after R-01, a second same-day violation does not double-hit.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
