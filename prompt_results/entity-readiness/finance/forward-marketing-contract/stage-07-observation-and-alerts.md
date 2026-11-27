# Stage 07 — Observation and alerts

**Verdict: Partial (FWD-01/FWD-02/FWD-03).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `get_contract_terms` discloses position, terms, deadline, enabling tool | `tools/registry/quotes.ts#getContractTerms:639-683` | Filters by `contractId` or `status==='open'`; publishes `offerCents`, `feeBands`, `claim`, enabling tools | S |
| `buildObservation` discloses deadlines and alerts | `finance.ts#namedDeadlines:219-235`, `engine/observe.ts#buildObservation` | Contract delivery and appeal deadlines in 60-day wall (FWD-03 year gate) | S |
| State-derived vs caller labels | `quotes.ts:658-671` | `spot = marketPrice(state.market,'corn')` for every contract; `forceMajeureClaimStatus({filed: input.filed===true, inspectorSignoff:..., weatherRecord:...})` takes caller booleans | S |

## Complete trace

- **Tool / schema**: `get_contract_terms` (`'*'`, readOnly), `get_contract_settlement` (`'*'`, readOnly); `contractId`/`contract_id` alias accepted.
- **Handler / engine read**: `quotes.ts:649-681`; no mutation.
- **Scheduler / Night caller**: none (observation rebuilt per provider round).
- **Persistence / invariants**: read-only.
- **Observation / alert**: `CONTRACT_DEFAULT` notice with appeal deadline (`finance.ts:228-235`).
- **Ledger / NAV**: settlement ticket read (`get_contract_settlement:685-720`).
- **Finding FWD-02 (Medium)**: the claim block in `get_contract_terms` is a caller-labeled hypothetical. Fix: derive from persisted `programsState.applications` / notice stamps (CA `marketing-contracts.ts#appealEvidenceSatisfied`) and echo any caller flags under `ignoredArgs`.
- **Positive regression**: a filed, signed-off, weather-recorded state yields `not_denied`; negative: caller flags without state stamps yield `not_filed` and are echoed as ignored.
- **Evidence class**: S; no runtime probe.
