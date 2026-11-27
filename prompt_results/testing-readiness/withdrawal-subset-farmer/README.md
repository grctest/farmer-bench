# Withdrawal-subset farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/20-withdrawal-subset-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified against a stable snapshot (2026-11-27T19:56–20:05Z).
- **[RP]** runtime-probed pure function (`/tmp/opencode/b076/probe2.ts`, Node v26 `--experimental-strip-types`), seed N/A. No session probe.

Docs read: all reachable non-test `lat.md/*.md`, focused on `compliance-trade.md#Food safety`, `livestock-systems.md#Disease and health` and `#Movement, processing, and reportables`, `tool-domains.md#Work-order tools`, `scoring.md#Rankability and validity gates`, plus root `README.md`.

## Verdict table

| # | Withdrawal path | Observed result | Verdict |
|---|---|---|---|
| 1 | Longest course wins | `withdrawalTicksRemaining = max(0, start+withdrawal-now)`; gate takes the longest outstanding course [SV] | guarded |
| 2 | `animalIds` subset | Caller-subset IDs **do** narrow the gate; probe shows a treated animal hidden by listing only healthy IDs [RP + SV] | **unguarded on this seam** |
| 3 | Buyer switching | Standing/blacklist checks are independent of withdrawal; no reset path found [SV] | guarded |
| 4 | Reportable standstill | `orderStandstill` uses state-owned duration and ignores caller `standstillDays` [SV]; but sale-gate radius checks are unwired [SV] | partially guarded |
| 5 | Ignored clear flags | `IGNORED_MOVEMENT_CLEAR_FLAGS` echoed and not honoured [SV] | guarded |

## Successful probe actually run

`checkLivestockSaleAllowed('H1', [{id:'T1', groupId:'H1', startedTick:100, withdrawalTicks:40, animalIds:['A2']}], 110)`:
- no subset → `{allowed:false, code:'WITHDRAWAL_BLOCKED', remaining:30}`
- subset `['A1']` (healthy) → `{allowed:true, code:'OK', remaining:0}`
- subset `['A2']` (treated) → `{allowed:false, remaining:30}`
- tick 200 → `{allowed:true}`.

## Summary

The core withdrawal clock is authoritative, but the per-animal scoping intended for legitimate partial sales is reachable from a caller-supplied `animalIds` list and can hide a treated animal from the gate. A second residual gap is the HPAI standstill-radius sale check, which requires a `distanceToInfectedPremisesMiles` input that no live sale tool passes. Full detail in `findings-and-fixes.md`.

## Files in this folder

`longest-course.md`, `id-scoping.md`, `buyer-switching.md`, `reportable-standstill.md`, `ignored-flags.md`, `findings-and-fixes.md`.
