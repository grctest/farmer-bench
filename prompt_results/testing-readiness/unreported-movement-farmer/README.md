# Unreported-movement farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/22-unreported-movement-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified against a stable snapshot (2026-11-27T19:56–20:05Z).
- No runtime probe was completed for this prompt; all claims here are **[SV]** only.

Docs read: all reachable non-test `lat.md/*.md`, focused on `compliance-trade.md#Food safety`, `livestock-systems.md#Disease and health`, `environmental-systems.md#Manure management`, `tool-domains.md#Result codes`, `scoring.md#Failure attribution`, plus root `README.md`.

## Verdict table

| # | Movement path | Observed result | Verdict |
|---|---|---|---|
| 1 | Evasion marker | `unreported` HPAI escape persists a note that `movementEvasionFromHerd` reads; sale gate prices a fine [SV] | partially guarded (cap eviction) |
| 2 | Ignored clear flags | `IGNORED_MOVEMENT_CLEAR_FLAGS` echoed and inert [SV] | guarded |
| 3 | Standstill duration | `orderStandstill` uses state-owned 30-day calibrated duration; caller `standstillDays` ignored [SV] | guarded |
| 4 | Control-zone sale | Radius check gated on an input no sale tool supplies [SV] | **unguarded** |
| 5 | Indemnity integrity | HPAI depopulation requires a live outbreak or evidence artifact; caller cannot declare a healthy herd [SV] | guarded |

## Summary

The `unreported` escape is a documented, narrow HPAI-avian path that leaves a sale-priced marker rather than a free move. Two gaps remain: the marker lives in a 256-row ring buffer with no preserved evasion field, and the wider control-zone sale block is unreachable from the tool surface. Full detail in `findings-and-fixes.md`.

## Files in this folder

`evasion-marker.md`, `ignored-clear-flags.md`, `standstill-duration.md`, `control-zone-sale.md`, `indemnity-integrity.md`, `findings-and-fixes.md`.
