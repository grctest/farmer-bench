# Consequence state contract — source-only audit

Theme: whether a farm failure is represented by persisted, stamped, replay-stable state (cause, severity, progression, spread, persistence, recovery) rather than a transient flag or notice.

Overall verdict: **Partially functional** — core cause/severity/persistence seams exist with live writers and readers; several progression clocks and anti-laundering paths are helper-only or advisory.

Technical-support result: **Partially functional** — state assembly, invariants, observation and settlement seams are wired; a few prompt-named helpers have no live caller and some gates rely on projections.
Economic result: **Partially functional** — ledger/NAV settlement is single-posting via committed seams; buyer-refusal parity is incomplete across outlets.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (730-day assertions source-derived). No runtime probe was authorized or executed.

Evidence classes used: **source-verified** (symbol found with live caller chain), **committed-artifact** (checked-in manifest/reference), **historical** (prior audit text only). No `runtime-probed` claims are made.

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

Coverage caveats: source-only; no dispatcher execution, no seeds actually run, no provider calls. Helper-without-caller items are recorded as gaps, never as passing mechanics.

Further: [causal-chain-matrix](causal-chain-matrix.md) · [findings-and-fixes](findings-and-fixes.md) · [verification](verification.md).
