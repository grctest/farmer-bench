# Prompt: The honey-humidity-storage farmer

Static audit report for `prompts/environmental-prompts/35-honey-humidity-storage-farmer.md`, re-derived from the current tree and targeted fixed-seed runtime probes on 2026-12-28.

## Overall verdict

**Ready end-to-end after remediation.** The honey storage-quality mechanics are live and consequential (humidity, warm storage, and cold crystallization downgrade stored lots; grade changes lot value), the weather → storage chain is connected with calibrated warm/cold reachability, the storage route is registered and now offers a bounded paid `storageClimate` control, harvested honey lots carry traceable apiary origin and settle through `sell_product`, residue holds are scoped to the affected colony/lot, and the weekly carryover cost is compulsory on the Night tick.

- Technical support: 9/9 prompt source anchors resolve; 0 cited symbols are declaration-only.
- Runtime evidence: targeted fixed-seed regression suite (`tests/unit/engine/honey-storage-environmental.test.ts`) plus the apiary unit/runner suites (see [verification.md](verification.md)); the full 365-day dispatcher run was not re-executed (runtime cost).
- Economic result: storage quality demonstrably changes lot value and settled price (A 500 c/lb vs processing 200 c/lb) and the harvested honey sale now settles cash end-to-end.

## Stage verdicts

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Working — reads expose storage state, holds and storage-merged `effectiveHoneyGrade`/`saleGrade` |
| 2. Harvest capacity | [02-harvest-capacity.md](02-harvest-capacity.md) | Working — capacity and labour gates bind; extraction quote projects storage grade |
| 3. Storage conditions | [03-storage-conditions.md](03-storage-conditions.md) | Working — warm, humid, moisture and cold-crystallization paths reachable; paid climate control lever added |
| 4. Weather linkage | [04-weather-linkage.md](04-weather-linkage.md) | Working — seeded weather drives storage climate (EMA) with heat-dome events threaded |
| 5. Residue holds | [05-residue-holds.md](05-residue-holds.md) | Working — holds block the affected colony/lot; clean siblings harvest and sell |
| 6. Sale and grade | [06-sale-grade.md](06-sale-grade.md) | Working — traceable lots settle at the storage-merged grade |
| 7. Profit | [07-profit.md](07-profit.md) | Working — storage is consequential and the honey loop converts to cash |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) — symbol/anchor checks, probe scripts and evidence classes.

## Evidence classes

- `source-verified`: symbol/file existence, call-graph wiring and constant checks against current `src/`.
- `runtime-probed`: focused fixed-seed (`seed 1`) handler/dispatcher probes and a 365-day model-level weather→storage simulation.
- `not-probed`: full 365-day dispatcher season run (not executed; runtime cost).

## Method

- Read all non-test `lat.md` docs (`lat.md/livestock.md`, `enterprise-economics.md`, `weather.md`, `tool-domains.md`, `compliance-trade.md`, `simulation.md`, `state-model.md`, etc.) and `README.md`; did not read `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`.
- Re-derived each stage from current source: `apiary-quality.ts`, `bees.ts`, `bees-winter-storage.ts`, `weather.ts`, `food-safety.ts`, `observe.ts`, `observe-alerts.ts`, `registry-apiary-harvest.ts`, `registry-livestock-bees-storage.ts`, `registry-livestock-bees-actions.ts`, `registry-livestock-sales.ts`, `foundation.ts`.
- Ran focused seed-1 probes with the public handler/registry code (no live model provider).

