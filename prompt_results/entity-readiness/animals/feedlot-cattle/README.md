# Feedlot cattle — individual-entity audit index

Entity: `feedlot` ("Feedlot"), with calibrated alias `beef_feedlot`. Persona: AI agent running a fixed-seed 365-day season with one finishing pen.

- Verdict: **Partially functional** (technical support present; economic viability not established by a source-only audit).
- Evidence: source-verified direct reads plus pure-helper `bun -e` probes; **no dispatcher probe executed**. Classes: source-verified, runtime-probed (pure helper), not re-probed.
- Docs read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.

## Stages

| # | Stage | Doc | Summary |
|---|---|---|---|
| 1 | Identity/acquisition | [stage-01](stage-01-identity-catalog-acquisition.md) | 0–60 head, 120,000¢/head; `beef_feedlot` alias is tool-level. |
| 2 | Housing/siting | [stage-02](stage-02-housing-and-siting.md) | 600-head CFO barn / 1,000-head open lot enforced. |
| 3 | Ration/nutrition | [stage-03](stage-03-ration-and-nutrition.md) | grain+hay, silage substitute, grass-only grade hit live. |
| 4 | Weather/thermal | [stage-04](stage-04-weather-and-thermal.md) | THI intake live; carries to carcass weight. |
| 5 | Health/withdrawal | [stage-05](stage-05-health-and-biosecurity.md) | withdrawal blocks carcass sale; vet live. |
| 6 | Lifecycle/phases | [stage-06](stage-06-breeding-and-lifecycle-timing.md) | 90/365 d phases, 0.8/0.6 gap penalty live; 650 kg @180 d. |
| 7 | Daily chores | [stage-07](stage-07-daily-management-chores.md) | care/routines capacity-bound. |
| 8 | Products/grading | [stage-08](stage-08-products-and-quality-grading.md) | 210¢/lb; prime vs standard grade state-derived. |
| 9 | Sell/price | [stage-09](stage-09-when-to-sell-and-price.md) | graded-lb pricing; no caller override. |
| 10 | Manure | [stage-10](stage-10-byproducts-and-manure.md) | 20 kg/head/day; facility handling live. |
| 11 | Death/disposal | [stage-11](stage-11-death-disposal-disease.md) | mortality/disease removal, invariants. |
| 12 | Profit/invariants | [stage-12](stage-12-profit-invariants-repeatability.md) | settlement primitives live; no 365-day probe. |

- [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
