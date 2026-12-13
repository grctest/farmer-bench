# Partial-delivery farmer - testing-readiness audit

Source-only audit of `prompts/testing_prompts/19-partial-delivery-farmer.md`.
Runtime behaviour was **not re-probed**: no app, dispatcher probe, test suite or
live model provider was run.

## Deliverables

| File | Path |
|---|---|
| [stage-1-fractional-head.md](stage-1-fractional-head.md) | fractional head removal |
| [stage-2-value-conservation.md](stage-2-value-conservation.md) | removed + remaining = starting value |
| [id-scoping-and-withdrawal.md](id-scoping-and-withdrawal.md) | `animalIds` subset and individual withdrawal |
| [stage-3-blacklist-before-quote.md](stage-3-blacklist-before-quote.md) | refused buyer before pricing |
| [stage-4-single-accessor.md](stage-4-single-accessor.md) | one standing accessor |
| [stage-5-session-recovery.md](stage-5-session-recovery.md) | no half-applied mutation |
| [verification.md](verification.md) | evidence method and limits |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Design intent read first

- `lat.md/livestock-systems.md#Movement, processing, and reportables`
- `lat.md/community-welfare.md#Counterparty reputation`
- `lat.md/finance.md#Ledger`
- `lat.md/invariants.md#Livestock and community`
- `lat.md/error-model.md#Validation boundaries`

## Verdict snapshot

- Fractional head: **held** - `removeHeadAndValue` rejects non-integer head with
  `RangeError` before any mutation.
- Value conservation: **held** - the function throws unless
  `valueRemoved + remaining === startingValue`.
- Blacklist before quote: **mostly held, one ordering defect** - the named-buyer
  outlets block the sale, but `getBuyerStanding` computes the price/terms
  multipliers before the blacklist predicate is evaluated (`low`).
- Single accessor: **held** - `getBuyerStanding` / `buyerStandingKey` is the one
  authority; regulator weight 0.25 is neutral at score 50.
- Session recovery: **held** - thrown handlers are caught by the dispatcher and
  the candidate state is discarded; invariants gate every applied state.
- `animalIds` scoping: **bypassed for individual-level withdrawal** - a subset
  of untreated ids narrows `saleGateForHerd` while the collected product comes
  from the whole herd (`medium-high`).
