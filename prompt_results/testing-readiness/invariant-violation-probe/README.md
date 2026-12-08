# Invariant-violation probe

Index and verdict for the fail-fast invariant audit. Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days; runtime "not re-probed" (no dispatcher probe authorized, no test run).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional.) The hub gate is real and broadly wired: `assertStateInvariants` is called from the tick, the dispatcher after each mutating call, the facade on start/restore, and persistence on snapshot read/write. Most per-domain validators exist and are structural. Two scheduler coverage gaps and three taxonomy/ledger-strength gaps remain, listed in `findings-and-fixes.md`.

## Enhancement pass

Re-verified against current source: 4 confirmed, 1 corrected, 0 invalidated, 1 new (`NEW-01`). The verdict is unchanged. `INV-03` is corrected: `assertDomainCapabilities` is unreachable for well-typed state and its proposed `TypeError` alternative would not change the harness classification. `INV-04`'s scope is extended (account totals are not reconciled against postings) and `INV-05`'s fix needs an explicit harness-fault decision. Runtime not re-probed.

## Technical vs economic result

- Technical: the single-gate design is implemented and attributes most failures to one subsystem. The coverage validator does not fully enforce its own documented caps/overlap contract (`INV-01`, `INV-02`).
- Economic: invariant failures do not silently corrupt money; `assertLedgerBalanced` is sound for writer-produced postings, but the invariant is weaker than the writer for corrupted persisted postings (`INV-04`). No economic exploit was demonstrated statically.

## Stage documents

| Stage | File | Result |
| --- | --- | --- |
| Hub gate and foundation/org | [stage-hub-and-foundation.md](stage-hub-and-foundation.md) | Functional; taxonomy finding INV-03 |
| Scheduler coverage | [stage-scheduler-coverage.md](stage-scheduler-coverage.md) | Partially functional; INV-01, INV-02 |
| Ledger and money | [stage-ledger-and-money.md](stage-ledger-and-money.md) | Functional for writers; INV-04 |
| Livestock, environment, domains | [stage-livestock-environment-domains.md](stage-livestock-environment-domains.md) | Functional (source-verified) |
| Recovery and transactions | [stage-recovery-and-transactions.md](stage-recovery-and-transactions.md) | Functional; taxonomy finding INV-05 |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence: [verification.md](verification.md).
