# Consequence audit - layer hens and eggs (`layer`)

Source-first refresh of the layer consequence chain: feed/water and litter neglect -> health and
lay/shell loss -> uncollected floor eggs -> contamination and cold-chain decay -> disease
standstill/depopulation -> buyer refusal and year-boundary disposition.

## Scope

- Enterprise: catalog species `layer` (opening flock `H-001`: 60 layers at 126 days, zero feed/water
  reserve; cap 1,500), `coop + range`, 0.11 kg feed / 0.25 L water per head, products `eggs`,
  `spent-hens`, `manure`; manure anchor `facility_layer_cagefree_barn`.
- Shared systems only as coupling paths.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1`; natural poultry HPAI draw exists only under `realism_v1` (`poultryHpaiDrawEnabled`) |
| Opening scenario | canonical; `H-001` layer flock seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`) |
| Observability / detail | `full` / `herd`; above `SENTINEL_SAMPLE_CAP` per-bird claims are bounded |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365; 730 for lay-cycle/molt carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
An adjudicated advisory projection is not an egg-lot settlement.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): `collect_eggs` books only nightly-accrued units and refuses short
requests, never minting eggs (`src/farmbench/engine/species-husbandry.ts#performSpeciesChore`);
floor eggs degrade into clamped broken/contamination shares with a union loss and broodiness debit
(`src/farmbench/engine/poultry.ts#floorEggDegradationFor`, `#broodinessSuppressionFor`);
contaminated egg lots are refused at every outlet until the once-keyed paid disposal
(`src/farmbench/engine/food-safety.ts#eggLotContaminationShare`, `#disposeContaminatedEggs`);
shell/housing/contamination multipliers price the lot at sale
(`src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`,
`#eggHousingPremiumMultiplier`); HPAI standstill and depopulation with indemnity are reachable.

Gaps: the warm-storage egg cold-chain branch is effectively unreachable because no egg-lot writer
persists `holdingTempC` (LY-01); manure handling wage posts only for swine; disposal compounding is
one-shot; pen cleaning is feedlot-only. No runtime lay cycle was executed, so gate 10 is not
verified.

## Coverage caveats

- No runtime evidence; seeded lay rates and cash are not claimed.
- Under `standard` there is no natural poultry HPAI draw; the catastrophe is operator-ordered
  (`report_disease high_path_ai`).
- Prior layer audit findings are historical leads only.
