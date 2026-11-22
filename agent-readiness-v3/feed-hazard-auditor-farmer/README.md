# Agent readiness (v3) — the feed-hazard auditor farmer

Fresh, source-grounded audit of whether an AI agent whose only edge is **refusal** can run a coherent 365-day season through FarmBench's public tool surface: screening rations and stored lots for hazards, quarantining suspect feed, and reformulating around risk so health, condition and survival are never cut by contaminated feed. This is a genuine re-derivation from CURRENT code and fresh seed-1 dispatcher probes. There is no prior `feed-hazard-auditor-farmer` audit in v1 or v2; the v3 `ration-fcr-farmer`, `bin-silo-steward-farmer`, `biosecurity-disease-farmer` and `forage-hay-enterprise-farmer` folders and the v2 cross-persona record were read for context only, not copied.

## Scope

- In scope: four-phase / 365-day clock; public registry/dispatcher; `feedHazardTrigger` / `feedHazard` / `feedHazardLotNotice`; `feedHazardHealthFactor`; `reserveQualityReport` / `conditionDrift` / `dailyMortality`; `mycotoxinRiskIndex` / `siloHeatingRisk` / `advanceWetHoldingClocks` / `failedStorageSpoilageFactor`; ration screening and lot-sampling tools; `buildObservation`; NAV.
- Out of scope: ration mix optimisation, breeding, standalone health programmes, marketing strategy, farmer home life and succession. Sale paths are examined only where a hazard flag changes settlement (stage 6/7).

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `nutrient-herd-detail`, `livestock-systems`, `compliance-trade`, `crops`, `tool-domains`, `tool-catalog`.
2. Checked for related v1/v2 folders (none for this scenario) and skimmed sibling v3 audits for format/context; every claim below was re-derived from current source.
3. Adopted the persona with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live model provider), calling tools through the public dispatcher only.
4. Ran seed-1 probes: tool discovery (`listTools()`, 401 tools), engine-helper probes, buy/feed/water/condition/sample/storage calls, a 365-day **screening** season and a 365-day **hazard-fed** season, and an observation-shape dump.
5. Traced all seven stages for exposed / reachable / functional (real state mutation and settlement, not a no-op or notice-only result).

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe outputs are reported as observations, not citations.

## Fresh bottom line

**The hazard math exists as pure engine helpers, but the feed-hazard refusal loop is NOT live or economical through the public tool surface.**

- **Dead trigger (FH-2):** `feedHazard` recognizes only four legacy ingredient strings (`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`) at `src/farmbench/engine/livestock-depth.ts:197-239`. The night tick calls it with a **catalog SKU** (`hazardLot.productId`, `src/farmbench/engine/livestock-tick.ts:669-672`), which always returns `{ hazardous: false, note: 'Unknown ingredient' }`. Probe: `feedHazard('cattle-grain',600)` and `feedHazardTrigger('cattle-grain',600)` → `Unknown ingredient`; a 730-day two-season probe produced **zero** `FEED_HAZARD_LOT` notices. `feedHazardHealthFactor` and `feedHazardLotNotice` are therefore unreachable from the live path.
- **No pre-feed visibility (FH-1):** `get_inventory` returns only `id/productId/quantity/unit/valueCents` — no moisture, spoilage or mycotoxin flag. `buildObservation`'s `HerdObservation` carries only `id, speciesId, head, feedReserveKg, healthPct, waterReserveL, productUnits` (`src/farmbench/engine/observe.ts:502,691-695`). `manage_livestock action=reserves` derives `feedQuality` from **value per kg**, not spoilage (`src/farmbench/engine/livestock-reserves.ts:52,273-277`). An agent cannot see danger before feeding.
- **Health cuts are real but only via a hidden caller argument (FH-3):** `assessFeedHazard` applies an 8-point health penalty for `moldRisk: 'moldy'` (`src/farmbench/engine/livestock-ration.ts:264-270`), applied in `feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:372,451`). Probe: health 96 → 88.5 only when `moldRisk:'moldy'` was guessed; feeding the same lot with no flag caused no cut. A stored lot's own spoilage state is **never read** at feed time.
- **No quarantine (FH-6):** there is no hold/dispose/replace tool for suspect feed. `sample_lot` (`src/farmbench/tools/registry/markets-specialty.ts:414-459`) is an **identity-preservation/IP-contract** tool that returns `UNKNOWN_PROGRAMME` without a speciality programme; probe left the lot unchanged.
- **Hazards are cosmetic in settlement (FH-4/FH-5):** 365-day seed-1 seasons ended at −5,894,995¢ (clean screening) vs −5,818,156¢ (364 moldy feeds, health driven to 0) — feeding hazards was **~77k¢ better**, and both kept **head = 12**. Health never enters the live mortality rate (`src/farmbench/engine/livestock-tick.ts:770-783`), and `dailyMortality` floors sub-1 expected deaths to zero every day (`src/farmbench/engine/livestock-reserves.ts:228-235`).
- **Mycotoxin path is sale-side only (FH-7):** `mycotoxinRiskIndex` reaches the agent only in `settle_elevator` output (`mycotoxinRisk`/`mycotoxinSuspect`, grade → `sample`, `src/farmbench/tools/registry/logistics.ts:663-669,918-919`), never as a pre-feed warning. Prompt-cited `failedStorageSpoilageFactor` actually lives in `infrastructure-assets.ts:283`, not `storage-logistics.ts`.
- **No profitability floor (FH-8):** both seasons lost ~$59k; the known cross-persona calibration residual, requiring external economic data.

Verdict: feed-hazard screening is a **real pure-function mechanic with a dead live loop**. Fixing FH-1/FH-2/FH-3/FH-5/FH-6/FH-7 is locally implementable; FH-8 needs calibration.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FH-1 | High | NEW | No pre-feed hazard visibility in `get_inventory` / `buildObservation` / `action=reserves`. |
| FH-2 | High | NEW | Catalog-feed hazard trigger dead: `feedHazard` only knows 4 legacy strings; 0 notices in 730 days. |
| FH-3 | High | NEW | Health cut only from hidden `moldRisk`; stored-lot spoilage never read at feed time. |
| FH-4 | High | NEW | No economic punishment for hazards: hazard year NAV −5,818,156¢ beat screening −5,894,995¢. |
| FH-5 | High | NEW | Health excluded from live mortality; sub-1 `floor` deaths never accumulate; condition drift overwritten. |
| FH-6 | High | NEW | No feed-lot quarantine/hold/dispose/replace tool; `sample_lot` is an IP-contract tool. |
| FH-7 | Medium | NEW | Mycotoxin risk surfaces only at sale; `failedStorageSpoilageFactor` path/citation drift. |
| FH-8 | High | NEW | No profitability floor; both seed-1 seasons ~−$59k (external calibration residual). |
| FH-9 | Medium | NEW | `manage_storage` has no status/inspection action; no agent-visible storage hazard readout. |
| FH-10 | Medium | NEW | Reserve quality is a price-per-kg proxy, not a moisture/toxin test; no enforceable quality gate. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — hazard flags on rations and stored feed before feeding |
| [stage-2-triggering.md](stage-2-triggering.md) | Triggering — feed-hazard triggers on dangerous rations and lots |
| [stage-3-health-cuts.md](stage-3-health-cuts.md) | Health cuts — contaminated-ration health factors |
| [stage-4-condition.md](stage-4-condition.md) | Condition — condition drift and mortality after exposure |
| [stage-5-quarantine.md](stage-5-quarantine.md) | Quarantine — suspect-lot handling, disposal, replacement |
| [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md) | Mycotoxin — warm wet storage and spoilage reaching feed |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day screening vs hazard feeding |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact file/symbol-level fixes |

## Severity legend

- **High** — blocks a correct or profitable hazard-screening year, or corrupts a core hazard/health/economic mechanic.
- **Medium** — survivable but material: dead mechanic, missing decision information, or citation/path drift.
- **NEW** — not present as a scenario-specific finding in any prior v1/v2 audit of this persona.
