# Verification - adaptive strategy-switching farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Verified in source

| Check | Result |
| --- | --- |
| System set assembled from catalog, not domains | `src/farmbench/engine/facade.ts:300-340`; `systems.ts#createStandardSystems`, `#standardSystemNames` |
| Canonical order and fixed names | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `runTick` |
| Domain activation/deactivation | `active-domains.ts:11-35,109-118` |
| Farm plan one-per-year, amend, latest revision | `farm-plan.ts:94-224` |
| Opportunity slice drops phantom tools | `profit-opportunities.ts:1031-1066` |
| Bee establishment is real and ledgered | `registry-livestock-bees.ts:273-340` |
| Poultry action enum is real | `tools/registry/poultry.ts:27-40` |
| Lease and land pivots materialize fields | `tools/registry/leases.ts:395-520,819-...` |
| Hire/fire, machine buy/sell guards | `tools/registry/labor.ts:1060-1125`; `tools/registry/machinery.ts:1490-1530` |
| Resume gates engine-observed, 21-day cap, sunk-cost cancel | `engine/scheduler/carry-over.ts:96-106,160-300,665-800` |
| Retirement gaps | `diversification.ts:668-706` (F15-02, AS-02) |
| `advance_one_day` dispatcher special case | `runner/dispatcher.ts:1375-1450`; `tools/registry/labor.ts:877-891` (AS-01) |
| Mixed-domain invariants on Night-close ticks | `facade.ts:333-340`; `state/invariants.ts#assertStateInvariants` |
| NAV across opening/terminal | `state/nav.ts:54-68`; `scoring.ts#scoreFarmRun` |

## Not verified

- No dispatcher probe and no 365-day run: pivot outcomes and profitability.
- Whether a pivot's alerts always precede the window at runtime.
- Whether a retired enterprise's stale scheduled items fire without error
  (the code has no referential invariant on them).
- The apiary contract cash reversal (AS-02) is read, not exercised.

## Environment limitations

- `lat` CLI not on `PATH`; `lat_search` returned no results, so docs were read
  directly.
- Batch rules forbid the test suite and check chain.

## Evidence summary

Strongest: fixed canonical system set and the carry-over resume chain.
Weakest: retirement settlement and any runtime/profitability claim.
