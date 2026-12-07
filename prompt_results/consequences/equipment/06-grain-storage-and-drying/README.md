# Grain storage and drying consequence audit

Scope: the opening hopper bin (`grain_bin_hopper`), the `grain_bin` and `silo` infrastructure assets, and the engine drying procedure (there is no grain-dryer catalog id).

Run identity: seed 42, ruleset `standard`, opening scenario "standard diversified farm", horizon 365 days, observability full, livestock detail herd, perturbation baseline, difficulty standard, stance pragmatist. Runtime behaviour is **not re-probed**; no dispatcher probe was authorized.

Evidence classes: **source-verified** (read in current source), **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict: Partially functional

- Technical support: **Partially functional**. The Night consequence loop is real and wired (wet clocks, bin prep, failed-bin spoilage, wet/dry mixing, silo heating loss, storage-day grade aging, pest spread, co-storage contagion, dust explosion and bale combustion). Recovery seams for dust explosion and dryer service are dead helpers with no public caller.
- Economic result: **Partially functional**. Spoilage/heating/dockage settle through the market Night ledger and NAV haircuts, but on-farm drying fuel is free when no persisted `dryer` exists (the opening scenario has none), and a broken dryer names a non-existent `repair_dryer` tool.

## Key baseline (source-verified)

- `grain_bin_hopper`: 1,000 bu `StructureState`, condition 70, resale 800,000¢ (`src/farmbench/engine/scenario.ts:137`).
- `grain_bin` and `silo` assets are registered at opening (`src/farmbench/engine/scenario.ts:195`), due days from `infrastructureDueDay` (`src/farmbench/engine/infrastructure-service.ts:47`).
- No dryer machine id; `state.dryer` is optional (`src/farmbench/engine/state/types.ts:443`). Drying throughput authority is `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` (`src/farmbench/engine/drying.ts:57`) with per-call ceiling `MAX_DRYER_BUSHELS_PER_CALL = 5000` (`src/farmbench/engine/drying.ts:64`).

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

No tests, lint, typecheck, lat CLI or model provider were run. The horizon is nominal (365 days); no run was executed. Claims are source-derived only.
