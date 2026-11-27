# Stage 7 — Profit

**Stage verdict:** Not verifiable · **Technical:** Not verifiable · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Whether a recorded 365-day contract year pays the premium above seed, nitrogen, isolation, cleanout, compliance, storage and delivery costs; second conforming/failed-lot cycle; terminal invariants and scoring.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — economics is a cross-stage result, not its own tool` | no separate registry entry | source-verified |
| Provider schema / fallback / aliases | `N/A` | no profit-only schema | source-verified |
| Dispatcher validation | `N/A` | no profit-only validation | source-verified |
| Handler | `get_profit_levers + settlement tools` | levers enumerate prerequisites; cash is posted by settlement handlers | source-verified |
| Engine mutation | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | premium/feed arithmetic source-derived | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` | Night delivery and sale settlement run in fixed order | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | invariants re-run on ticks and persisted reads | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | NAV/payables shown to agent | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun` | NAV buckets include cash and inventory value; no persona-specific band | source-verified |

## Positive path

A conforming second cycle can be traced through the same handlers and settlement arithmetic; scoring includes cash and lot value so premium income is not dropped from NAV.

## Negative / guard path

No fixed-seed persona season was run. Root README/CHANGELOG reference-year figures are committed artifacts for a different scripted driver and cannot prove this enterprise profitable on any seed.

## Exact citations

- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `README.md (committed-artifact; not persona evidence)`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
