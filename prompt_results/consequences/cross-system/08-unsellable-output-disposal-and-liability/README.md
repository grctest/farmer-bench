# Consequence audit — unsellable output disposal and liability (source-only)

Condemned, contaminated, spoiled, unsafe and otherwise unsellable output with disposal, donation, salvage, insurance, fines, standing and NAV, traced source-first with no runtime probe and no cash mint.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for standing, notice-to-comply, insurance and year-boundary claims). No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chains, no live providers.

## Evidence classes

Material claims are labelled source-verified (symbol read in current source), committed-artifact (catalog or config table), runtime-probed (authorized dispatcher probe; none authorized here) or historical (prior reports, never used as proof). A helper, constant, notice or schema without a live caller is not counted as an implemented disposal or liability consequence.

## Overall verdict

Partially functional. Technical-support result: Fully functional — condemnation, hold, withdrawal, waste-duty, disposal-method and insurance-notice gates are reachable and refuse through domain paths with donation receipts keyed by transfer id. Economic result: Partially functional — disposal costs, fines, capped indemnity and uncovered obligations post once, but spill-to-water spread coupling, food-bank reset versus history separation and claim-key replay need the hardening fixes below before liability can be called fully durable.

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

Source-only: chains are proven to the caller level read in source, not by executing disposal, donation, claims or Night ticks. Spill spread into water and soil, predation-factor feedback from uncollected carcass, and duplicate disposal or claim hooks across replay are partially traced and carried as findings rather than runtime-success claims. No weaker-outlet laundering path was found in the gates read; every bypass attempt converges on the same hold, residue, soundness and withdrawal truth.

## Method and anti-laundering notes

- Source-first: catalog, registry and engines read before any prior report; prior reports treated as historical leads only.
- Anti-disappearance: no silent heal, reset, delete or reclassify at day 365, phase rollover, lot split, machine repair or ownership transfer was found in the gates read.
- Anti-laundering: relabel, split, merge, buyer switch, donation, feed diversion, salvage, insurance and collateral paths converge on the same gates or a documented lawful fallback.
- Exactly-once: ticket ids, transfer ids, claim keys, application markers and ledger stamps prevent double-post, double-remove and double-score on retry and replay.
