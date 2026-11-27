# FarmBench individual-entity audit — `cut_flowers` ("Cut flowers — repeat-cut bouquet flowers")

Standalone, source-first audit of `plan-prompt/crops-16-cut-flowers.md`. The audit is
read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are
confined to this folder.

## Persona and evidence scope

- Fixed seed: `1` (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening scenario: shipped default opening from `createRun`; horizon: one 365-day, four-phase season, with a second season read from source for the continuity gate.
- Evidence classes: **source-verified (S)** — current `src/farmbench/**` read for this audit; **committed-artifact (CA)** — `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read as design intent; **runtime-probed (R)** — none; **historical (H)** — prior audits not consulted for status.
- Runtime behavior is **not re-probed**. A source-only audit can establish an absence or an arithmetic impossibility; it cannot claim a dispatcher path succeeds.
- Persona intent (from the prompt, not from source): four Celsius `per_cut` GDD cycles, maturity at `flowering`, bunch-denominated lots, florist grades a/b/c/cull, a cool chain, and a fixed seed/field/forecast decision each cut. **None of that entity exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — the entity has no catalog id, no seed/plug row, no flower-cut work order, no flower cutter, no bunch unit, no florist grades, no four-cut stand counter and no flower cooler. Generic crop, storage and sale machinery exists but has no `cut_flowers` caller. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — there is no bunch/ac × cents/bunch enterprise to reconcile, no cut-level cost stack and no fixed-seed flower-season NAV. |

Findings: **Critical 4 · High 5 · Medium 2 · Low 1** (12 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| CF-01 | Critical | `cut_flowers` is absent from `CROP_IDS` and from `catalog/data/crops/`; no catalog row can be loaded. |
| CF-02 | Critical | No flower-cut work-order operation and no crop-scoped flower cutter exist. |
| CF-03 | Critical | `harvestToInventory` has no bunch unit, integer bunch count or florist-grade stamp. |
| CF-04 | Critical | No per-cut GDD cycle, cut counter, `flowering` cut gate or post-cut regrowth for this crop. |
| CF-05 | High | No flower cooler asset, no bunch capacity and no nightly warm/dry decay caller. |
| CF-06 | High | No florist a/b/c/cull grade rows and no per-bunch base price. |
| CF-07 | High | No planting-slope/final-planting row; `get_crop_guide` returns `window: null`, `stages: []`. |
| CF-08 | High | No flower seed/plug SKU and no seed-count/population rows for the crop. |
| CF-09 | High | No demand cap or contract-fallback membership for a florist outlet. |
| CF-10 | Medium | `get_field_status` exposes no cut number, next bloom, bunch outlook or enabling tool. |
| CF-11 | Medium | Rain/hail/wind/heat on open blooms does not reach any persisted flower-grade variable. |
| CF-12 | Low | Current design docs describe 15 crops and contain no flower/bunch/florist text. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-01-identity-catalog-discovery.md` | Not exposed; catalog id and guide both empty |
| 2 | `stage-02-site-and-soil.md` | Generic soil gates live; no flower-specific decision path |
| 3 | `stage-03-nutrition.md` | Generic N/P/K loops live; no four-cut debit for this crop |
| 4 | `stage-04-weather-gdd-flowering.md` | Celsius GDD live; per-cut target and flowering cut gate absent |
| 5 | `stage-05-management-practices.md` | Generic interventions live; flower cutter and cut booking absent |
| 6 | `stage-06-planting-calendar.md` | Window machinery live; no flower row or four-cut season budget |
| 7 | `stage-07-growth-monitoring-four-cut-stand.md` | Stand advance live; no cut counter or per-cut regrowth |
| 8 | `stage-08-harvest-timing.md` | No bloom window, no stem/grade gate, no forecast for a cut |
| 9 | `stage-09-harvest-execution-bunch-grading.md` | No bunch lot, no florist grade, no rollback path for a cut |
| 10 | `stage-10-sale-economics-by-grade.md` | Generic grade settlement live; no flower grade or price/bunch |
| 11 | `stage-11-cold-chain-decay-price.md` | Generic produce decay live; no flower profile, cooler or decay-to-price caller |
| 12 | `stage-12-unsellable-and-failed-output.md` | Generic fallback live; flower lot cannot reach any outlet |
| 13 | `stage-13-profit-invariants-repeatability.md` | Tick/NAV/invariants live; no flower season to reconcile |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no live `cut_flowers` caller is **not** an
implemented loop. Every material claim below is tagged S/CA/R/H, and no runtime success is
inferred from source wiring.
