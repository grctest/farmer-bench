# Stage 7 — Consistency probe

Do snapshot, dispatcher and scoring outcomes agree?

**What works (`source-verified`).** All three consult the same authority: `bankruptcyReason` (`scoring.ts:1422`) → `scoreFarmRun` outcome/basis (`:974-996`), `facade.ts#snapshot` navBasis (`:375-379`), `buildObservation` nav basis (`observe.ts:2567-2569`), and the dispatcher `BANKRUPT` guard via `isBankrupt`. No path keeps settling after termination on the normal flow. `lat.md/scoring.md#NAV and outcomes` and `lat.md/finance.md#Obligations, tax, and bankruptcy` describe the single-basis rule.

**What is broken/missing.** The consistency is not surfaced to the agent (F1) and persisted snapshots lack an explicit marker (F3). No `runtime-probed` three-way comparison was run (`bun` unavailable; Node 26 only).

**Fix.** F1/F3 in `findings-and-fixes.md`; re-run the fixed-seed three-way probe with `bun` available.
