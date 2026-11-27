# Feedlot cattle — agentic-readiness audit (index)

## Overall verdict

**Partially functional.**

The feedlot pen has a real, source-verified end-to-end spine: `buy_livestock` places up to 60 head at 120000¢/head through a balanced ledger posting and a stable herd id; `manage_livestock action:feed` debits catalog feed lots into a persisted feed reserve; `createLivestockSystem`/`advanceHerdForTick` turns that reserve into live weight, health, manure and attrition on every tick; `send_to_processing` and `process_livestock` remove head, book a receivable/lot and route it through Night settlement; `get_herd_status`/`buildObservation` expose the persisted state. Three advertised mechanics are **not** implemented as specified — carcass grade is a hard-coded `'A'`, the starting weight used by the live tick is 250 kg (not 380 kg), and the 0.8/0.6 phase-gain penalty is a feed-time, caller-supplied argument that never reaches the nightly cattle discipline — so the "graded carcass at 210¢/lb by grade" and "380→650 kg in 180 days" loops are not delivered.

- **Technical-support verdict:** Partially functional (spine works; grading, phase, THI, facility-capacity and heat-forecast stages are partial or advisory-only).
- **Economic viability verdict:** **Not verifiable** from this audit, with a source-derived feasibility concern. No fixed-seed dispatcher probe was run (no operator authorization), and the published scripted reference is not feedlot-specific. Source arithmetic shows a 250 kg start at 1.5 kg/day needs ~267 days to reach 650 kg, so the stated 180-day finish cannot be realized by the shipped tick under the default opening.

## Scope and persona

- **Entity:** `feedlot` ("Feedlot") only; cow-calf, dairy, crops, bees and processing plants are out of scope except as direct inputs (feed SKUs, a pen, a vet, a buyer, manure outlet).
- **Fixed seed:** `1` (source-derived arithmetic only — see evidence labels).
- **Ruleset:** `standard` (the leaderboard default; `realism_v1` noted only where it changes reachability).
- **Opening scenario:** `createRun` standard opening → `buy_livestock species=feedlot head=60` → `manage_livestock action:feed` with `cattle-grain` + `hay` (+ `silage` substitute), `manage_livestock action:water`, health/vet as needed → `send_to_processing species=feedlot` or `process_livestock product=graded-carcass` → `sell_product product=graded-carcass`.
- **Horizon:** 365 days / 1460 ticks (`runTick` called four times per day), single year with a second-pen repeat considered at the year boundary.

## Method and evidence labels

Work was source-first: all material claims were derived from current `src/` and catalog JSON **before** consulting any prior audit report. Prior reports were used only to preserve finding-style, not to establish status. No `bun test`, no full check chain, no live model provider, and no fixed-seed public-dispatcher probe was executed (explicit operator authorization not held).

Every material claim below carries exactly one label:

| Label | Meaning |
|---|---|
| `source-verified` | Derived by direct reading of current `src/` / catalog JSON with exact symbols and line numbers. Includes source-derived arithmetic. |
| `committed-artifact` | Dated committed evidence (e.g. `docs/reference/scripted-year-baseline.json`), not proof of today's runtime. |
| `runtime-probed` | Executed dispatcher run. **None in this audit.** |
| `historical` | Prior-report claim used only as context; cannot establish current status. |

**Source-only limitation:** this audit can prove a defect or an arithmetic impossibility, but cannot claim that a dispatcher path succeeds at runtime. "Reachable" and "Executed" below mean the registry/validation/handler chain is wired in source, not that a probe confirmed a successful call.

## Severity counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 2 | FL-02, FL-03 |
| High | 4 | FL-01, FL-04, FL-05, FL-06 |
| Medium | 5 | FL-07, FL-08, FL-09, FL-10, FL-11 |
| Low | 3 | FL-12, FL-13, FL-14 |
| **Total** | **14** | |

## Stage documents

| Stage | Gate summary | Verdict | Doc |
|---|---|---|---|
| 1 Identity, catalog, acquisition | Exposed/reachable/executed/settled; alias broken | Partially functional | [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md) |
| 2 Housing and siting | Species cap live; catalog facility capacities unreachable | Partially functional | [stage-02-housing-and-siting.md](stage-02-housing-and-siting.md) |
| 3 Ration and nutrition | Grain+hay live; grass-only hits gain, not grade | Partially functional | [stage-03-ration-and-nutrition.md](stage-03-ration-and-nutrition.md) |
| 4 Weather and thermal | Dry-bulb heat live; THI/humidity advisory only | Partially functional | [stage-04-weather-and-thermal.md](stage-04-weather-and-thermal.md) |
| 5 Health and biosecurity | Treatment, withdrawal, vet, quarantine live | Fully functional | [stage-05-health-and-biosecurity.md](stage-05-health-and-biosecurity.md) |
| 6 Breeding and lifecycle timing | Growth live; 380 kg start and phase penalty broken | Partially functional | [stage-06-breeding-and-lifecycle-timing.md](stage-06-breeding-and-lifecycle-timing.md) |
| 7 Daily management chores | Care tasks live; work-order capacity and dedupe missing | Partially functional | [stage-07-daily-management-chores.md](stage-07-daily-management-chores.md) |
| 8 Products and quality grading | Weight priced; grade hard-coded `'A'` | Not functional | [stage-08-products-and-quality-grading.md](stage-08-products-and-quality-grading.md) |
| 9 When to sell, price by quality | Weight-based 210¢/lb settles once; no grade price/weight gate | Partially functional | [stage-09-when-to-sell-and-price.md](stage-09-when-to-sell-and-price.md) |
| 10 Byproducts and manure | Manure accumulates/applies; facility handling and labour absent | Partially functional | [stage-10-byproducts-and-manure.md](stage-10-byproducts-and-manure.md) |
| 11 Death, disposal and disease | Mortality, movement, quarantine, sale blocks live | Fully functional | [stage-11-death-disposal-disease.md](stage-11-death-disposal-disease.md) |
| 12 Profit, invariants, repeatability | Ledger/NAV/invariants live; profitability not verifiable | Partially functional | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Top issues

1. **FL-02 (Critical)** — `process_livestock` mints every `graded-carcass` lot with `grade: 'A'` (`src/farmbench/tools/registry/animal-care.ts:927`); `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:623`) computes no grade. `GRADE_MULTIPLIERS['A'] = 1` (`src/farmbench/engine/market-sale-paths.ts:22`), so price is flat 210¢/lb by weight and a grass-only finish never lowers grade.
2. **FL-03 (Critical)** — `buyLivestock` never persists `avgWeightKg`; the live tick falls back to `CALIBRATED_START_WEIGHT_KG = weanWeightKg = 250` (`src/farmbench/engine/livestock.ts:57`, `:468`) while status readouts use `COHORT_START_WEIGHT_KG.feedlot = 380` (`src/farmbench/engine/livestock-health.ts:178`). At 1.5 kg/day the 180-day finish cannot reach 650 kg.
3. **FL-04 (High)** — `cattlePhaseGainFactor` is imported only by the feed handler (`src/farmbench/tools/livestock/registry-livestock.ts:470`); `herdDiscipline` applies a phase penalty only to broilers (`src/farmbench/engine/livestock-husbandry.ts:219`). Bought feedlot cattle keep `daysSinceBirth === undefined`, so expected phase is permanently `starter` and `finisher` is unreachable in 365 days.
4. **FL-01 (High)** — `canonicalSpeciesId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1075`) has no `beef_feedlot` case, so the calibrated alias resolves only in the internal tick map (`src/farmbench/engine/livestock-tick.ts:104`), not at `buy_livestock`.
5. **FL-05 / FL-06 (High)** — humidity/THI reaches observation but not `heatIntakeFactor` or `thermalBandsForDay` (dry-bulb only), and the 600/1000-head beef facility catalog entries have no agent-writable seam linking them to a pen or MMP compliance.

See [findings-and-fixes.md](findings-and-fixes.md) for the full ranked list, exact fix sites and regression scenarios, and [verification.md](verification.md) for the chain-of-custody of evidence.
