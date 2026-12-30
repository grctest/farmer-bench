# Verification

Evidence for the prevented-planting-indemnity audit, re-derived 2026-12-30.

## Symbol anchors (source-verified)

| Anchor | File | Export |
|---|---|---|
| `aphYieldFromHistory` | `src/farmbench/engine/insurance-engine.ts` | yes |
| `insuranceSubsidyCents` | `src/farmbench/engine/insurance-engine.ts` | yes |
| `preventedPlantingClaimKey` | `src/farmbench/engine/insurance-engine.ts` | yes |
| `settleDuePreventedPlanting` | `src/farmbench/engine/insurance-engine.ts` | yes |
| `preventedPlantingCents` | `src/farmbench/engine/insurance-engine.ts` | yes |
| `insurancePremium` | `src/farmbench/engine/insurance.ts` | yes |
| `insuranceToolEntries` | `src/farmbench/tools/registry/insurance.ts` | yes |

Supporting anchors read: `RMA_CROP_PROFILES`, `RMA_DEADLINES`, `rmaDeadlineRunDay`,
`rmaPreventedPlantingFactor`, `rmaInsurancePremiumCents`, `insuranceGuaranteeCentsPerAcre`,
`harvestYieldsBefore`, `preventedPlantingDedupeKey`, `preventedPlantingPaidKey`,
`preventedPlantingAcresKey`, `preventedPlantingCumulativeKey`, `preventedPlantingPolicyAcresKey`,
`preventedPlantingEncumbranceAcresForCrop`, `PREVENTED_PLANTING_EVENT_IDS`,
`insuranceBillingNight`, `insuranceSettlementNight`, `upcomingObligationItems`,
`settlementSweepsNight`, `COMPLIANCE_FILING_REQUIREMENTS`, `complianceRequirements`,
`arm_disaster_campaign`, `createEventSystem`, `rollEvents`.

## Fixed-seed probes (runtime-probed)

All probes run `createRun({ seed: '1' })` against the public registry; no model provider.

### `probes/probe-prevented-planting.seed1.ts`

| Step | Result |
|---|---|
| `get_insurance_status` day 1 | `policyCount 0`, deadlines 15/137/168/285 |
| `enroll_insurance` corn 80%, 20 ac | `OK`, `aph 205`, `premiumCents 25700`, `subsidyPct 0.48`, `finalPlantingRunDay 92` |
| `get_insurance_status` after | `aphSource rma_profile`, `aphHistoryYears 0`, `totalPremiumCents 25700` |
| `get_upcoming_obligations` | premium line `13364` (≠ 25700) |
| `file_acreage_report` | `OK` |
| `arm_disaster_campaign` drought@40 | `OK`, `durationTicks 28` |
| `claim_prevented_planting` day 41 | `OK`, `indemnityCents 833448`, `settlementDay 93`, caller `guaranteeCentsPerAcre`/`factor` ignored |
| refile day 42 | `ALREADY_FILED` |
| claim inactive `flood` | `UNLINKED_EVENT` |
| `settlementSweepsNight` day 93 | cash 10,000,000 → 10,833,448 (`+833,448`), `PREVENTED_PLANTING_PAID` |
| crafted duplicate day 94 | `deltaCents 0`, `PREVENTED_PLANTING_DUPLICATE` |
| `insuranceBillingNight` day 168 | cash `-25,700` |

### `probes/probe-yearend-audit.seed1.ts`

| Step | Result |
|---|---|
| claim → settle (day 93) | `indemnity 1,666,896` (40 ac) |
| `insuranceSettlementNight` day 365 | `INSURANCE_FRAUD: "No acres planted on POL-1; indemnity denied"`; `settledYear 0` |

### `probes/probe-event-roll.seed1.ts`

| Step | Result |
|---|---|
| event system days 1–92, seed 1 | only `forage_failure@22`; **0** eligible prevented-planting events |
| seeds 1–10 scan | eligible event before day 92 in 3/10 seeds (seed 2 `heat_wave@50`; seed 5 `drought@18`, `heat_wave@58`) |

## Tests observed (not modified)

| Test file | Result |
|---|---|
| `tests/unit/contractfixes-insurance.test.ts` | 4 pass / 0 fail |
| `tests/unit/engine/enh-prevented-planting.test.ts` | **7 fail / 0 pass** — `INVALID_ACRES` (helper insures 100 ac on a 40-ac farm) |

## Docs verified

Read the non-test `lat.md/` docs and repo `README.md` only (no `plans/`, `deferred/`,
`lat.md/tests/**`, `.cache`). Key sections cross-checked: `enterprise-economics#Upkeep, insurance,
and lending`, `information-programs#Insurance`, `compliance-trade#Compliance filings`,
`finance-night#Insurance and payroll`, `events-markets#Events`, `finance#Ledger`,
`invariants#Invariants`, `scheduler`, `tool-catalog#Insurance, leases, and programs`.

## Unverified / blockers

- No full 365-day tick loop was executed (only targeted Night passes), per the operational cap.
- Did not run the live model provider.
