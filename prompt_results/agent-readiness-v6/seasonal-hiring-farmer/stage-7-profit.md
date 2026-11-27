# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Crew cost channels | hire_worker, pay_payroll | labor.ts, labor-payroll.ts | Hiring cost, wages, comp, penalties all post to ledger | Night finance/operations | worker pay seam | n/a | balanced postings | postLedgerEntry, accountBalanceCents | source-verified |
| Capacity effect | get_action_capacity | `capacityResourcesForState` | Hired hands create scheduler slots | `runScheduler` | crew resources | readout | labour charge | capacity.ts:194 | source-verified |
| Year boundary and invariants | end_day | clock tools | `assertStateInvariants`, `assertFoundationSeams` | fixed system order | payroll state survives year rollover | n/a | scoreFarmRun | invariants.ts:104, invariants-foundation.ts:38 | source-verified |
| Persona A/B | n/a | No thin-vs-timely crew A/B | n/a | n/a | n/a | n/a | committed reference unprofitable seeds 1–3 | README.md:3 | committed-artifact |

## Complete source trace

All hiring cost channels reach the ledger once and the Night passes age obligations; hired hands bind real scheduler capacity. A second peak/hire cycle is reachable and payroll state is structurally checked at year boundaries. Without a fixed-seed thin-versus-timely A/B, economic viability for this narrow strategy remains unverified.

## Stage findings

- No finding ID: persona profitability unproven.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
