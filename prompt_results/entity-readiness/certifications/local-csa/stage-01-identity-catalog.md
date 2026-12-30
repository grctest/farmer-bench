# Stage 01 — Identity and catalog

**Verdict: Pass (source-verified).** `local_csa` is a real catalog program with the advertised 12% premium, it is reachable in a single 365-day run, and its outlet restriction is expressed as a catalog certification id rather than a generic flag.

## Scope

Verify the `local_csa` catalog/profile loads with 12% premium only where `requires_certification` is set in `markets.json`, that it is exposed to the agent, and that the 365-day reachability claim is honest.

## Reality (source-verified)

- **Catalog row:** `src/farmbench/catalog/data/certifications/certifications.json` (line 101) defines `id: "local_csa"`, `name: "Local / CSA"`, `category: "local"`, `transition_years: 0`, `audit_probability_pct: 10`, `premium_pct: 12`, `fee_cents_per_acre: 800`, `annual_record_requirement: 1`, and nine covered crops (`pumpkin`, `potato`, `sunflower`, `corn`, `soybean`, `dry_bean`, `alfalfa`, `cover_mix`, `canola`). No `product_ids`.
- **Outlet restriction:** `src/farmbench/catalog/data/markets/markets.json` (line 171) declares `"requires_certification": "local_csa"` on the `food_hub` direct channel only (the sole `requires_certification` occurrence in the catalog). The `food_hub` channel is `channel_type: "direct"`, `price_premium_pct: 8`, `daily_capacity_units: 2500`, `labour_minutes_per_unit: 0.25`, with `unit_by_crop.sunflower = "lb"`.
- **Engine outlet gate:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` (line 275) and `#resolveCertificationSale` (line 1133) both filter `local_csa` through `#certificationOutletMatches` (line 603), which compares the catalog string to `definition.id`. No other sale path passes an outlet declaration, so a non-declaring outlet never receives the 12%.
- **Exposure:** `get_certifications` (`src/farmbench/tools/registry/certification.ts`, order 77, phase `*`, read-only) returns `availablePrograms` including `local_csa` with `premiumPct: 12`, `eligibleCrops`, `auditProbabilityPct: 10`, `annualRecordRequirement: 1`, `feeCentsPerAcre: 800`, `reachableThisRun: true`. Observation publishes the same list at `buildObservation().sales.credentials.availablePrograms` (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, line 2381).
- **`get_programs` note:** `get_programs` (`src/farmbench/tools/registry/observe.ts`, order 30) is FSA/CRP-only and does not list certifications. The certification is still fully exposed via the dedicated `get_certifications` tool and the observation sales slice, so this is a documentation/UX note rather than a blocking exposure gap.
- **Reachability arithmetic:** `certificationUnreachableThisRun` (line 187) is `transition_years * 365 > 365 - clock.day`. For `local_csa` `transition_years = 0`, so it is always false; `certificationStatus` (line 79) returns `certified` immediately with `certifiedAt = startedAt`. Contrast: `organic` (3 years = 1,095 days) is always unreachable inside a 365-day run.
- **Coverage authority:** `certificationCoversCrop` (line 234) checks `crop_ids`; `local_csa` is not a livestock-product program, so its feed-crop list cannot pay a livestock-product premium and its non-listed crops (e.g. `winter_wheat`) do not pay the 12%.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Exactly one registration each for `apply_certification` (75), `log_certification_record` (76), `get_certifications` (77) and `reinstate_certification` (compliance 77.5); no placeholder/shadow entries; `get_certifications` is provider-visible |
| Reachable | Pass | `transition_years: 0` → `reachableThisRun: true`; `local_csa` is admitted in phases `M/A/E` with no availability predicate |
| Effective | Pass (catalog terms) | 12% rate and `requires_certification` chain flow into the sale resolver; only one eligible outlet exists |
| Observable | Pass (catalog), see stage 06 | `availablePrograms` exposes terms, eligible crops, audit probability and record requirement |

## Trace / evidence matrix

| Concern | Tool / action | Schema | Predicate | Handler / engine | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Catalog identity | `get_certifications` | props `action`/paging; read-only | phase `*` | `definitionsFrom(context)` → `certificationsWithTransitional` | catalog `certifications.json` | `availablePrograms[]` | `certifications.ts#certificationsWithTransitional`; `tools/registry/certification.ts#get_certifications` | source-verified |
| 12% rate | `resolveCertificationSale` | sale tool schemas | certified + crop + outlet match + records | `certificationPremiumPct` | `extendedSystems.certifications` | sale result `certificationPremiumPct` | `certifications.ts#certificationPremiumPct` (line 275) | source-verified |
| Outlet restriction | `sell_direct` (`food_hub`) | `channel`, `crop`, `quantity`, `lotId` | `channel.requires_certification === "local_csa"` | `activeCertifications` + `resolveCertificationSale` | application state | `CERTIFICATION_REQUIRED` when absent; `certificationPremiumPct` when present | `tools/registry/market-channels.ts#sell_direct` (line 591, 1280); `markets.json:171` | source-verified |
| Reachability | `get_certifications` / `apply_certification` | — | `transition_years * 365 > 365 - day` | `certificationUnreachableThisRun` | `startedAt`/`certifiedAt` | `reachableThisRun` / `daysRemaining` | `certifications.ts#certificationUnreachableThisRun` (line 187) | source-verified |
| Crop coverage | any sale | — | `crop_ids.includes(cropId)` | `certificationCoversCrop` | — | `eligibleCrops` | `certifications.ts#certificationCoversCrop` (line 234) | source-verified |

## Issues

No new identity/catalog defect. Stage-06 observation gaps (LC-02) and the cap disclosure (CER-02) are recorded in their stages.
