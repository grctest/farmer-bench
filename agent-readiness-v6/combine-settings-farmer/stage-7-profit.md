# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day year rewards tuned machines and punishes wrong headers, rocks, poor timing and downtime through saleable bushels and real costs; second harvest/settings cycle; terminal ledger, inventory, NAV and invariants.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `harvest_field / repair / refuel handlers` | costs and revenue post via handlers | source-verified |
| Engine mutation | `src/farmbench/engine/harvest.ts#combineLossFromSettings / #rockIngestionOutcome` | loss/damage math source-derived | source-verified |
| Scheduler / Night caller | `N/A — no full-season tuning driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | work-order/lot/ledger invariants checked | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | NAV and repair state shown | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes cash, machines and inventory | source-verified |

## Positive path

Settings, repair and fuel costs plus grade-adjusted lot value all have posting paths into NAV, so a probed season could measure a tuning advantage.

## Negative / guard path

No fixed-seed tuning season was run; V32-01 would overstate loss and understate saleable bushels.

## Exact citations

- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
