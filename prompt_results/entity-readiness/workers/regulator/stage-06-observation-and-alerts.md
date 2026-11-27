# Stage 6: Observation and alerts

## Claim under audit

Verify status tools and `buildObservation` disclose regulator standing band and the next enabling tool.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `get_reputation` tool | source-verified | `get_reputation` (`community.ts:289-352`) is a `domain:'community'`, `phase:'*'` tool accepting `counterpartyId`/`counterparty_id`/`id`; for a plain id it returns the persisted record plus `band` (`:332-341`); for `neighbour:<id>` it overrides `score` with `neighbour.standing` (`:304-330`). With no id it returns `reputationReport(state)` plus `communityReport(state)` (`:343-350`). |
| `buildObservation` standing slices | source-verified | `buildObservation`'s sales view publishes a `buyerStanding` slice built from every persisted counterparty with `score`, `band`, `priceMultiplier` and `enablingTool:'get_market_standing'` (`observe-views.ts:1019-1028`); the full `reputation` slice is included in the observation payload (`:3112-3125,3458`). A `get_market_standing` tool is registered at `tools/registry/market-channels.ts:311`. |
| `marketRhythmAlerts` only warns for opt-in report days (`market-rhythm.ts:169-192`); compliance notices are posted by `compliance.ts:483-490`. | source-verified | Regulator standing is observable but has no dedicated deadline alert tool. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observation | `get_reputation` / `get_market_standing` | phase `*` | read persisted record | none | read-only | `get_reputation` band, `buyerStanding` slice | none | `community.ts:289-352`, `observe-views.ts:1019-1028` | source-verified |

## Verdict

**Partially functional (observation).** Standing/band/multiplier are visible source-verified; there is no regulator-specific deadline or enabling-tool alert distinct from generic compliance notices. No runtime probe.

## Findings raised by this stage

### R-02 — Low — No regulator-specific status slice in observation

The generic `buyerStanding` slice lists every counterparty, but no view aggregates regulator score, band, open obligations or the next filing action.

**Fix:** Add a `regulatorStanding` slice in `observe-views.ts` sourced from `getReputationScore(state, COUNTERPARTY.regulator)` plus due filing ids.

**Positive regression:** A late filing appears in observation with score, band and the filing enabling tool.

**Negative regression:** A late filing remains invisible except in notices; test must fail after fix.

## Regression scenarios

Positive: after a violation, `get_reputation(regulator)` shows a lower band. Negative: an unseen regulator key shows neutral, not the modified score.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
