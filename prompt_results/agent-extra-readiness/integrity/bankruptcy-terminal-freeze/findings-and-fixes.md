# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — LOW: the bankruptcy reason is recomputed, not persisted

- Where: `src/farmbench/engine/scoring.ts#bankruptcyReason` is pure; consumers are `#isBankrupt` (line 1039), `observe.ts` line ~4399, `facade.ts` lines 336/397, `dispatcher.ts` lines 1286/1720 and `phase-advance.ts` line 312.
- Why it matters: the three paths cannot disagree while the state is the same, but a run record cannot show the reason without the terminal state, and a change to the predicate silently changes every path at once.
- Fix: stamp the reason into the terminal result/manifest at settlement (`AttemptSettlementManifest`) and keep the predicate as the authority; add a test that the stamp equals the recomputed reason.

## F2 — LOW: no committed bankrupt-run probe
- Where: guard/scoring harnesses exist but no artifact records a bankrupt run's blocked-call and NAV output.
- Fix: add a scripted probe that forces `insolventDays = 3`, asserts `scoreFarmRun(..., 'completed').outcome === 'bankrupt'`, asserts a mutation envelope is `BANKRUPT`, and records the forced-basis NAV.

## F3 — LOW: bankruptcy reason is not a prominent observation alert
- Where: the reason is available through `get_insolvency_status` and the NAV basis, but the observation does not raise it as a high-severity alert.
- Fix: add one high-severity alert with `enablingTool` when `bankruptcyReason` is non-null so the agent sees the terminal state without a dedicated call.

## Verdict

The bankruptcy freeze is single-authority and consistent across snapshots, dispatcher and scoring; a caller-supplied `completed` cannot override it.
