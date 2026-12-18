# Consequence audit - layer hens and eggs (`layer`)

Source-first audit of the layer/egg enterprise: feed and water neglect, stale litter,
overcrowding, flock disease, uncollected eggs, egg grade decay, cold-chain/storage
failure, depopulation, buyer refusal and year-boundary disposition.

## Scope

- Enterprise: catalog species `layer` - opening flock `H-001` (60 layers, 126 days, zero
  feed/water reserve; cap 1,500), catalog housing descriptor `coop + range`,
  0.11 kg feed / 0.25 L water / 0.85 product units per head-day, products `eggs`,
  `spent-hens`, `manure`; manure-CFO anchor `facility_layer_cagefree_barn`
  (`src/farmbench/catalog/data/animals/animals.json`).
- Egg product: `eggs`, 320 cents/dozen (`src/farmbench/catalog/data/products/livestock.json`);
  spent-hen outlet: `spent-hens`, 150 cents/head.
- Shared systems are audited only as coupling paths (reserves, disease, movements,
  sale gate, food safety, ledger, NAV, Night scheduler). This is not a crop, finance or
  weather audit.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (primary). Repeats `2` and `3` **specified, not executed** - no runtime probe was authorized. |
| Ruleset | Prompt default `standard`. Source note: the current build has one fixed mode - `resolveRunConfig` returns `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, source-verified). The natural poultry HPAI draw is gated by `poultryHpaiDrawEnabled`, which `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` passes as `true` unconditionally (source-verified). |
| Opening scenario | Canonical `buildStartingState`; `H-001` seeded by `src/farmbench/engine/scenario.ts#LIVESTOCK`, clock `initialClock()` = year 0, day 1, morning, tick 0. |
| Observability / livestock detail | `full`; the audit's requested `herd` detail is overridden in the live path: `resolveRunConfig` hard-codes `livestock: { detail: 'individual' }` (source-verified). Per-bird claims are bounded above `FULL_INDIVIDUAL_TABLE_CAP` (2,500) by `SENTINEL_SAMPLE_CAP` (250) sentinels (`src/farmbench/engine/livestock-cohorts.ts`). |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for molt/lay-cycle and year-boundary claims (source-derived only - nothing was run) |

No runtime probe was authorized or performed. There is no runtime evidence in this report.

## Evidence classes

- **source-verified** - read directly in the current `src/farmbench/**` source.
- **committed-artifact** - `lat.md/**`, root `README.md`/`CHANGELOG.md`, catalog JSON, or a
  committed file whose content is quoted rather than executed.
- **runtime-probed** - none. No probe was authorized; no tests, lint, typecheck,
  `lat check`, full checks or live providers were run.
- **historical** - prior `prompt_results/**` reports, used only as leads.

An adjudicated advisory projection is not an egg-lot settlement. A helper, constant or
notice without a live caller is not an implemented consequence.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** Every core layer consequence has a live caller -
  starvation and condition drift, nightly egg accrual, two collection paths, floor-egg
  aging/breakage/contamination, disease and HPAI quarantine, standstill, depopulation with
  indemnity, the authoritative sale gate, ledger postings and NAV. The prompt's three
  explicitly required seams are open or partial: shell quality never decays with age or
  neglect, the warm-storage cold-chain branch is unreachable for egg lots, and the manual
  collection paths stamp a contaminated lot without the `eggContaminationPct` field the
  dedicated disposal cure requires. Other open seams (broodiness debit, clinical-sick latch,
  range-premium attribution) are in `findings-and-fixes.md`.
- **Economic support: partial.** Egg lots price through catalog base x grade x shell x
  housing x welfare x certification stages, the spent-hen outlet removes live head through
  `removeHeadAndValue`, and no double-credit was found in the collection/book/sale
  sequence. But egg shell/grade pricing is pooled farm-wide (one poor flock or lot discounts
  every egg sale), the layer manure-handling wage is still not posted, and no cash or dozen
  figures can be claimed without a runtime.

## Coverage caveats

- No runtime was executed. Lay rates, cash flows and exact dozen counts are not claimed;
  only source-derived formulas and bounds.
- The animal catalog advertises `coop + range` for layers, but the opening state seeds no
  housing structure and no `housing` field on `H-001`, so the opening flock prices as
  confinement (no 1.12 range premium) until the agent builds and moves into housing.
- Prior reports in this folder are historical leads only; each previously reported
  finding is re-checked against current source in `findings-and-fixes.md`.
- The warm egg cold-chain branch is reported as a gap, not invented: no egg-lot writer
  persists `holdingTempC`, so `EGG_SAFE_STORAGE_TEMP_C` can only be read at its default.
