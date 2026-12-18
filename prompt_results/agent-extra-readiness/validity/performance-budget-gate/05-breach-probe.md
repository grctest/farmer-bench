# Stage 5 - Breach probe

**Question:** inflate one sampled p95 past the tolerance; does `comparePerformanceProfile` report a failure?

Operator constraint: no benchmark or season simulation was run. Instead the pure comparison functions were imported in a one-off `bun -e` process (no engine tick) and fed synthetic profiles.

## Probe

Input: a profile with all seven `REQUIRED_PROFILE_LABELS`, each at `p95Ms: 1`, then variants.

```json
{
  "ok":       { "pass": true,  "failures": [] },
  "inflated": { "pass": false, "failures": ["scoring_full: p95 10000ms > 750ms"] },
  "empty":    { "pass": false, "failures": [
    "scoring_full: required sample missing",
    "grid_night_close: required sample missing",
    "phase_commit: required sample missing",
    "archive_write: required sample missing",
    "archive_verify: required sample missing",
    "manifest_write: required sample missing",
    "provider_day: required sample missing" ] }
}
```

(`scoring_full` baseline 250 ms x `toleranceMultiplier` 3 = 750 ms.)

## What works

- An inflated p95 is reported with the label, the observed value and the limit - a specific, actionable failure string, not a bare boolean.
- An empty/truncated profile fails closed. `REQUIRED_PROFILE_LABELS` is used by `requiredProfileFailures` (lines 738-757), so the earlier "empty profile passes" shape is no longer present.
- A parity mismatch is likewise turned into a failure line naming the shard count and both digests (`comparePerformanceProfile`, lines 766-774).
- `scripts/validity-gates.ts#runProfile` returns exit 1 when the comparison fails (line 332), and `scripts/validity-gates.ts#runCollection` returns 1 when `publishable` is false (line 708), where `publishable` includes `performanceParity.pass` (lines 686-687).

## What is broken/missing

**L-1 (Low): `performanceProfileGate` is dead surface.** `src/farmbench/validity/performance.ts#performanceProfileGate` (lines 872-881) wraps the comparison with a `strict` flag, but `rg` finds no caller anywhere in `src/`, `scripts/` or `tests/` - only the definition. The docs describe it as the public wrapper (`lat.md/validity.md` § *Performance profile evidence*), yet nothing distinguishes its advisory output from the gate actually used in `runCollection`.

## Fix

- L-1: either call `performanceProfileGate(profile, { strict: true })` from `scripts/validity-gates.ts#runProfile` / `#runCollection`, or remove the wrapper and the doc sentence.
