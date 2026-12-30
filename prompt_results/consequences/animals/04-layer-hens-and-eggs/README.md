# Consequence audit — layer hens and eggs

Source-first audit of `prompts/consequences/animals/04-layer-hens-and-eggs.md`, re-derived from the current tree on 2026-12-29. Every material claim below is **source-verified** in the current `src/` tree unless explicitly labelled `committed-artifact` or `historical`. No runtime probe was authorised or run (prompt §1.5), so no claim is `runtime-probed`.

## Scope

Audits the `layer` herd enterprise (`H-001`) and its `eggs` / `spent-hens` / `manure` outputs plus the shared systems that are real coupling paths: reserves and husbandry, housing and welfare, poultry lifecycle, floor-egg ageing, disease/standstill/depopulation, sale gates, food safety, observation, ledger and NAV. Crop, finance and weather systems are traced only where they carry produced eggs or the flock's value. The manure facility anchor `facility_layer_cagefree_barn` is a catalog attribute (`animals.json`), not a runtime structure.

## Run identity

| Field | Value used in this report |
|---|---|
| Seed | `1`; repeats `2`, `3` named in `verification.md` (no probe executed) |
| Ruleset | **engine forces `realism_v1`** via `resolveRunConfig` (`src/farmbench/engine/run-config.ts:236`) — the prompt's `standard` is not selectable |
| Opening scenario | `H-001` layer, 60 head, `valueCents 48_000`, feed/water reserve 0, health 100, `productUnits 0`, `daysSinceBirth 126`, no `speciesDetail`, no `poultryCycle`, confinement default; opening inventory carries `L-002` layer-ration 2 000 kg |
| Observability | `full` (prompt default; `resolveRunConfig` honours it) |
| Livestock detail | **engine forces `individual`** (`resolveRunConfig` line 239: `livestock: { detail: 'individual' }`) — prompt's `herd` default is not selectable |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for molt / lay-cycle and year-boundary claims |
| HPAI draw | `advanceHerdForTick` passes `poultryHpaiDrawEnabled: true` unconditionally (`livestock-tick.ts:1172`), so the realistic `POULTRY_HPAI_ANNUAL_RISK` (0.001/yr) draw is live without a ruleset switch |

Per-bird claims are explicitly bounded above `SENTINEL_SAMPLE_CAP` (250) by the sentinel sampler in `livestock-cohorts.ts`; the 60-head opening flock is under that cap.

## Evidence classes

- **source-verified** — read directly in the current `src/` tree in this pass.
- **committed-artifact** — catalog JSON / shipped configuration committed in the repo.
- **runtime-probed** — not used in this pass (no probe authorised).
- **historical** — prior `prompt_results/` text, used only as a lead.

## Overall verdict

**Partially functional** (source-verified; economic result **not re-probed**).

- **Technical support: Partially functional.** The core chain neglect → reserve/litter/health → lay/egg → sale/refusal → ledger/NAV is implemented and reachable, including floor-egg degradation, floor-egg contamination lot stamping (automation path), cold-chain grade stepping, the unified livestock sale gate and depopulation indemnity. Several concrete seams remain (see `findings-and-fixes.md`): the manual egg-collection writers do not stamp `eggContaminationPct` so `dispose_contaminated_eggs` rejects the lot (`LOT_NOT_CONTAMINATED`) and the food-safety block names `sample_lot`; the `collect_eggs` chore creates an inventory lot without the matching `inventory`/`livestock_sales` ledger entry; the warm cold-chain branch is unreachable because no egg writer sets `holdingTempC`; shell quality never degrades from feed/water/litter or age; observation reserve/hunger tiers use generic 5 kg / 30 L per-head defaults for layers; eggs lose the herd-lineage gate after the infected flock is depopulated; the primary egg-sale path skips `lotGradeHoldQuarantineBlock`; the `collect_eggs` alert can dead-end without `manage_poultry register`; and the egg-sale next-action points at `manage_livestock action=sell` (living-animal sale) instead of `sell_product`.
- **Economic result: Not re-probed.** No fixed-seed dispatcher probe, test, lint, typecheck, `lat check`, full check or provider call was executed (prompt §1.5). Only source-derived bounds are reported; treat all cents/dozens as derived, not measured.

## Coverage caveats

- No runtime probe was authorised, so no seed-1/2/3 rollouts ran; determinism claims are structural (reserved streams, sorted ids, integer cents), not measured.
- The prompt's requested defaults `rulesetId: standard` and `livestock detail: herd` cannot be selected: `resolveRunConfig` hard-codes `realism_v1` and `individual`.
- `allocateSequentialShares` is a deprecated alias of `allocateProportionalShares` (`livestock-reserves.ts:575`); the live per-head path is the proportional allocator and the rollup helpers.
- `scenario.ts#LIVESTOCK` and `#STRUCTURES` are module-private constants consumed by `buildStartingState`; the egg-grade helpers `eggChoreGrade` and `eggLotShellMultiplier` are module-private. They are valid anchors, not missing exports.
- No egg feed-diversion outlet exists (feed diversion is a dairy-milk outlet in `dairy-operations.ts`); that bypass is N/A for eggs rather than a live gate.
- Fire/spill paths for a layer coop exist only as the generic `species-husbandry.ts` herd incident seam (`registerHerdIncident` / `applyHerdIncidentTick` / `seedHerdIncidentsFromEvents`); no poultry-specific fire consequence exists beyond that shared seam.

## Report contents

- [verification.md](verification.md) — anchor resolution, source-derived invariants, replay/year-boundary assertions, non-re-probed statement.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and positive/negative regressions, plus the **Resolved since prior audit** section.
- [causal-chain-matrix.md](causal-chain-matrix.md) — one row per scenario.
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) — one document per gate with the complete trace tuple.
