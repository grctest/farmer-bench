# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a 365-day service year repays machinery, fuel, upkeep, travel, labour, cancellations and late liabilities within ancillary caps; second job cycle; terminal ledger/NAV/invariants.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is cross-stage` | no dedicated tool | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `accept_custom_job / record_ancillary_income / machinery tools` | cash effects post through handlers | source-verified |
| Engine mutation | `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents / #customWorkLateLiabilityCents` | margin and liability source-derived | source-verified |
| Scheduler / Night caller | `N/A — no full-season service driver` | no persona probe | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | validates ledger/cash consistency on ticks | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | payable wall and postings shown | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV includes cash and machine buckets | source-verified |

## Positive path

The cash, custom_work, losses and machine cost postings are all visible to NAV, so a profitable service season would be scored if one were run.

## Negative / guard path

No fixed-seed service season was run; not verifiable. The uncharged future bookings and missing standing effects (V26-01/02) would distort any measured margin.

## Exact citations

- `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
