# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## Probe [runtime-probed]

`bun run farmbench run --seed 1` completed: 1460 steps, `navCents: 12083605`, final hash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`. `bun run farmbench smoke --seed 1` advanced 4 phases to day 2 morning. No live model provider was used; the driver is the shipped no-op loop, which advances every phase but performs no farm mechanics (`README.md#Development`).

## What this proves and what it does not

It proves the clock and system chain run a full season with the gates wired and invariants passing. It does **not** prove the audit's substantive claim: the no-op driver never creates or binds work orders, and the run summary reports only seed, steps, hash and NAV — no count of qualified bindings, rejected candidates, fatigue cutoffs or daylight-denied dispatches. Mid-run, `get_work_orders` exposes `operatorQualified`/`operatorFatigue`/`daylightLegal` (`observe-views.ts#workOrderGateView:1310-1347`), but those flags are recomputed on read and are not archived as settlement evidence.

Consequently the "qualified, rested, daylight operators only in settled work" guarantee is **live in the engine** (stages 2–7) but **not evidenced end-to-end** at the season boundary. This is F3.

## Fix

Add bounded scheduler telemetry counters (`qualifiedBindings`, `rejectedUnqualified`, `rejectedFatigued`, `rejectedNoDaylight`) to the run result/score card, sourced from the same gate calls so they cannot drift. Extend the scripted driver with a short work-order sequence so a seeded year produces at least one settled, gate-audited binding, and assert the counters in `tests/unit/engine` plus a golden comparability note.
