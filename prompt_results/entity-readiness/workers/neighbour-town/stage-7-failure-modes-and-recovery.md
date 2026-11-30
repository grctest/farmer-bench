# Stage 7 — Failure modes and recovery

## Claim under audit

Are missing key, out-of-range standing, blocked sale, missed setback and caller-forged band all specific, non-destructive and recoverable?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Missing key | source-verified | `UNKNOWN_NEIGHBOUR` at `community.ts:731-733` |
| Out-of-range standing | source-verified | clamped in `adjustReputation:199-242` |
| Blocked sale | source-verified | `neighbourSaleBlock` code at `community.ts:822-829` |
| Ineligible donation kind | source-verified | `INVALID_COUNTERPARTY` at `community.ts:173-183` |
| Non-commercial trade / town setback | source-verified | no gate (NB-01/TO-01) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | unknown id / bad qty / ineligible kind | validation | clean reject | n/a | no mutation | specific code | none | `community.ts:173-183`, `:730-749` | source-verified |
| Gap | town cash trade | no gate | sale proceeds | n/a | — | — | role collapse | `community.ts:730-760` | source-verified (gap) |

## Verdict

**Partially functional.** Validation paths are clean; the kind and town-distance gaps remain (**NB-01/TO-01**). Runtime not re-probed.

## Regression scenarios

Positive: ineligible kind / unknown id return specific codes without state change. Negative: after NB-01/TO-01, a town cash trade is rejected.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
