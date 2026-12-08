# Root and specialty harvest consequence audit

Scope: `potato_harvester_2row`, `beet_defoliator_lifter`, `flower_cutter` (potato planter is a coupling path only).

Run identity: seed 42, `standard`, "standard diversified farm", 365 days (730 recommended for clamp/root-cellar carryover), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Overall verdict: Partially functional -> Partially functional (enhanced)

- Technical support: **Partially functional**. Root quality, frost exposure, potato cure/blight, sugar-beet quality, flower cut window/grade and root-storage tools are implemented (`src/farmbench/engine/crop-quality.ts`, `flower-contract.ts`, `flower-quality.ts`, `tools/registry/storage.ts`). Specialist calibration seams and fire/spill paths were not fully traced; flower cold-chain capacity is not reserved at harvest (NEW-01).
- Economic result: **Not verifiable**. No run was executed.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: 1 confirmed,
0 corrected, 0 invalidated, 1 new. F1 remains a coverage limit; NEW-01 records
that flower harvest stamps cooler temperature/RH without a capacity check or a
`storageStructureId` link (`crop-completion.ts:1445-1486`, `storage.ts:1325-1335`).

## Evidence

- Catalog ids present: `flower_cutter:749`, `potato_harvester_2row:864`, `beet_defoliator_lifter:891` (`src/farmbench/catalog/data/equipment.json`).
- `rootFrostExposureLossPct` (`src/farmbench/engine/crop-quality.ts:471`), `flowerCutWindowAllows` (`engine/flower-contract.ts:113`), `flowerHarvestGrade` (`engine/flower-quality.ts:55`).
- Root storage tools `store_root_crop`, `configure_root_store` and the `manage_storage` action `protect_clamp` (`src/farmbench/tools/registry/storage.ts:2204`, `:2604`, `:1856`).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

Caveats: no tests/lint/typecheck/lat/provider; horizon nominal.
