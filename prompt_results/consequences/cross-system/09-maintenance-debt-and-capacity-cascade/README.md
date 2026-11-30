# Maintenance debt and capacity cascade — consequence audit

Source-only consequence audit for `09-maintenance-debt-and-capacity-cascade`.

Scope: deferred upkeep becoming breakdown, missed windows, lost enterprise capacity, and debt carried across seasons

Overall verdict: **Partially functional**

Technical-support result: Support present: wear, hazard, grounding, capacity exclusion, quotes, capped debt accrual, and sale guards all trace to live callers; one medium gap on dual-hook repair exactly-once marking plus one low observability gap.

Economic result: Viable where supported: paid service, repair, parts, and replacement price honestly from persisted condition with residual damage; no value mint verified.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

Evidence classes used: **source-verified** (traced to a live caller in current source), **committed-artifact** (checked-in doc/config), **historical** (prior report or plan prose, not current proof). Helper, constant, notice, or schema without a live caller is a gap, never a runtime-success claim.

Consequence gates:

- Gate 01 Triggerable and reachable: Pass
- Gate 02 Immediate and stateful: Pass
- Gate 03 Progressive and bounded: Pass
- Gate 04 Propagating: Pass
- Gate 05 Persistent: Pass
- Gate 06 Observable and actionable: Pass
- Gate 07 Recoverable at real cost: Partial
- Gate 08 Valued and refused correctly: Pass
- Gate 09 Settled and durable: Partial
- Gate 10 Repeatable and economical: Pass

Coverage caveats:

- Runtime success is not claimed; this is a source-only audit with no probe authorized.
- Custom-hire parity verified only through finance completion keys, not through executed contractor dispatch.
- Idempotent-repair claim across both completion hooks remains open (09-F1).

Links: `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`, `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
