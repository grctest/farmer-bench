# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day irrigated year pays rights, pumping, service, frost protection, winterisation and avoided stress loss; second irrigation cycle; terminal water, ledger, NAV and invariants.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `water, field-work and sale tools` | costs and revenue post through handlers | source-verified |
| Engine mutation | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion / #fieldWaterBudgetView` | water and energy effects source-derived (budget helper unwired) | source-verified |
| Scheduler / Night caller | `N/A — no full-season irrigation driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | water-date invariant enforced | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | NAV and water state shown | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes water-right/cash buckets | source-verified |

## Positive path

Rights capital, pumping cash, repair bills and avoided stress yield all have source paths into NAV/scoring.

## Negative / guard path

No fixed-seed irrigated season was run; profitability and terminal survival remain unverified.

## Exact citations

- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
