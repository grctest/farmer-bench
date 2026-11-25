# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day year rewards dry grain and punishes wet handling through fuel, shrink, dockage and spoilage; second wet/dry cycle; terminal lot quantities, ledger, NAV and invariants.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `manage_storage / harvest_field / sale handlers` | costs and revenue post via handlers | source-verified |
| Engine mutation | `src/farmbench/engine/drying.ts#estimateDrying / #grainNightShrinkLoss` | shrink/fuel/cost math source-derived | source-verified |
| Scheduler / Night caller | `N/A — no full-season moisture driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | lot quantity and ledger invariants checked | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | NAV and lot state shown | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes cash and inventory | source-verified |

## Positive path

Drying cost, shrink, spoilage and grade all have posting paths into NAV, so a probed season could show a dry-grain advantage.

## Negative / guard path

No fixed-seed moisture season was run; V31-01 means drying cost is not credibly derived from state.

## Exact citations

- `src/farmbench/engine/drying.ts#estimateDrying`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
