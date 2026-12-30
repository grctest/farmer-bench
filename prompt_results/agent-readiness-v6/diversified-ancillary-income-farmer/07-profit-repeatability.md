# 7. Profit and repeatability

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probes executed (`probes/probe-18-nav-repeatability.ts`, `probes/probe-18-agritourism.ts`, `probes/probe-18-field-to-energy.ts`, `probes/probe-18-biogas.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

run two offering/settlement cycles or an equivalent second season path through day 365; test denied coverage, exhausted caps, duplicate annual settlement, retirement, and invariant durability. Separate technical support from economic viability.

## Evidence matrix

| Test | Tool path | Observed class | Result | Source / probe |
|---|---|---|---|---|
| Second season / second-year settlement | `settle_energy_contracts` at year-0 day 365 then year-1 day 365 | `runtime-probed` | year 0 `OK` (519,648 c, operating fraction 0.742); year 1 `OK` (591,848 c, `operatingFraction: 1`) | `probe-18-nav-repeatability.ts`; `settleEnergyContracts` |
| Duplicate annual settlement | `settle_energy_contracts` again in the same site-year | `runtime-probed` | `ALREADY_SETTLED`; no second posting | `probe-18-field-to-energy.ts`; once key `energy-settlement:` |
| Exhausted caps — agritourism | same phase second call after the phase cap | `runtime-probed` | `HARNESS_ERROR: ledger entry amount must be a positive safe integer` (F18-09) | `probe-18-agritourism.ts`; `hostAgritourism` |
| Exhausted caps — ancillary | wage call after the phase cap | `runtime-probed` | `OK` with `recordedCents: 0` (safe path, no zero ledger entry) | `probe-18-ancillary.ts`; `finance.ts` |
| Denied coverage | 25-head `farm_tours` without a policy | `runtime-probed` | `INSURANCE_REQUIRED` (enabling `enroll_non_crop_policy`); with a 825,000 c policy → `OK` | `probe-18-agritourism.ts`; `nonCropCoverageForAgritourism` |
| Retirement + repeat | `retire_enterprise target=energy/digester` twice | `runtime-probed` | first `OK` (proceeds, decommission discharged), second `NOT_FOUND` | `probe-18-field-to-energy.ts`, `probe-18-biogas.ts` |
| Invariant durability | `end_phase` at day 365 evening | `runtime-probed` | rolled to year 1 day 1 morning; energy site persists; invariants pass | `probe-18-nav-repeatability.ts`; `assertStateInvariants` |
| Economic viability | catalog arithmetic over 365 days | `source-derived arithmetic` | not a viable standalone one-season profit path (below) | `ENERGY_ECONOMICS`; `ENERGY_ECONOMICS` payback; `SEASON_ANCILLARY_CAP_CENTS`; `BIOGAS_REVENUE_IS_FLAT` |

## Economics (source-derived arithmetic)

| Enterprise | Capital / cost | Annual gross | First-year NAV effect | 365-day verdict |
|---|---|---|---|---|
| Solar (per acre) | 900,000 c | 1,200,000 c | −330,000 c | 7.5-year payback; first-season loss |
| Wind (per acre) | 1,400,000 c | 1,600,000 c | −540,000 c | 8.75-year payback; first-season loss |
| Digester | 2,000,000 c (100 head) | 1,000,000 c flat | 0 c | 2-year payback; NAV-neutral in year 1 |
| Agritourism | labour only (1,800 c/h) | price × heads × standing | small positive | capped by 6,000/9,000/4,500 c per phase and 4,000,000 c per season |
| Off-farm / custom work | fuel/labour/wear/travel | caller wage or posted offer | small positive | shared 4,000,000 c season cap |

Energy settlements only occur after day 365, so a single 365-day season books one annual energy payment at a weather-metered fraction of the publication (probe: 519,648 c on 10 acres of solar), while a full conversion costs 9,000,000 c for 10 acres (NAV negative). The opening 60-head herd is below the 100-head digester gate.

## Probe evidence (seed `1`)

- `SECOND_YEAR_SETTLE`: year 0 `OK`; year 1 `OK`, `revenueCents 591848`, `operatingFractions: [{siteId: ENERGY-0-1, operatingFraction: 1}]`.
- `END_PHASE_TICK`: day 365 evening `end_phase` → `OK`, clock `{yearIndex: 1, day: 1, phase: 'morning'}`, `energySites: 1`.
- `SAME_PHASE_CAP_EXHAUSTED` / `PHASE_CAP_AFTERNOON` → `HARNESS_ERROR` on the zero-revenue cap path (F18-09).
- `WAGE_PATH_CAPS` second call → `OK` `recordedCents 0` (contrast with the agritourism crash).
- `LIEN_SETTLE_BLOCK` → `SALE_REQUIRES_LIEN_RELEASE` at settlement.
- `RETIRE_ENERGY_AGAIN` / `RETIRE_ENERGY` → `NOT_FOUND` / `OK`.
- `STAGED_PLANT_REMAINING` → `FIELD_IS_ENERGY_SITE` (F18-03) after a staged conversion.

## Stage result

- **Exposed / reachable / executed:** yes — all tested paths exist and are reachable on seed `1`.
- **Effective:** **no** — concept works over multiple years, but the capped-agritourism path crashes (F18-09) and remaining defects (F18-02..F18-06) bound it.
- **Observable/recoverable:** yes except the cap-exhaustion crash.
- **Settled/durable:** yes — second-year settlement, dedupe and invariant durability all pass.
- **Repeatable/economical:** **no** as a standalone 365-day profit path; only viable as a multi-year diversified strategy with the 4,000,000 c ancillary season ceiling.
- **Outcome:** structurally repeatable; **not economically viable in a single 365-day season**; critical repeatability fault F18-09.

