# Stage 3 — Lay-up action (winter-lay-up farmer)

Verdict: **Works; two authorities and two ignored arguments** (`F-02`, `F-03`, `F-05`).

## What works

- **[S]** `lay_up_machine` (`tools/registry/machinery-logistics.ts:1136-1293`) checks id, `ALREADY_LAID_UP`, covered-shed availability/condition/capacity, catalogue and funds, then posts a balanced 8,500-cent entry and stamps the through-year seam.
- **[S]** The Night pass (`machinery-system.ts:1582-1665`) performs the same service with `MACHINE_LAY_UP_NOTICE` and a drained-sprayer seam; both are gated by `layUpProtectionActive`.

## What is broken / missing for an AI agent

- **[S]** `F-02`: `applyMachineLayUp` is private (`:1582`) while the tool reimplements it — drift risk on cost/stamps.
- **[S]** `F-03`: `fuelLitres` is accepted (`:1132`) but never read; `daysUntilFreeze` only drives the preview.
- **[S]** `F-05`: no busy-work-order guard in the tool, unlike the Night helper (`:1598-1599`).

## Fix

Extract one exported `layUpMachine` used by both callers; implement or drop the two arguments; mirror the busy-order guard.

## Evidence

[S] `src/farmbench/tools/registry/machinery-logistics.ts:1131-1293`, `src/farmbench/engine/machinery-system.ts:1582-1665`.
