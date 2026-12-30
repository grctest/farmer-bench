# 09 — Interaction with fields, herds, machines and staff

## Scope

Verify the accountant consumes persisted ledger, inventory and asset-basis
state and binds no work order, machine, field or herd; no hidden dependency on
machine capacity or labour; and it cannot mutate crop or livestock state.

## Evidence matrix

| Interaction | Source read | Write | Check | Evidence |
|---|---|---|---|---|
| Ledger / cash | `state.finance.cashCents`, `state.ledger` | `postLedgerEntry` (`professional_fees`/`cash`) | consumes persisted ledger | source-verified |
| Inventory | `state.inventory.length` (grounding) | none | read-only | source-verified |
| Asset basis | `taxElectionState(state)` → `recordedPurchaseBasisCents` | writes `tax_election:` marker on reply | **mutates tax state** (ACC-01/02) | source-verified |
| Work orders | none | none | no binding | source-verified |
| Machines | none | none | no binding / no capability gate | source-verified |
| Fields / crops | none | none | no mutation | source-verified |
| Herds / livestock | only checks `state.livestock.length === 0` for health/nutrition topics | none for finance | no mutation; finance works with no herd | source-verified |
| Labour / staff | none | none | no dependency | source-verified |
| Capacity / inventory prerequisite | none on the consultation tool | none | no hidden state | source-verified |
| `accountant` as legal/loan decision | — | does not change loan products or credit rating | — | source-verified |

## Detail

`requestConsultation` reads only the clock, `SPECIALISTS` and
`state.finance.cashCents`; it never touches fields, herds, machines or work
orders. `advanceConsultationNight` reads:

- `taxElectionState(state)` (purchase basis / §179 / MACRS) and
  `measuredTaxIncomeCents(state)` for the deliverables;
- `buildCashFlowReport(state.ledger)` for grounding/suggestion;
- `state.inventory.length` for grounding;
- `SPECIALISTS[request.specialistId]`.

Its writes are: the consultation record, the ledger (fee at booking; reverse
or forfeit at cancel), the reply fields, a `CONSULT_REPLY_READY` notice, and
the `programsState.applications` keys for deliverables. For the accountant it
does not call `adjustReputation` (no counterparty exists), does not create a
work order, and does not mutate fields, crops, herds or machines.

The only hidden dependency on farm state is the `grounding` factor (basis
present, ledger postings, inventory) — i.e. a sparse farm produces lower
quality and can fail the lender gate, which is a designed "needs books
settled" rule, not a capacity dependency. The consultation is not available
only when cash is insufficient.

The tax-deliverable write is the interaction bug: it touches the tax state in
a way that is not the accountant's authority (ACC-01/02). Otherwise the
accountant is properly isolated from operational domains.

## Status

**Fully functional for isolation; tax side-effect is a defect** (source-verified).

## Findings

- ACC-01 (Critical), ACC-02 (High).
