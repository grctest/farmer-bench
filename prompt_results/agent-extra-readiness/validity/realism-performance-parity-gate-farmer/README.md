# The realism-performance-parity-gate farmer

Audit of `prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md` against the current tree on 2026-12-30. Lens: enabling realism must stay inside the published performance budgets without changing `standard` run hashes, and a budget must not be met by dropping a constraint.

## Verdict

**Conditional fail — the comparison helpers are real and fail-closed, but the published realism performance case is a 1,024-cell synthetic close and `standard` hash parity is computed only in `--self-check`, not in the release/publish path.**

> **Post-implementation note (2027-01-01):** this audit verdict is historical. Every finding was implemented and verified; see [Implementation status](#implementation-status-2027-01-01) below and [findings-and-fixes.md](findings-and-fixes.md).

- Seed-1 ruleset parity passes (`hashIdentical: true`, `navIdentical: true`, NAV `22,137,700` -> `22,138,234` at 4 ticks), but its only live caller is `scripts/validity-gates.ts#runSelfCheck`; `runCollection` (the release step) omits it from `publishable`.
- `grid_night_close` in `runPerformanceProfile` measures a 1,024-cell, 1-layer synthetic raster and reports p95 1 ms against a 300 ms limit. The live seed-1 field is 200 x 809 cells with 18 layers, and the live Night path is `applyGridTickToState`, not `pool.ts`.
- The live `tick` budget is 50 ms (`provisional: true`) while one seed-1 `endPhase` measured **2,926 ms**; `checkBudget` returns `pass: false`, so `runPerformanceSuite` is permanently red on this hardware rather than regression-sensitive.
- The profile artifact carries platform/CPU/load metadata and p95 percentiles, but no seed, catalog hash, spatial config, or state-hash parity proof; its only parity proof is the synthetic night-close scalar digest.
- Regression comparison mechanics work: injected p95 overshoot (301 ms > 300 ms), parity mismatch, and a missing required label all fail; an unlabelled extra label is skipped in default mode and rejected in strict mode.

## Implementation status (2027-01-01)

**All nine findings in [findings-and-fixes.md](findings-and-fixes.md) are implemented and verified.**

- Ruleset parity is now a release gate: `runPerformanceProfile` embeds `checkRulesetParity({seed:'1'})` in the profile and `runCollection` folds `rulesetParity.pass` into `publishable`; the profile gate fails closed when parity is missing or failing.
- The published realism case now includes a live-scale `grid_live_night_close` label (161,800 cells × 18 layers closed through `closeDayCell`), baselined at 53.64 ms from the committed full-year baseline; the synthetic 1,024-cell fixture remains as the parity fixture only.
- `PERFORMANCE_BUDGETS.tick` is documented as one canonical phase tick (13 live systems) and stays provisional/advisory; a boundary test confirms enforced budgets flip at the limit.
- The profile artifact is identity-bound (`seed`, `catalogHash`, `rulesetId`, `spatial`, `realismDomainsActive`), carries `rulesetParity` and embedded `baselineRows`, and the comparator rejects profiles missing that identity.
- The parity projection is classification-tested over every live state/field key, compares the projected opening hash, and defaults to a 16-tick (four-day) window.
- The live shard-parity check fails closed on a checksum divergence, and shard-count state/layer digest parity is tested at 0/1/2/4/8 shards.
- The aggregate parity record uses a documented `shardCount: 0` sentinel and can no longer replace the required per-shard `parities` array.

The original audit evidence below is preserved verbatim; see the "Implementation status" section appended to [findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md).

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Ruleset parity](01-ruleset-parity.md) | Seed-1 parity passes; not wired into release/publish; bounded 4-tick projection only | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Sharded vs inline](02-sharded-versus-inline.md) | Scalar parity holds at 1/2/4/8 shards; live path does not call these helpers; no state-hash parity | `source-verified`, `runtime-probed`, `docs-verified` |
| [03 Budget coverage](03-budget-coverage.md) | Labels present and required labels fail closed; realism-heavy live path not covered; tick budget stale | `source-verified`, `runtime-probed`, `docs-verified` |
| [04 Regression detection](04-regression-detection.md) | Comparison flags injection/missing-label/parity; realism activation itself is not a regression input | `source-verified`, `runtime-probed` |
| [05 Evidence](05-evidence.md) | Metadata and percentiles present; no seed/catalog/state-hash/before-after proof in the profile | `source-verified`, `runtime-probed`, `docs-verified` |

## Report contents

- [verification.md](verification.md) — anchors, commands, probe results, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- [01-ruleset-parity.md](01-ruleset-parity.md)
- [02-sharded-versus-inline.md](02-sharded-versus-inline.md)
- [03-budget-coverage.md](03-budget-coverage.md)
- [04-regression-detection.md](04-regression-detection.md)
- [05-evidence.md](05-evidence.md)

## Method and scope

- Evidence classes: `docs-verified` (required `lat.md` sections and root `README.md`), `source-verified` (file/symbol/caller chain), `runtime-probed` (bounded seed-1 module and dispatcher probes). No live model provider was invoked.
- Bounded probes only: `checkRulesetParity` at 1 and 4 ticks, shard parity at 1/2/4/8 shards, `runPerformanceProfile({samples: 1, warmupSamples: 0})` (~15 s), and a seed-1 `createRun`/`createSession`/`invokeTool` probe. No full-year or full release-suite job was run.
- The report deliberately keeps the prompt's scope: agentic farming operations and system functionality; home life and post-death succession are out of scope.
