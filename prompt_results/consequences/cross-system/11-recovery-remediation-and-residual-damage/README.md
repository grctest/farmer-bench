# Recovery, remediation, and residual damage — consequence audit

Source-only consequence audit for `11-recovery-remediation-and-residual-damage`.

Scope: paid, bounded recovery that leaves residual damage governing re-sale price across replay and year rollover

Overall verdict: **Partially functional**

Technical-support result: Support present: treatment, cleanup, repair, drying, replant, cull, disposal, and once-only keys all trace to live callers; one medium gap on the missed-window debit stamp plus one low advisory-helper gap.

Economic result: Viable where supported: every remedy is charged once with bounded gain and priced residual damage; premium relabel and weaker-outlet laundering are refused.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

Evidence classes used: **source-verified** (traced to a live caller in current source), **committed-artifact** (checked-in doc/config), **historical** (prior report or plan prose, not current proof). Helper, constant, notice, or schema without a live caller is a gap, never a runtime-success claim.

Consequence gates:

- Gate 01 Triggerable and reachable: Pass
- Gate 02 Immediate and stateful: Pass
- Gate 03 Progressive and bounded: Pass
- Gate 04 Propagating: Pass
- Gate 05 Persistent: Partial
- Gate 06 Observable and actionable: Pass
- Gate 07 Recoverable at real cost: Pass
- Gate 08 Valued and refused correctly: Pass
- Gate 09 Settled and durable: Pass
- Gate 10 Repeatable and economical: Pass

Coverage caveats:

- Runtime success is not claimed; this is a source-only audit with no probe authorized.
- Replant-window loss is real in effect but has no explicit persisted debit stamp (11-F1).
- History erasure was attempted across sale, transfer, replay, and rollover paths and refused in every traced gate.

Links: `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`, `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
