# Stage 2: market timing

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| hire_worker schema | hire_worker action=hire | labor.ts:317; M/A/E; role/index/seasonPhase/skill/wage/shift/reliability aliases | `hireMarketCandidate`, surge and hiring cost posting | n/a | new worker on worker seam | enabling hints on rejection | hiring cost ledger | laborToolEntries, labour-management.ts | source-verified |
| Seeded pool and surge | get_hire_market | Pool size 6–16 by phase | `hireSurgeMultiplier`, `hiringCostCents` | n/a | no mutation | week index in readout | n/a | labour-management.ts:614,619,677 | source-verified |
| Caller defaults vs candidate binding | hire_worker | Skill capped at weekly ceiling; reliability/no-show caller-authored | `marketCandidate` used only when overrides absent | n/a | worker record | n/a | cost depends on reliability | labor.ts:395-531 | source-verified |
| Duplicate/headcount guards | hire_worker | Unique id high-water mark | Rejects duplicate/over-cap before cash debit | n/a | worker seam invariant | specific code | no double charge | labour-management.ts, invariants.ts | source-verified |

## Complete source trace

The hire handler draws `marketIndex` from a seeded week/phase pool, caps declared skill at the weekly maximum (`labor.ts:395-422`), but takes reliability and no-show directly (H-02). Surge pricing and hiring cost post to the ledger. Headcount caps and unique ids are enforced before cash moves. No runtime probe was run, so the exact cost of a peak hire is source-derived, not measured.

## Stage findings

- H-02: reliability/no-show are caller-authored without a market ceiling.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
