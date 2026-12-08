# Grain storage and drying consequence audit

Scope: the opening hopper bin (`grain_bin_hopper`), the `grain_bin` and `silo` infrastructure assets, and the engine drying procedure (there is no grain-dryer catalog id).

Run identity: seed 42, ruleset `standard`, opening scenario "standard diversified farm", horizon 365 days, observability full, livestock detail herd, perturbation baseline, difficulty standard, stance pragmatist. Runtime behaviour is **not re-probed**; no dispatcher probe was authorized.

Evidence classes: **source-verified** (read in current source), **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict: Partially functional -> Partially functional (enhanced)

- Technical support: **Partially functional**. The Night consequence loop is real and wired (wet clocks, bin prep, failed-bin spoilage, wet/dry mixing, silo heating loss, storage-day grade aging, pest spread, co-storage contagion, dust explosion and bale combustion). Recovery seams for dust explosion and dryer service are dead helpers with no public caller.
- Economic result: **Partially functional**. Spoilage/heating/dockage settle through the market Night ledger and NAV haircuts, but on-farm drying fuel is free because no production path ever creates a persisted `dryer` (only tests do), and a broken dryer names a non-existent `repair_dryer` tool.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: 3 confirmed,
1 corrected, 0 invalidated, 1 new. F1 and F2 are unchanged; F3 was re-graded
Medium -> High because `state.dryer` can never exist in a real run (metered fuel,
service, disposal and controller are all dead); F4 is unchanged; NEW-01 records
that `NO_DRYER_FUEL` names `refuel_generator`, which cannot refuel a dryer.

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
