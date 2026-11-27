# Stage 2: Discovery and interaction

## Claim under audit

Verify the agent can discover the supplier standing and initiate a real purchase through a public tool.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `get_reputation` tool | source-verified | `get_reputation` (`community.ts:289-352`) is a `domain:'community'`, `phase:'*'` tool accepting `counterpartyId`/`counterparty_id`/`id`; for a plain id it returns the persisted record plus `band` (`:332-341`); for `neighbour:<id>` it overrides `score` with `neighbour.standing` (`:304-330`). With no id it returns `reputationReport(state)` plus `communityReport(state)` (`:343-350`). |
| `placeInputOrder` is called from `tools/registry/inputs.ts:376`; `get_input_market` is registered at `tools/registry/markets.ts:1057+` and returns supplier standing fields. | source-verified | Purchase and read tools are live. |
| `input-market.ts:913-925` credits standing on `OK`/`PARTIAL_FILL`, reports `supplierStandingScore`, `supplierStandingPriceMultiplier` and `supplierStandingDelta`. | source-verified | Interaction result discloses the standing consequence. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Discover | `get_input_market`, `get_reputation` | provider-visible single entries | read persisted score and catalog quotes | none | read-only | quote, stock, standing fields | none | `registry/markets.ts#get_input_market`, `community.ts:289` | source-verified |
| Purchase | `placeInputOrder` tool (`inputs.ts:376`) | registry entry; phase/domain gated | `supplierOrderFill` posts ledger, schedules ETA; `withSupplierSettlementStanding` credits once | scheduled delivery ETA; no Night standing writer | `state.reputation.counterparties['input_supplier']`; one-shot marker in `programsState.applications` | `PARTIAL_FILL`/`STOCK_OUT` codes with reasons | cash/prepaid ledger posting | `input-market.ts#placeInputOrder`, `#withSupplierSettlementStanding` | source-verified |

## Verdict

**Fully functional (interaction).** Purchase, settlement and standing credit are source-verified. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: buy seed, see `PARTIAL_FILL` or `OK` and a +1/+2 standing delta. Negative: cancel and see −1 with no double credit.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
