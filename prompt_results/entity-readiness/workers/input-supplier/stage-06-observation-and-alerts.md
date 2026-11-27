# Stage 6: Observation and alerts

## Claim under audit

Verify status tools and `buildObservation` disclose supplier standing band, availability and the next enabling tool.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `get_reputation` tool | source-verified | `get_reputation` (`community.ts:289-352`) is a `domain:'community'`, `phase:'*'` tool accepting `counterpartyId`/`counterparty_id`/`id`; for a plain id it returns the persisted record plus `band` (`:332-341`); for `neighbour:<id>` it overrides `score` with `neighbour.standing` (`:304-330`). With no id it returns `reputationReport(state)` plus `communityReport(state)` (`:343-350`). |
| `buildObservation` standing slices | source-verified | `buildObservation`'s sales view publishes a `buyerStanding` slice built from every persisted counterparty with `score`, `band`, `priceMultiplier` and `enablingTool:'get_market_standing'` (`observe-views.ts:1019-1028`); the full `reputation` slice is included in the observation payload (`:3112-3125,3458`). A `get_market_standing` tool is registered at `tools/registry/market-channels.ts:311`. |
| `get_input_market` returns `supplierStandingScore`, `supplierStandingPriceMultiplier`, stock and rationing context (`registry/markets.ts:1057+`, `input-market.ts:921-924`). | source-verified | Supplier-facing read exposes the live standing and quote. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observation | `get_input_market`, `get_reputation` | phase `*`/registered | read persisted score | none | read-only | band/score/multiplier + enabling tool | none | `registry/markets.ts#get_input_market`, `observe-views.ts:1019` | source-verified |

## Verdict

**Fully functional (observation).** Standing band, multiplier and enabling tools are disclosed source-verified. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: low supplier score surfaces in both reads. Negative: unknown key returns neutral fallback.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
