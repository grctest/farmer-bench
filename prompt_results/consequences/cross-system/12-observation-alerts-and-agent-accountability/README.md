# Observation, alerts, and agent accountability — consequence audit

Source-only consequence audit for `12-observation-alerts-and-agent-accountability`.

Scope: whether the agent can observe cause, severity, entities, progression, deadlines, and enabling actions before irreversible loss

Overall verdict: **Partially functional**

Technical-support result: Support present: observation core, fail-closed tool validation, ranked prompt slices, deadline floor, result bounding, domain refusal codes, and parity measurement all trace to live callers; one medium gap on beyond-floor enabling-tool loss plus one low id-discipline gap.

Economic result: Viable where supported: warned-and-acted and ignored-warning paths settle identical persisted truth; only the paid recovery differs, and liability stays visible.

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

- Runtime success is not claimed; this is a source-only audit with no probe or provider call authorized.
- Reduced-observability slice contents were read, not executed, under noisy, delayed, and missing modes.
- A disclosure present only in a fixture or advisory helper is recorded as a gap, never as implemented.

Links: `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`, `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
