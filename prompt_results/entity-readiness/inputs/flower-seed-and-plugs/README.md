# FarmBench individual-entity audit — `flower_seed_and_plugs` ("Flower seed and plug SKUs")

Standalone, source-first audit of `plan-prompt/inputs-09-flower-seed-and-plugs.md`. The audit is
read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are
confined to this folder.

## Persona and evidence scope

- Fixed seed: `1` (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening: shipped default `createRun` opening; horizon: one 365-day, four-phase season, with a second season read from source for continuity.
- Evidence classes: **source-verified (S)** current `src/farmbench/**`; **committed-artifact (CA)** `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; **runtime-probed (R)** none; **historical (H)** none used for status.
- Runtime behavior is **not re-probed**; no dispatcher path is claimed to succeed.
- Persona intent (prompt, not source): distinct, population-bearing seed/plug SKUs for `cut_flowers` and `sunflower_flowers`, quote → deposit → lead → delivery → lot → identity-gated plant order → single seed-expense posting. **None of that input life exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — no flower SKU, no population row, no flower seed lot and no identity-bound enabling path. Generic input ordering/minting is live but cannot be reached by a flower crop. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — no flower SKU price, no `seedCostCentsPerAcre` and no fixed-seed season reconciling seed expense to bunch yield. |

Findings: **Critical 2 · High 4 · Medium 4 · Low 1** (11 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| SEED-01 | Critical | No flower seed/plug SKU and no target crop id in `CROP_IDS`. |
| SEED-02 | Critical | No seed-count/population/variety rows for either flower crop; no stand population reaches `createCropStand`. |
| SEED-03 | High | A plug SKU would not be recognized as seed by `isSeedProductId`/deposit category. |
| SEED-04 | High | `seedLotsForPlantOrder` accepts a caller `seedLotId` without re-checking crop identity. |
| SEED-05 | High | No flower seed order can gate a flower plant order (crop id rejected). |
| SEED-06 | High | No guard prevents an oilseed `sunflower` lot from being used for an ornamental order/plant. |
| SEED-07 | Medium | `seedCostCentsPerAcre`/`cropEconomicIndicators` return null for flowers. |
| SEED-08 | Medium | Saved-seed/relicensing and refuge gates have no flower-specific enforcement. |
| SEED-09 | Medium | Observation does not disclose flower seed on order, in inventory, lead time or identity. |
| SEED-10 | Medium | Failure guards are generic; no flower-specific rejection codes exist. |
| SEED-11 | Low | Design docs contain no flower SKU text. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-01-identity-catalog-discovery.md` | No SKU, no target crop id |
| 2 | `stage-02-seed-populations-planting-rates.md` | No population/variety row reaches a stand |
| 3 | `stage-03-ordering-quote-lead-deposit.md` | Generic pricing/lead/deposit live; flower SKU unreachable |
| 4 | `stage-04-inventory-delivery-lot-creation.md` | Lot minting live; flower lot cannot be created |
| 5 | `stage-05-planting-identity-no-cross-crop-alias.md` | Identity gate live but caller-lot bypass; flower alias unguarded |
| 6 | `stage-06-seed-expense-enterprise-budget.md` | Seed-expense helper live; null for flowers |
| 7 | `stage-07-saved-seed-and-relicensing.md` | Generic paths live; flower hybrid use unguarded |
| 8 | `stage-08-observation-and-enabling-tool.md` | No flower seed observation or enabling tool |
| 9 | `stage-09-failure-modes-and-recovery.md` | Generic guards live; no flower-specific codes |
| 10 | `stage-10-profit-invariants-repeatability.md` | Tick/NAV live; no flower seed season |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no flower-SKU caller is **not** an implemented
input loop. Every material claim is tagged S/CA/R/H, and source wiring never proves runtime
success.
