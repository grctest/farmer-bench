# Gate: Settled and durable

**Status: Pass (source-verified) — runtime durability unverified.**

Wages settle once via `pay_payroll`; chemical cost posts once per order; standing, complaints,
hygiene residue and calibration persist across ticks; `scoreFarmRun` includes unpaid wages as a
liability; `assertStateInvariants` runs the standing-duty, sprayer-hygiene and community checks.

- See [stage-06-payroll.md](stage-06-payroll.md), [stage-13-economics.md](stage-13-economics.md).
