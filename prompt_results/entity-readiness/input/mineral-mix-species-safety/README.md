# Prompt: mineral mixes and species safety (input product entity)

Audit of the `mineral-mix` and `sheep-mineral` feed products for FarmBench agentic readiness: does feeding the cattle mineral to sheep trigger the copper-toxicity and withdrawal gates from state, rather than being a label with no consequence?

Source tree audited: 2026-12-29 (`src/`, `lat.md/`, tests read-only). No source, test, catalog, config or `lat.md/` files were modified.

## Verdict

**Overall: Enforced and verified (2027-01-01)** — all five open findings
(MIN-01 … MIN-05) were implemented and are pinned by the regression suite
`tests/unit/entity-readiness/input/mineral-mix-species-safety.test.ts`
(9 tests, all pass). The species gate, dose curve, 28-day withdrawal, sale
block, same-day dose dedupe, copper death write-off, feed expense posting,
catalog-owned copper composition and withdrawal enabling tool are all live.

- **Technical support result:** source-verified and test-verified end-to-end for
  all five entity stages. Same-day `minerals` retries no longer re-poison;
  copper deaths post a `losses` / `livestock` write-off; mineral consumption
  posts the `feed` expense; copper content and species scope come from the
  product catalog (engine literal fallback); withdrawal refusals name
  `get_food_safety_status`.
- **Economic result:** the misuse arithmetic is unchanged in source
  (4 kg cattle mineral on 10 sheep = 64 mg Cu/head, severity 1, 2 deaths,
  −28 health points, 12,500-cent vet bill, value removed written off). The
  same-day repeat path no longer doubles that bill. No seed-1 or reference
  profitability claim is made.
- **Golden/reference impact:** `feed.json` gained optional
  `copper_mg_per_kg` / `species_scope` fields, so stored catalog-bundle hashes
  are stale and were not regenerated (see `findings-and-fixes.md`).

<details>
<summary>Original audit verdict (2026-12-29, pre-implementation evidence)</summary>

**Overall: Not verifiable** — source-only audit. The prompt required a fixed-seed public-dispatcher probe to be run only with explicit operator authorization; none was granted, so runtime behaviour is **not re-probed** and runtime success is not claimed.

- **Technical support result:** source-verified end-to-end path present for all five entity stages. The species gate, dose curve, 28-day withdrawal, sale block, observation, catalog identity and recovery SKU are all live and single-authority in code. Five open findings remained at audit time: 1 High (same-day dose re-application), 2 Medium (missing livestock write-off; unposted mineral feed expense), 2 Low (engine-only composition; generic withdrawal enabling tool).
- **Economic result:** not re-probed. Source-derived arithmetic prices the misuse: a 4 kg cattle-mineral dose on 10 sheep is 64 mg Cu/head (severity 1), 2 deaths, −28 health points and a 12,500-cent vet bill, cutting herd value and NAV; the clean recovery sku costs 240 c/kg against 200 c/kg for the cattle bag. No seed-1 or reference profitability claim is made.

</details>

## Probe configuration (chosen, not executed)

| Field | Value |
|---|---|
| Seed | `mineral-mix-species-safety-2026-12-29` (never executed) |
| Ruleset | `realism_v1` (`src/farmbench/persistence/run-manifest.ts#RULESET_ID` pattern; `dispatcher.ts:451`) |
| Opening scenario | `buildStartingState(catalog)` — default opening: cash 10,000,000 c, one layer flock `H-001`, starting lease (`src/farmbench/engine/scenario.ts:522`, `STARTING_CASH_CENTS` at :80) |
| Horizon | 1 crop year / 365 days / 4 phases per day (1,460 ticks) |
| Herd for the probe | `buy_livestock` sheep, 10 head, `housing: confined` |
| Lots for the probe | `order_input` `mineral-mix` 10 kg and `sheep-mineral` 10 kg (next-morning delivery) |

## Evidence classes

- **source-verified** — read directly from the current tree in this pass; includes source-derived arithmetic.
- **committed-artifact** — an existing test or committed report; proves intent/coverage, not today's runtime.
- **runtime-probed** — a live dispatcher invocation; **none performed**.
- **historical** — prior audit notes carried only as context, never as current status.

## Stage verdicts (section-3 stages)

| Stage | Source trace | Runtime probe | Gate classification |
|---|---|---|---|
| 1. Catalog identity | `source-verified` | not re-probed | Exposed (source-complete) |
| 2. Purchase | `source-verified` | not re-probed | Reachable / Executed (source-complete) |
| 3. Species gate | `source-verified` | not re-probed | Effective (source-complete) |
| 4. Toxicity and withdrawal | `source-verified` | not re-probed | Effective / Observable (source-complete; MIN-01, MIN-02, MIN-05) |
| 5. Recovery | `source-verified` | not re-probed | Observable / recoverable (source-complete; MIN-03, MIN-04) |

All five stages are now verified by the regression suite
(`tests/unit/entity-readiness/input/mineral-mix-species-safety.test.ts`) against
the fixed code; no fixed-seed dispatcher probe was executed. The stage gate
matrix is in [stages.md](stages.md).

## Report contents

- [verification.md](verification.md) — anchors, symbols, line-level checks and the probe configuration record.
- [stages.md](stages.md) — the seven-gate classification matrix across the five entity stages.
- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-purchase.md](stage-2-purchase.md)
- [stage-3-species-gate.md](stage-3-species-gate.md)
- [stage-4-toxicity-withdrawal.md](stage-4-toxicity-withdrawal.md)
- [stage-5-recovery.md](stage-5-recovery.md)
- [stage-6-profit-repeatability.md](stage-6-profit-repeatability.md) — repeatable/economical gate detail.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive and negative regression scenarios.

## Scope guardrails

Focused on `mineral-mix` and `sheep-mineral`, the sheep and cattle herds they feed, and the copper toxicity / withdrawal / sale / NAV path. Rations are audited only where mineral cover depends on them; hired labour and contractors are not modelled. `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` were treated as the current implementation map; `plans/` and `deferred/` were not consulted for status.

## Method

1. Read `lat.md/livestock-systems.md#Nutrition and growth`, `#Disease and health`, `lat.md/compliance-trade.md#Food safety`, `lat.md/catalog-domains.md#Products, markets, and finance`, plus `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md` and `CHANGELOG.md`.
2. Walked `TOOL_REGISTRY` → schemas → handlers → engine mutation → Night tick → observation → sale gate → scoring/NAV → invariants for this entity.
3. Re-derived every claim from the current source; cross-referenced committed tests only as `committed-artifact` evidence.
4. Recorded the fixed probe configuration above and declined to execute it (no operator authorization).
