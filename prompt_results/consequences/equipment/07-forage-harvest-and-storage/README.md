# Forage harvest and storage consequence audit

Scope: `baler_hay_equipment`, `forage_cutter`, `roller`, `mulcher` and the forage lots/storage they feed.

Run identity: seed 42, `standard`, "standard diversified farm", 365 days (730 recommended for multi-season cover legacy), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed**; no probe authorized.

## Overall verdict: Partially functional -> Partially functional (enhanced)

- Technical support: **Partially functional**. Forage mow/rake/bale work orders, cut-window gating, curing, storage rot, wet-bale combustion and testing are implemented and wired (`src/farmbench/engine/forage.ts`). Dust-cleanup recovery for combustion-spread structures is a dead helper (same as prompt 06 F1).
- Economic result: **Partially functional / not re-probed**. Price/grade factors consume persisted lot truth, but no run was executed to confirm the 365/730-day economy.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: 2 confirmed,
0 corrected, 0 invalidated, 1 new. F1 is unchanged at `infrastructure-assets.ts:2103`
(no caller) with the combustion Night pass live at `:3289`; F2 remains a coverage
limit; NEW-01 records that repeated lab tests compound the RFV factor on
`valueCentsPerKg` (`forage.ts:822-845`, `:1329-1382`).

## Evidence

- Catalog ids present in `src/farmbench/catalog/data/equipment.json`: `baler_hay_equipment:385`, `roller:555`, `mulcher:582`, `forage_cutter:717`.
- `forageCutWindow` (`src/farmbench/engine/forage.ts:1208`), `applyForageWorkOrderCompletion` (`:1223`), `advanceForageNight` (`:680`), `testForageLot` (`:1329`), `WET_BALING_SEVERE_MOISTURE_PCT` (`:157`), `FORAGE_COMBUSTION_MAX_LOSS_SHARE` (`:154`).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

Caveats: no tests/lint/typecheck/lat/provider run; horizon nominal.
