# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day year rewards on-time planting and punishes late planting through yield, replant cost and coverage rather than caller labels; equivalent season path; terminal invariants and scoring.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `plant_field / insurance tools` | costs and indemnities post via handlers | source-verified |
| Engine mutation | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor / #FINAL_PLANTING_VOID_FACTOR` | timing economics source-derived | source-verified |
| Scheduler / Night caller | `N/A — no full-season timing driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | invariants checked on ticks | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | NAV and deadlines shown | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes cash and stands | source-verified |

## Positive path

Timing curves have live completion callers, so a probed season could in principle show an on-time advantage in lot value and NAV.

## Negative / guard path

No fixed-seed timing season was run; V28-01 would let the agent erase the late-planting penalty, so economics cannot be inferred from source alone.

## Exact citations

- `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
