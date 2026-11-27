# FarmBench individual-entity audit — `flower_grading_line` ("Flower bunch grading / cooling / packing line")

Standalone, source-first audit of `plan-prompt/processing-07-flower-grading-line.md`. The audit is read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are confined to this folder. No `entity-readiness/README.md` index was touched.

## Persona and evidence scope

- Fixed seed: **1** (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening scenario: shipped default `createRun` farm (no processing line installed); horizon: one 365-day / 1460-tick season, with a second season read from source for the continuity gate.
- Evidence classes: **source-verified** — current `src/farmbench/**` read for this audit; **committed-artifact** — `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read as design intent; **runtime-probed** — none; **historical** — prior audits not consulted for status.
- `lat search` returned no results (no embedding key); direct reads were used. `bun test`, the full `check` chain and live providers were not run. Runtime behavior is **not re-probed**.
- Persona intent (from the prompt, not from source): a priced line that grades cut bunches into florist a/b/c/cull from persisted stem quality, cools and packs without free degradation, optionally builds bouquets, prices every grade from state at every outlet, and gates a florist sale. **None of that entity exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — no flower line in `PROCESSING_LINES`/`POSTHARVEST_LINES`, no florist grades, no bunch/bouquet batch, no flower-specific caller-proof price and no enabling gate. Generic value-added lines, grading and settled-lot prices are live but have no flower caller. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — no flower-bunch or bouquet revenue and no line-specific labour/energy/packaging stack exists. |

Findings: **Critical 3 · High 4 · Medium 4 · Low 1** (12 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| FGRD-01 | Critical | `PROCESSING_LINES` has no `flower_grading_line`; `buildProcessingLine`/`processValueAddedBatch` cannot create or run it. |
| FGRD-02 | Critical | No florist a/b/c/cull grade derived from persisted stem quality. |
| FGRD-03 | Critical | No bouquet value-added finished good; `finishedGoodPriceCentsPerKg` prices only five generic lines. |
| FGRD-04 | High | No flower-specific caller-proof price at any florist outlet. |
| FGRD-05 | High | No enabling gate from a graded/packed batch to a florist sale. |
| FGRD-06 | High | `POSTHARVEST_LINES`/`processHarvestLot` work in kg and generic grade `A`, not bunches/florist grades. |
| FGRD-07 | High | No line-batch shelf-life/nightly decay caller for cut flowers. |
| FGRD-08 | Medium | No flower labour/energy/packaging rate stack. |
| FGRD-09 | Medium | No line NAV/resale accounting. |
| FGRD-10 | Medium | `assertValueAddedState` has no flower batch fields to validate. |
| FGRD-11 | Medium | No line status/observation readout. |
| FGRD-12 | Low | Generic postharvest `grade:'A'` is not a florist grade; docs contain no flower text. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-1-identity-catalog-discovery.md` | No line id, no build entry |
| 2 | `stage-2-intake-capacity.md` | No bunch intake or boundary |
| 3 | `stage-3-florist-grading.md` | No a/b/c/cull derivation from stem quality |
| 4 | `stage-4-cooling-packing-preservation.md` | No line cool/pack state |
| 5 | `stage-5-bouquet-option.md` | No bouquet output or price |
| 6 | `stage-6-caller-proof-pricing.md` | Generic price authority lacks florist rows |
| 7 | `stage-7-nightly-decay-shelf-life.md` | No flower batch decay |
| 8 | `stage-8-labour-energy-packaging.md` | No flower rate stack |
| 9 | `stage-9-observation-enabling-tool.md` | No line view or sale gate |
| 10 | `stage-10-nav-resale.md` | No line asset to value |
| 11 | `stage-11-failure-recovery.md` | Guards unreachable |
| 12 | `stage-12-profit-invariants-repeatability.md` | No line season to reconcile |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no live flower-line caller is **not** an implemented loop. Every material claim below is tagged with an evidence class, and no runtime success is inferred from source wiring or dated artifacts.
