# Stage 2: Discovery and interaction

## Claim under audit

Verify discovery of `regulator` and a real compliance interaction through a public tool (filing/inspection/violation).

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `get_reputation` tool | source-verified | `get_reputation` (`community.ts:289-352`) is a `domain:'community'`, `phase:'*'` tool accepting `counterpartyId`/`counterparty_id`/`id`; for a plain id it returns the persisted record plus `band` (`:332-341`); for `neighbour:<id>` it overrides `score` with `neighbour.standing` (`:304-330`). With no id it returns `reputationReport(state)` plus `communityReport(state)` (`:343-350`). |
| `buildObservation` standing slices | source-verified | `buildObservation`'s sales view publishes a `buyerStanding` slice built from every persisted counterparty with `score`, `band`, `priceMultiplier` and `enablingTool:'get_market_standing'` (`observe-views.ts:1019-1028`); the full `reputation` slice is included in the observation payload (`:3112-3125,3458`). A `get_market_standing` tool is registered at `tools/registry/market-channels.ts:311`. |
| `recordViolation` is imported by `tools/registry/markets.ts:13`; compliance filings are exposed through compliance registry tools; `inspectionLotteryNight` calls `recordViolationReputation` (`finance/compliance-night.ts:119`). | source-verified | Violation writes are reachable from tool and Night paths. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Discover | `get_reputation`, `get_market_standing` | phase `*`, single entries | read persisted record | none | read-only | band + next enabling tool | none | `community.ts#communityToolEntries` | source-verified |
| Interact | compliance filing / inspection tools | registry single entries | `recordViolation` → `recordViolationReputation` (`compliance.ts:369-373,489`); Night `inspectionLotteryNight` (`compliance-night.ts:119`) | finance Night composer (`finance-system.ts:135`) | `state.reputation.counterparties['regulator']` + violation marks | COMPLIANCE_AUDIT_FINDING notice | penalty ledger posting; regulator score itself is not NAV-valued | `compliance.ts#recordViolationReputation`, `finance/compliance-night.ts` | source-verified |

## Verdict

**Fully functional (interaction).** Source-verified tool and Night writers with notices and penalties. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: file late and observe a single regulator hit plus penalty notice. Negative: file on time and assert no hit.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
