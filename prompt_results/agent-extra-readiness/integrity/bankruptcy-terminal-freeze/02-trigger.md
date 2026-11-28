# Stage 2 — Trigger

Does a state where `bankruptcyReason` returns a reason surface as bankruptcy?

**What works (`source-verified`).** `src/farmbench/engine/scoring.ts#bankruptcyReason` (`:1422+`) is the single authority for NAV-below-threshold / negative-cash-no-credit. It is consulted by `scoreFarmRun` (`:976`), `isBankrupt` (`:767`), `facade.ts#snapshot` (`:375`), `observe.ts#buildObservation` (`:2569`) and the dispatcher `BANKRUPT` guard. `lat.md/finance.md#Obligations, tax, and bankruptcy` documents the trigger conditions.

**What is broken/missing.** The reason is not surfaced in any read tool or observation (F1); the persona must attempt a blocked call to learn it. No `runtime-probed` fixed-seed bankruptcy drive was executed here (`bun` unavailable; Node 26 only).

**Fix.** Surface `reason` in the terminal observation block (F1).
