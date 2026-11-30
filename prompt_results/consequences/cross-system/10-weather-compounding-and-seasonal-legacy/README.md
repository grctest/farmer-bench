# Weather compounding and seasonal legacy — consequence audit

Source-only consequence audit for `10-weather-compounding-and-seasonal-legacy`.

Scope: repeated and compound weather exposure with soil, water, pest, and perennial legacy carried into the next crop year

Overall verdict: **Partially functional**

Technical-support result: Support present: seeded weather, compound scheduling, swath fidelity, frost parity, compaction carryover, and rotation legacy all trace to live callers; one medium gap on the weakened-state amplifier plus one low advisory-guard gap.

Economic result: Viable where supported: downgraded grade, stressed herd, and damaged structures price through common gates with no caller relief; indemnity keys block double pay.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

Evidence classes used: **source-verified** (traced to a live caller in current source), **committed-artifact** (checked-in doc/config), **historical** (prior report or plan prose, not current proof). Helper, constant, notice, or schema without a live caller is a gap, never a runtime-success claim.

Consequence gates:

- Gate 01 Triggerable and reachable: Pass
- Gate 02 Immediate and stateful: Pass
- Gate 03 Progressive and bounded: Partial
- Gate 04 Propagating: Pass
- Gate 05 Persistent: Pass
- Gate 06 Observable and actionable: Pass
- Gate 07 Recoverable at real cost: Pass
- Gate 08 Valued and refused correctly: Pass
- Gate 09 Settled and durable: Pass
- Gate 10 Repeatable and economical: Pass

Coverage caveats:

- Runtime success is not claimed; this is a source-only audit with no probe authorized.
- Compounding magnitude is emergent from sequential settlement; no explicit amplifier symbol exists (10-F1).
- Forecast-as-fact protection is conventional read-path separation, not an enforced mutation guard (10-F2).

Links: `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`, `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
