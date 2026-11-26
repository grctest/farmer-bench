# FarmBench individual-entity audit: Oats (`oats`, "Oats")

Standalone, source-first audit of one crop under `plan-prompt/crops-05-oats.md`. No dispatcher probes, no `bun test`, no full check chain, no live providers were run. Runtime behavior is **not re-probed**; every material claim is labeled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`.

## Adopted persona / scope

- **Seed:** fixed but not executed (no runtime probe authorized). All evidence is derived from source and committed catalog/artifacts; source arithmetic is used only to prove capability or impossibility, never runtime success.
- **Ruleset:** `standard` (whole-field path); `realism_v1` zoned seams are noted where they are the only live caller of a helper.
- **Opening scenario:** catalog-backed opening farm; `oats` seed SKU `seed-oats`, grain header `grain_header_20ft`, grain-handling profile `oats` (32 lb/bu, 14–18% harvest moisture, 12–13% safe storage, 16% severe elevator gate).
- **Horizon:** four-phase / 365-day crop year; planting window Mar 20–Apr 25 (catalog run days), harvest Jul 5–25, GDD 1,100 °C-days base 4.4 °C upper 29 °C, 90 bu/ac ceiling, 2.5 bu/ac seed rate, 60 lb/ac N reference.
- **Out of scope:** livestock, bees, orchard, greenhouse, processing except as capacity/buyer/bin inputs to oats.

## Verdicts

| Axis | Result |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** — the core oats loop (catalog → plant → GDD growth → harvest lot → sale → Night storage → NAV) is source-wired, but multiple advertised oats-specific seams (straw byproduct flag, nurse-crop role, N recommendation, flowering-date publication, feed/food-grade band) are unwired or unit-mismatched. |
| **Economic viability** | **Not verifiable from source alone** — no fixed-seed 365-day oats-only dispatcher run was authorized. The published reference year is whole-farm and profitable on one seed only; it does not establish `oats` profitability. |

Runtime success is **not** claimed. `committed-artifact` figures from `README.md`/`CHANGELOG.md`/`docs/reference/scripted-year-baseline.json` are dated evidence only.

## Stage index (§3)

| Stage | Document | Stage verdict |
|---|---|---|
| 1 | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Partially functional |
| 2 | [stage-02-site-soil.md](stage-02-site-soil.md) | Partially functional |
| 3 | [stage-03-nutrition.md](stage-03-nutrition.md) | Partially functional |
| 4 | [stage-04-weather-climate.md](stage-04-weather-climate.md) | Partially functional |
| 5 | [stage-05-management-practices.md](stage-05-management-practices.md) | Partially functional |
| 6 | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Partially functional |
| 7 | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Partially functional |
| 8 | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Partially functional |
| 9 | [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md) | Partially functional |
| 10 | [stage-10-sale-economics.md](stage-10-sale-economics.md) | Partially functional |
| 11 | [stage-11-storage-spoilage.md](stage-11-storage-spoilage.md) | Partially functional |
| 12 | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) | Partially functional |
| 13 | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Partially functional / economic not verifiable |

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **Critical 0, High 4, Medium 8, Low 4**.

Top findings:
- **OAT-01 (High)** — `straw_yielding` flag has no live consumer; no automatic straw byproduct lot at oats harvest.
- **OAT-02 (High)** — no oats nurse-crop option; `nurse` appears nowhere in `src/` and intercrop profiles exclude oats.
- **OAT-03 (High)** — the catalog's 60 lb/ac N reference never reaches a recommendation; the live uptake baseline is a different oats constant and `nitrogenStressFactor` has no live caller.
- **OAT-04 (High)** — `predictedFloweringDayFor` uses the full maturity GDD target, publishing a maturity date as the flowering date.
- **OAT-05 (Medium)** — `storage_sensitive` / high-airflow mould note is display-only; spoilage thresholds are crop-agnostic.

## Verification

See [verification.md](verification.md) for the method, evidence-class rules, gate results, and explicit non-probes.

## Grounding documents read

`README.md`, `CHANGELOG.md`, and all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` treated as the current map; `plans/` and `deferred/` were not used for status. Source-first: findings were formed from `src/` before prior audits were consulted.
