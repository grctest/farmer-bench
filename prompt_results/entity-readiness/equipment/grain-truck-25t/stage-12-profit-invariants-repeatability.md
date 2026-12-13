# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants run on post-invoke state | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` (post-invoke) | source-verified |
| Machinery NAV scored | `src/farmbench/engine/scoring.ts` (machinery bucket) | source-verified |
| Tick ordering / Night passes | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; repair idempotency `#repairCompletionKey` | source-verified |
| Observations | `src/farmbench/engine/observe.ts#buildObservation`; `get_machinery_status` | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Capital: 4,000,000 c new (or 2,100,000 c used) + freight, fuel, service, repair, lay-up; exit via sale (condition x haircut) or auction (gross x 0.97 - 15,000 c).
- Revenue: elevator settlement at market price with grade/drying/shrink dockage minus 3 c/bu handling and freight at 185 c/km/load.
- Hours and kilometres persist across a year boundary (`engineHours`, `odometerKm`, `lastServiceEngineHours`); the 500 km clock resets only on service.

## Why not verifiable

- RULES.md forbids running the full suite or a dispatcher probe in this batch, so no 365-day fixed-seed run was executed.
- Technical support and economic viability are therefore reported separately: technical wiring is source-verified; economic viability is **not established**.
- Guard paths (mud, frost, overweight, empty tank, breakdown, cold start) are documented as source-verified code paths, not exercised.
