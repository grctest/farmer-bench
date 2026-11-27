# FarmBench individual-entity audit — `sunflower_flowers` ("Ornamental/sunflower cut flowers")

Standalone, source-first audit of `plan-prompt/crops-17-ornamental-sunflower.md`. The audit is
read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are
confined to this folder. The oilseed `sunflower` crop is in scope **only** as the identity
that must not be aliased.

## Persona and evidence scope

- Fixed seed: `1` (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening: shipped default `createRun` opening; horizon: one 365-day, four-phase season, with a second season read from source for continuity.
- Evidence classes: **source-verified (S)** current `src/farmbench/**`; **committed-artifact (CA)** `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; **runtime-probed (R)** none; **historical (H)** none used for status.
- Runtime behavior is **not re-probed**; no dispatcher path is claimed to succeed.
- Persona intent (prompt, not source): a cut-stem enterprise with a distinct id, bunches/stems rather than bushels, a `flowering`/bloom cut gate, `fs25_boosted`-style pollination feeding stem quality, and a cool chain. **None of this exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — no distinct catalog id, no stem/bunch lot, no bloom cut gate, no flower cutter, no flower pollination entry, no flower grade or cooler. The oilseed `sunflower` machinery is live but is a different crop. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — no bunch enterprise and no fixed-seed ornamental-sunflower NAV. The oilseed 25¢/lb × 2,200 lb/ac reference must not be reused as a stem price. |

Findings: **Critical 4 · High 5 · Medium 3 · Low 1** (13 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| SF-01 | Critical | `sunflower_flowers` has no catalog row; only oilseed `sunflower` ("Sunflowers", 25¢/lb, 2,200 lb/ac) exists. |
| SF-02 | Critical | No crop-scoped flower cut or cutter; generic `harvest` would use combine/header logic. |
| SF-03 | Critical | No stem/bunch lot; grain moisture, test weight and silo-heating are the only lot mechanics. |
| SF-04 | Critical | No bloom-stage cut gate, stem-length grade or regrowth path for a cut-stem crop. |
| SF-05 | High | No distinct ornamental seed/plug SKU or population row; `seed-sunflower` is oilseed-only. |
| SF-06 | High | Pollination sensitivity is keyed to oilseed `sunflower` only; a hired hive cannot change flower stem grade. |
| SF-07 | High | No florist a/b/c/cull grades and no cents-per-bunch price; the oilseed 25¢/lb basis is the mispricing trap. |
| SF-08 | High | No flower cooler asset or nightly stem-decay caller. |
| SF-09 | High | No explicit alias guard preventing a future collapse into oilseed bushel/test-weight/self-heating logic. |
| SF-10 | Medium | No observation of bloom date, pollination status or stem-quality outlook. |
| SF-11 | Medium | Rain/wind/petal shatter does not reach a persisted stem grade; oilseed grain-fill heat path must not be reused. |
| SF-12 | Medium | No florist demand cap or unsigned-buyer fallback. |
| SF-13 | Low | Current design docs contain no flower/stem/florist text. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-01-identity-catalog-discovery-distinct-from-oilseed.md` | Not exposed; only oilseed identity resolves |
| 2 | `stage-02-site-and-soil.md` | Generic soil gates live; no flower block or hive option published |
| 3 | `stage-03-nutrition.md` | Generic N/P/K live; oilseed 50 lb/ac default must not substitute |
| 4 | `stage-04-weather-pollination-bloom-gate.md` | Celsius GDD live; pollination boost not keyed to flower crop |
| 5 | `stage-05-management-practices.md` | Generic interventions live; no cutter, no hive capacity input |
| 6 | `stage-06-planting-calendar.md` | Oilseed row only; no ornamental window |
| 7 | `stage-07-growth-and-monitoring.md` | Stand advance live; no pollination/stem outlook |
| 8 | `stage-08-harvest-timing.md` | No bloom-window forecast or stem gate |
| 9 | `stage-09-harvest-execution-stem-bunch-grading.md` | No stem/bunch lot; oilseed lot mechanics only |
| 10 | `stage-10-sale-economics-by-grade.md` | No florist grade or bunch price; 25¢/lb trap unverified |
| 11 | `stage-11-cold-chain-decay-price.md` | Generic produce decay live; no flower profile/cooler |
| 12 | `stage-12-unsellable-and-failed-output.md` | Generic fallback live; no flower lot or pollination-failed path |
| 13 | `stage-13-profit-invariants-repeatability.md` | Tick/NAV live; no flower season; alias guard unproven |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no `sunflower_flowers` caller is **not** an
implemented loop. Every material claim is tagged S/CA/R/H, and source wiring never proves
runtime success.
