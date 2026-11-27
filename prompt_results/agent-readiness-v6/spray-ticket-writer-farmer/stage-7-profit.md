# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ticket-driven costs | spray_field | effect data carries ticket fields | `postWorkOrderCosts` via scheduler | `runScheduler` | ledger entries | n/a | balanced posting | scheduler/index.ts:1691, ledger.ts:141 | source-verified |
| Harvest and sale gates | sell_spot / settle_elevator | markets.ts, logistics.ts | `settledLotPriceCents` (market-sale-paths.ts:205) | n/a | graded lots, residue | n/a | dual-basis NAV | market-sale-paths.ts, scoring.ts:968 | source-verified |
| Year boundary and invariants | end_day | clockToolEntries | `assertStateInvariants` | fixed system order | snapshots | n/a | scoreFarmRun | invariants.ts:104, scoring.ts | source-verified |
| Persona A/B | n/a | No complete-vs-vague ticket fixed-seed A/B | n/a | n/a | n/a | n/a | committed reference unprofitable seeds 1–3 | README.md:3 | committed-artifact |

## Complete source trace

Ticket effects reach cash through the spray multiplier in `crop-operations.ts` and reach quality through the same completion path; sale outlets consume graded lots and residue gates. A second spray cycle is mechanically reachable, and year-boundary invariants are checked. But no complete-vs-vague or breached-vs-stopped persona A/B is published, and the only fixed-seed reference is unprofitable on all published seeds. Economic viability is therefore not verifiable from source.

## Stage findings

- No finding ID: persona profitability unproven.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
