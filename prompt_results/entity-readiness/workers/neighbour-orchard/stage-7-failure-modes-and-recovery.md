# Stage 7 — Failure modes and recovery

## Claim under audit

Are a missing counterparty key, out-of-range standing, blocked sale on low standing, missed lease notice and caller-forged band all specific, non-destructive and recoverable?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Missing key | source-verified | `UNKNOWN_NEIGHBOUR` at `community.ts:731-733`; neutral fallback in reputation readers |
| Out-of-range standing | source-verified | clamped in `adjustReputation:199-242` and `bounded()` in scoring |
| Blocked sale on low standing | source-verified | `neighbourSaleBlock` returns specific block code (`:822-829`) |
| Caller-forged band | source-verified | band/multiplier derived from state in `getBuyerStanding`; caller args ignored |
| Non-commercial trade | source-verified | no kind gate — gap (NB-01) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | unknown neighbour | id lookup | clean reject | n/a | no mutation | `UNKNOWN_NEIGHBOUR` | none | `community.ts:730-733` | source-verified |
| Guard | bad quantity/product | validation | clean reject | n/a | no mutation | `VALIDATION_ERROR` | none | `community.ts:734-749` | source-verified |
| Gap | non-commercial kind | no gate | sale proceeds | n/a | — | — | cash to wrong role | `community.ts:730-756` | source-verified (gap) |

## Verdict

**Partially functional.** Validation/rejection paths are specific and recoverable; the role-boundary gap remains (**NB-01**). Runtime not re-probed.

## Regression scenarios

Positive: a bad id or quantity returns a specific code with no state change. Negative: after NB-01, a town/water-body trade is rejected without mutating cash or inventory.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
