# Stage 6: Observation and alerts

## Claim under audit

Verify the status tools and `buildObservation` disclose processor standing band, next enabling tool and any consequential notice.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `get_reputation` tool | source-verified | `get_reputation` (`community.ts:289-352`) is a `domain:'community'`, `phase:'*'` tool accepting `counterpartyId`/`counterparty_id`/`id`; for a plain id it returns the persisted record plus `band` (`:332-341`); for `neighbour:<id>` it overrides `score` with `neighbour.standing` (`:304-330`). With no id it returns `reputationReport(state)` plus `communityReport(state)` (`:343-350`). |
| `buildObservation` standing slices | source-verified | `buildObservation`'s sales view publishes a `buyerStanding` slice built from every persisted counterparty with `score`, `band`, `priceMultiplier` and `enablingTool:'get_market_standing'` (`observe-views.ts:1019-1028`); the full `reputation` slice is included in the observation payload (`:3112-3125,3458`). A `get_market_standing` tool is registered at `tools/registry/market-channels.ts:311`. |
| `observe-views.ts:854-871` builds a culls slice with `readQuoteCentsPerHead` derived from the processor band and `enablingTool:'send_to_processing'`. | source-verified | Processor standing is visible in the sales observation slice. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observation | `get_reputation`, `get_market_standing` (phase `*`) | single entries, provider-visible | `getCounterpartyReputation` / `getBuyerStanding` | none | read-only | `get_reputation` band + observation `buyerStanding`/`culls` slices | none | `community.ts#communityToolEntries`, `observe-views.ts#buildObservation` | source-verified |

## Verdict

**Partially functional (observation).** Standing, band, multiplier and the next enabling tool are disclosed source-verified; no processor-specific deadline or alert exists. No runtime probe.

## Findings raised by this stage

### P-05 — Low — Observation uses a band-derived quote, not the live multiplier

`observe-views.ts:858` uses `buyerStandingPriceMultiplier(band)` for culls, while settlement uses `getBuyerStanding(...).priceMultiplier` (`registry/markets.ts:1345`). Within a band the two can differ, so the displayed quote may not equal the realized one.

**Fix:** Use `getBuyerStanding(state, COUNTERPARTY.processor).priceMultiplier` in the culls slice.

**Positive regression:** Assert displayed and realized per-head quote match for a mid-band score.

**Negative regression:** Set a mid-band score where the two helpers differ and assert the observation is stale; test must fail after fix.

## Regression scenarios

Positive: lower processor score to 'watch' and see the band, multiplier and `send_to_processing` enabling tool in observation. Negative: query an unseen counterparty and expect the neutral fallback, not processor's record.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
