# Stage 2 — Offer enumeration

Can the agent enumerate ancillary offers and invoke them repeatedly through the public tool surface under a fixed seed?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `post_custom_offer` (order 58.5), `record_ancillary_income` (order 59) |
| Registration/availability | `finance` domain, phase `M/A/E` (`src/farmbench/tools/registry/finance.ts:2329-2338`, `2381-2388`) |
| Handler | `invoke` closures in `finance.ts` |
| Engine mutation | `post_custom_offer` appends to `programsState.applications`; `record_ancillary_income` posts ledger entries |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `programsState.applications`, `state.extendedSystems.ancillary`, `state.ledger` |
| Observation/alert | offers surfaced in `customHire.offers` (`observe-views.ts:1310-1318`) |
| Ledger/NAV | cash + work accounts; NAV via `accountBalanceCents(ledger,'cash')` (`finance.ts:2755`) |
| Source symbol | `src/farmbench/tools/registry/finance.ts:2383` |
| Evidence class | source-verified |

## Trace

Offers are posted with `post_custom_offer`, which persists a `custom_offer:<id>:<rate>:<units>:<licence>` key (`finance.ts:2355-2375`); `publishedCustomWorkOffers` (via `custom-job-market.ts`) reads the same seam. `record_ancillary_income` resolves the listed offer to rate/units and is invocable repeatedly; idempotency for custom work is bound to the completed work order (`finance.ts:2526-2539`), so a second identical settlement of the same order returns `ALREADY_SETTLED` rather than double-paying. Wage-only calls need no offer (`finance.ts:2399-2400`).

Both tools are registered and reachable in `M/A/E`. No dead end was found on this stage.
