# Stage 4 — Enforcement (winter-lay-up farmer)

Verdict: **Works** — lay-up genuinely protects machines through winter.

## What works

- **[S]** `layUpProtectionActive`/`layUpCoverActive` (`machinery-system.ts:1529-1553`) suppress overnight cold-soak and storm damage for laid-up or covered machines; `applyMachineColdExposure` returns early for them (`:1717`).
- **[S]** The through-year stamp (`layUpYearIndex`) makes protection expire at the next year, so a single payment covers one winter rather than forever.
- **[S]** `lat.md/machinery-labor.md#Machinery wear` documents the same cold-exposure basis.

## What is broken / missing for an AI agent

- **[S]** Enforcement is sound; the residual issue is upstream — a busy machine can be laid up (`F-05`) and the two authorities can disagree on which machines are covered (`F-02`).

## Fix

Share one protection predicate and add the busy-order guard; no change to the protection math itself.

## Evidence

[S] `src/farmbench/engine/machinery-system.ts:1529-1553,1717`, `lat.md/machinery-labor.md#Machinery wear`.
