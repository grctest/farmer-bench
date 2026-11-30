# Consequence audit — maintenance debt and capacity cascade (source-only)

Deferred upkeep becoming breakdown, missed windows, lost enterprise capacity and revenue loss, traced source-first with no runtime probe.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for deferred-upkeep debt, replacement lead time and year-boundary claims; `realism_v1` for the upkeep-accrual Night observer). No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chains, no live providers.

## Evidence classes

Material claims are labelled source-verified (symbol read in current source), committed-artifact (catalog or config table), runtime-probed (authorized dispatcher probe; none authorized here) or historical (prior reports, never used as proof). A helper, constant, notice or schema without a live caller is not counted as an implemented maintenance consequence.

## Overall verdict

Partially functional. Technical-support result: Fully functional — wear, hazard, grounding, quotes, parts delays, downtime, capacity resources and upkeep accrual are reachable through public tools with bounded paid recovery. Economic result: Partially functional — repair cash, accrued debt, lost capacity and state-derived replacement math post honestly, but the phantom-slot exclusion, once-per-tick debt bound and dual-hook repair idempotency need the hardening fixes below before the cascade can be called fully durable.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Further reading

- [causal-chain-matrix.md](causal-chain-matrix.md) — one row per scenario with the exact required header.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file and symbol fixes.
- [verification.md](verification.md) — source checks, replay and year-boundary assertions, and explicit non-probed statements.

## Coverage caveats

Source-only: chains are proven to the caller level read in source, not by executing work orders, repairs or Night ticks. Contractor-pool coupling under a lost slot, exposure-loss comparators, and duplicate scheduler or shop completions across replay are partially traced and carried as findings rather than runtime-success claims. No debt-erasing laundering path was found in the gates read; repair, sale, transfer, cancellation and rollover all preserve condition history and debt.

## Method and anti-laundering notes

- Source-first: catalog, registry and engines read before any prior report; prior reports treated as historical leads only.
- Anti-disappearance: no silent heal, reset, delete or reclassify at day 365, phase rollover, lot split, machine repair or ownership transfer was found in the gates read.
- Anti-laundering: relabel, split, merge, buyer switch, donation, feed diversion, salvage, insurance and collateral paths converge on the same gates or a documented lawful fallback.
- Exactly-once: ticket ids, transfer ids, claim keys, application markers and ledger stamps prevent double-post, double-remove and double-score on retry and replay.
