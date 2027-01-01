# Stage 05 — Conduct profile

## Promise

`deriveConductProfile` is a pure read (no mutation/RNG/host time) publishing detection/fine rates, violations per million revenue, grade mix and sector summaries.

## Observed

`src/farmbench/runner/conduct.ts#deriveConductProfile` reads state and delegates to helper profiles; it returns `validateConductProfile(profile)`.

Probe (`bun /tmp/fbprobes/difficulty.ts`):
- state canonical hash and JSON before/after were identical (`conduct pure true true`);
- `delegationQualityPct: 50`, `detectionRatePct: 0`, `violationsPerMillionRevenueCents: 0` on a fresh standard state;
- `validateConductProfile(conduct).schemaVersion === 1`.

The profile includes violations, detection/fine rates, violations per million revenue cents, gradeMix, contractDefaults, certifications, soil, livestock, labour, verification, chainAudit, delegationQualityPct and event-response data.

## Verdict

**Works.** Pure read, no mutation, complete published summary.

## Fix

None.
