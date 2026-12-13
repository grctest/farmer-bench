# Laying hen (`layer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-01-layer-hen.md`

**Scenario anchor (chosen, not simulated):** seed `farmer-seed-11`, ruleset `realism_v1` (the only ruleset resolved by `resolveRunConfig`), opening scenario "60 purchased layers in a coop with range access", horizon 365 days / four ~91-day phases. No run was executed, so no seed-specific result is claimed.

**Evidence base:** source-only audit of the current tree. Evidence classes are `source-verified`, `committed-artifact`, `runtime-probed` (none), or `historical`. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the flock loop exists end to end at source - catalog identity `layer` / "Laying hen", a 1,500-head species cap, housing and range seams, layer ration plus heat intake, the 21-day incubator and layer program, photoperiod/molt production factors, egg accrual and dozen conversion, range-egg premium from persisted origin, spent-hen cull classification, bedding-health debit, manure accrual/application, mortality settlement, HPAI reporting with a 6.2-mile control zone, depopulation with an indemnity, and state invariants. The loop is not fully functional because the opt-in poultry lifecycle can only reduce lay (L-F01), spent-hen pricing is inverted and lateness-insensitive (L-F02), and several material gaps remain.
- **Economic result: not established.** No fixed-seed 365-day run was performed. The egg anchor (320c/dozen) and spent-hen salvage (150c/head) are provisional low-confidence catalog values; source arithmetic cannot prove flock profitability.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Fully functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Partially functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Partially functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding, lifecycle and timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily management chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Fully functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Sell/cull timing and price by quality | Partially functional | [stage-09-cull-pricing.md](stage-09-cull-pricing.md) |
| 10 | Byproducts and manure | Partially functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Fully functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Finding summary

7 active findings: **0 Critical, 1 High, 5 Medium, 1 Low.**

| ID | Severity | Stage | Title |
|---|---|---|---|
| L-F01 | High | 6 | Opt-in poultry lifecycle is a strict lay penalty; unregistered flocks bypass it |
| L-F02 | Medium | 9 | Spent-hen months-late discount is inert and spent hens out-price prime hens |
| L-F03 | Medium | 1 | Advertised 60-head starter is not a purchase minimum |
| L-F04 | Medium | 5 | Natural HPAI infection exists, but the catastrophe chain requires an explicit report |
| L-F05 | Medium | 10 | Manure is priced in the catalog but has no herd-to-lot sale outlet |
| L-F06 | Low | 6 | Layer market weight is 2.0 kg in source, not the claimed 1.8 kg |
| L-F07 | Medium | 4 | Thermal band authority is species-blind; poultry heat sensitivity is not encoded |

Full details, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).
