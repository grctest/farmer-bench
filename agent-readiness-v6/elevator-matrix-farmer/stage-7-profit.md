# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day year rewards net-of-haul destination choice and punishes delay, wet grain, defects and missed windows through real postings; second load; terminal ledger, inventory, NAV and invariants.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `haul_load / settle_elevator / sell_spot handlers` | freight and cash post through handlers | source-verified |
| Engine mutation | `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents / #elevatorSettlementWithReputation` | net-of-haul price source-derived | source-verified |
| Scheduler / Night caller | `N/A — no full-season delivery driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | lot/ledger invariants checked | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | NAV and queue state shown | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes cash and inventory | source-verified |

## Positive path

Freight, dockage, shrink, penalties and cash all have posting paths into NAV, so a probed season could measure an elevator choice advantage.

## Negative / guard path

No fixed-seed delivery season was run; V30-01/02 mean some outlets would not reflect the full penalty set.

## Exact citations

- `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
