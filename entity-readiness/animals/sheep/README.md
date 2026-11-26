# Sheep flock — agentic-readiness audit (index)

## Overall verdict

**Partially functional.**

The sheep loop is substantially implemented in current source: catalog identity and purchase, hay/mineral ration with a live copper-toxicity outcome, heat/flystrike discipline, breeding/gestation with a 147-day window, annual shearing, cull/lamb/wool settlement, manure accounting and NAV/scoring all have concrete handlers and persisted state. Several specifically advertised mechanics are missing, advisory-only, or disagree between catalog and engine, so the flock cannot be called fully functional. No runtime dispatcher probe was executed; all findings are source-derived.

- **Technical-support verdict: Partially functional.** The core state-mutation chain exists and is reachable through the public registry, but stage 3 (ration rejection), 5 (pre-feed copper disclosure), 7 (capacity-bound chores), 8 (quality grading), and 10 (manure store authority) have documented gaps.
- **Economic viability verdict: Not verifiable.** This is a source-only audit with no live dispatcher probe and no flock-specific P&L measurement. The published 365-day reference (`docs/reference/scripted-year-baseline.json`, seed 3 profitable / seeds 1–2 unprofitable per root `README.md` and `CHANGELOG.md`) is a committed-artifact and a whole-farm crop-and-layer script, not proof of sheep profitability.

## Scope, persona, method

- **Entity:** `sheep` (display name `Sheep`) only; cattle/dairy/crops/bees/out-of-scope except as capacity, feed, buyer or manure outlets.
- **Seed:** 3 (the published profitable reference seed). **Ruleset:** `standard` (default; whole-herd detail). **Opening scenario:** canonical standard opening (no herd at start; flock must be bought). **Horizon:** 365 days / 1460 ticks; a second year is considered for repeatability from source semantics only.
- **Method:** source-first. All non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md` were read first as the implementation map; current `src/` was then traced from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` were used only as the map and for preserving prior IDs/historical context; `plans/` and `deferred/` were not consulted.
- **No runtime probe:** `bun test`, the full `check` chain, and live providers were not run. A fixed-seed public-dispatcher probe requires explicit operator authorization that was not granted, so **runtime behavior is explicitly not re-probed**. No claim in this folder is labelled `runtime-probed`.

### Evidence labels

- **source-verified** — claim derived by reading current `src/` in this audit.
- **committed-artifact** — dated repository artifact (lat doc / README / CHANGELOG / reference baseline) reflecting an earlier run or report.
- **runtime-probed** — would require an executed dispatcher probe; none performed here.
- **historical** — prior audit/report statement used only to preserve an ID or suggest a probe; not current status.

## Stage documents

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional |
| 2 Housing & siting (best/worst) | `stage-02-housing-siting.md` | Mostly functional |
| 3 Ration & nutrition (copper trap) | `stage-03-ration-nutrition.md` | Partially functional |
| 4 Weather & thermal conditions | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health & biosecurity | `stage-05-health-biosecurity.md` | Partially functional |
| 6 Breeding & lifecycle timing | `stage-06-breeding-lifecycle.md` | Mostly functional |
| 7 Daily management chores | `stage-07-daily-chores.md` | Partially functional |
| 8 Products & quality grading | `stage-08-products-grading.md` | Not fully functional |
| 9 Sell/cull & price by quality | `stage-09-sell-cull-price.md` | Mostly functional |
| 10 Byproducts & manure | `stage-10-manure.md` | Partially functional |
| 11 Death, disposal, disease failure | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional / economics not verifiable |

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 5 |
| Medium | 7 |
| Low | 3 |
| **Total** | **15** |

## Top issues

- **SH-01 (High)** — `evaluateRation` does not enforce sheep's `forbidden: ['mineral-mix']`; hay + cattle mineral-mix is scored as a complete ration. The full copper outcome only fires on the separate `minerals` action. `src/farmbench/engine/livestock-ration.ts:179`, `:82`.
- **SH-03 (High)** — the 80-head `HERD_CAPACITY_CAPS.sheep` cap is skipped whenever a `housingId` is supplied, so a large-capacity structure lets a caller buy an unbounded flock. `src/farmbench/tools/livestock/registry-livestock-sales.ts:1156`, `:1167`.
- **SH-04 (High)** — wool grade is hard-coded `A`; no health, strike or fleece state can downgrade a clip, and the `husbandry_task shear` path mints an ungraded lot. `src/farmbench/engine/animal-enterprises.ts:230`, `src/farmbench/tools/registry/animal-care.ts:331`.
- **SH-05 (High)** — copper math is applied at the `minerals` action, not at the tick from persisted mineral choice; the tick only applies a simplified feed-lot factor. `src/farmbench/engine/livestock-nutrition.ts:678`, `src/farmbench/engine/livestock-tick.ts:917`.
- **SH-11 (High)** — husbandry chores (`husbandry_task`, feed/water, species chores) mutate herd state directly and never bind scheduler/contractor capacity, so the "Executed / capacity-bound" gate fails for daily chores. `src/farmbench/tools/registry/animal-care.ts:219`, `src/farmbench/engine/scheduler/index.ts`.

Full ranked list, exact fixes and positive/negative regression scenarios: `findings-and-fixes.md`. Verification status and non-probe declaration: `verification.md`.
