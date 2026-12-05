# 103 — Verification (no execution)

Method: read/glob/grep + lat-file reads only. No bash, tests, lint, typecheck, `lat check`, scripts, or providers were run (per operator HARD constraint). Runtime behavior is **not re-probed**; dispatcher success is inferred from source call chains only.

## §1 documents read

Root `README.md`, `CHANGELOG.md`; `lat.md/livestock-systems.md`, `community-welfare.md` (focus files). The §1-named implementation-map files `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do not exist directly under `lat.md/` in this tree (glob `lat.md/*.md`); `tool-catalog.md`/`tool-plumbing.md`/`tools.md` exist and their contracts were cross-checked via registry source. `lat locate` returned no sections for the focus headings, so direct reads were used.

## Registry → invocation chain (source-verified)

`TOOL_REGISTRY` construction + uniqueness (`tools/registry.ts:584-650`) → `providerVisibleTools` (:771-773) → `exportToolSchemas` (:837+) → `availableToolsForState` (:745-764, phase + `available` + prerequisite + LIVESTOCK_ONLY_TOOLS) → `validateToolArgs` (`runner/tool-validation.ts:106`) / `normalizeToolArgKeys` (`tools/registry-types.ts:358`) → `invokeTool` (`runner/dispatcher.ts:967`) → handlers (`buyLivestock`, `manageLivestock`, `sellLivestockProduct`) → engine tick (`livestock-tick.ts#advanceHerdForTick/#finalizeHerdTick`) → Night gestation (`livestock-tick.ts:775`) → observation (`cohortStatus`, gate readouts) → ledger/NAV (`scoring.ts#computeNav`, `livestock-value.ts#removeHeadAndValue`).

## Symbol existence / caller checks (grep, src only)

| Symbol | Owner | Live callers |
|---|---|---|
| `FEEDLOT_PURCHASE_WEIGHT_KG` | `livestock-growth.ts:45` | buy handler, cohort start, calibrated start |
| `feedConversionAtWeight` | `livestock-growth.ts:194` | readouts/pricing only — see F103-02 |
| `dailyGainCeilingKg` | `livestock-growth.ts:180` | `cohortGrowthPotentialKg` → tick |
| `evaluateRation` / `rationSwitchPenalty` | `livestock-ration.ts:210/460` | feed handler, `herdDiscipline` Night |
| `livestockSaleGate` | `livestock-sale-gate.ts:405` | sales/depth/animal-care/markets outlets |
| `procedureAdjustedSaleCents` | `livestock-sale-gate.ts:145` | `registry-livestock.ts:2480,2645` |
| `breedable` | `advanced-reproduction.ts:124` | sync/embryo gates |
| `breedingSpeciesForHerd` | `registry-livestock-sales.ts:1553` | breed/preg-check handlers |
| `herdBreedingSpecies` | `livestock-breeding.ts:372` | Night rebreed notice |
| `FEEDLOT_NOT_BREEDABLE` | — | **absent (0 grep hits in src)** — F103-01 |

## Claims register

- Source-verified: purchase weight/age, gain tick path, ration/switch penalties, sale gate order and single cash posting, all three breeding mappings, wean eligibility arithmetic, NAV premium bucket.
- Committed-artifact: reference-driver unprofitability (README); none used to prove feedlot profitability.
- Runtime-probed: none. Historical: prompt §6 notes only.
