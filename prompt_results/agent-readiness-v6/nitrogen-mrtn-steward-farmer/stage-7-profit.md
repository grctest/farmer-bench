# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day year rewards right-rate/right-time nitrogen and punishes over-application through cost, loss and quality; second application/harvest cycle; terminal nutrient mass balance, ledger, NAV and invariants.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `fertilise_field / harvest_field / sale tools` | costs and revenue post via handlers | source-verified |
| Engine mutation | `src/farmbench/engine/soil.ts#nutrientMassBalance / #nutrientSufficiency` | mass balance and sufficiency source-derived | source-verified |
| Scheduler / Night caller | `N/A — no full-season nutrient driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | pool and ledger invariants checked | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | balances surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes cash and stands | source-verified |

## Positive path

Fertilizer cost, soil pools, uptake and graded value all have source paths into NAV, so a probed season could measure a right-rate advantage.

## Negative / guard path

No fixed-seed fertility season was run; V29-01/02 mean the guidance an agent follows is not the credit-adjusted rate the engine applies.

## Exact citations

- `src/farmbench/engine/soil.ts#nutrientMassBalance`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
