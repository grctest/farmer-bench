# Stage 5 — Reputation consequences

## Claim under audit

Does a later interaction read the updated regulator standing, and is same-day double-hitting actually suppressed?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `buyer-standing.ts#regulatorComplianceFactor:63-72` | source-verified | later reads consume regulator score |
| `reputation.ts#adjustReputation:212-222` | source-verified | suppression requires `reason === kind` or `reason.startsWith(kind + ' ')` |
| `reputation.ts#recordViolationReputation:277-290` | source-verified | passes reason `violation: <kind>`, mark key `<kind>` (never matches) |
| `compliance.ts#sweepComplianceFilings` | source-verified | reports but does not re-apply schedule delta (avoids practical double-count) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | later sale | regulator score read | adjusted quote | n/a | score persists | quote | sale ledger | `buyer-standing.ts:100-116` | source-verified |
| Gap | same-day repeat | reason/key mismatch | second hit applies | Night | mark overwritten | — | −8 not −4 | `reputation.ts:217-220`, `:281,289` | source-verified (gap) |

## Verdict

**Partially functional.** Standing is read correctly; the one-hit-per-day seam is unreachable (**R-01**), though no observed money exploit because the filing path avoids a second write. Runtime not re-probed.

## Regression scenarios

Positive: two same-day `recordViolationReputation` calls apply one −4 hit after R-01. Negative: two calls currently apply −8; test must fail after fix.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
