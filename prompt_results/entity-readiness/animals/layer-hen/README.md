# Layer hen — individual-entity audit index

Entity: `layer` ("Laying hen"). Persona: AI agent running a fixed-seed 365-day season with one laying flock.

- Verdict: **Partially functional** (technical support largely present; economic viability not established by a source-only audit).
- Seed/ruleset/horizon: no dispatcher run executed (no operator authorization for live dispatcher probes); all runtime evidence below is pure-helper `bun -e` arithmetic. Evidence classes: **source-verified**, **runtime-probed (pure helper)**, **not re-probed** (dispatcher).
- Docs read: all non-test `lat.md/*.md` (notably `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `catalog*.md`, `weather.md`, `scheduler.md`, `tool-*.md`, `agent-readiness.md`, `remediation-state.md`), root `README.md` and `CHANGELOG.md`.

## Stages

| # | Stage | Doc | Summary |
|---|---|---|---|
| 1 | Identity/catalog/acquisition | [stage-01](stage-01-identity-catalog-acquisition.md) | `layer` loads, 1,500 cap live; catalog *does* declare `starter_head:60`. |
| 2 | Housing/siting | [stage-02](stage-02-housing-siting.md) | 1.12 range premium enforced; >7-day bedding penalty live. |
| 3 | Ration/nutrition | [stage-03](stage-03-ration-nutrition.md) | layer-ration + cattle-grain substitute + switch penalty live. |
| 4 | Weather/thermal | [stage-04](stage-04-weather-thermal.md) | heat intake, photoperiod/molt production live. |
| 5 | Health/biosecurity | [stage-05](stage-05-health-biosecurity.md) | treatments, withdrawal, HPAI zone + indemnity live. |
| 6 | Breeding/lifecycle | [stage-06](stage-06-breeding-lifecycle-timing.md) | 21-day hatchery + forced molt live; `survivorsAfterDays` dead; 1.8 kg figure stale. |
| 7 | Daily chores | [stage-07](stage-07-daily-management-chores.md) | care tasks + routines wired with worker binding. |
| 8 | Products/grading | [stage-08](stage-08-products-quality-grading.md) | egg dozens/grade persisted; premium from state. |
| 9 | Sell/cull/price | [stage-09](stage-09-sell-cull-price-by-quality.md) | spent-hen thresholds + 150c/head; grade from state. |
| 10 | Manure | [stage-10](stage-10-byproducts-manure.md) | 0.025 kg/day accumulated in tick. |
| 11 | Death/disposal | [stage-11](stage-11-death-disposal-disease-failure.md) | depopulation removes herd and pays once; invariants present. |
| 12 | Profit/invariants | [stage-12](stage-12-profit-invariants-repeatability.md) | settlement path exists; no 365-day profitability probe run. |

- [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
