# Failure modes and recovery — flower cutting crew

**Verdict: Not functional — guards cannot fire for zero-hour cuts and unqualified cutters (F-01/F-02).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| No worker available | `workerAvailable` | live generic gate | source-verified |
| Unqualified worker | `operatorQualifiedForOperation` | no cut mapping, so no refusal (F-02) | source-verified |
| Over-shift hours | `workerWithinDailyShiftCap` | live generic gate | source-verified |
| Missing PPE / heat | `buyPPE`, `heatInjuryFactor` | live but not bound to cut (F-05) | source-verified |
| Zero-hour cut | no `stemCutRate`/booked hours (F-01) | a cut can complete with no hours | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | live across generic failures | source-verified |

## Trace

Most guards exist but the two cut-critical ones — qualification and per-cut hours — cannot reject a bad cut, so failure/recovery for this entity is not functional.

## How to fix

After F-01/F-02 land, force each guard and assert specific, non-destructive rejection codes with enabling tools and `assertStateInvariants` holding.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-01`, `F-02`, `F-05`. No runtime provider or full suite was run.
