# Orientation

## Scope

From the docs, identify which verified ecosystem records are eligible for a one-time credit payment and which public tools expose the loop.

## What the docs promise

`lat.md/marketing-channels.md#Ecosystem markets` says carbon, water-quality and biodiversity programs enroll land for credits. It names `ecosystemPracticeEligible` as the enrollment gate, `ecosystemCreditUnits` for credit volume, `verifyEcosystemCredits` for issuance after practice and evidence checks, `ecosystemCreditPaymentCents` and `ecosystemRegistryFeeCents` for cash, `ecosystemPermanenceClawback` for early exits, `expireEcosystemRecords` for retirement, and `ecosystemNavCents` for NAV.

The published rates are 0.35 carbon, 12 water-quality, 1 biodiversity and 8 nitrogen credits per acre-year, reduced by measurement uncertainty. Eligibility requires the program's exact practice and crop id. The docs also state that a catalog contract term can be shortened to the one-year `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` option “so settlement is reachable in a season”, and that settlement stamps typed year/day fields alongside the note once-guard.

## What the public tool surface exposes

`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` registers the ecosystem tools, all phase `*`:

- `get_ecosystem_markets` — read-only status (records, NAV, pending clawback).
- `enroll_ecosystem_market` — catalog-term enrollment (3–5 years). It returns `pendingEvidence` when field practice is not yet filed, but it still enrolls and charges the registry fee.
- `verify_ecosystem_credits` — state-backed verification via `verifyEcosystemCreditsFromState`.
- `settle_ecosystem_credits` — explicit one-time settlement.
- `src/farmbench/tools/registry/programs.ts` adds `enroll_ecosystem_market_season` (1-year option) and `cancel_ecosystem_enrollment`.

The shipped catalog `src/farmbench/catalog/data/ecosystem-markets/programs.json` defines:

| Program | Practice | Contract term | Price | Measurement | Eligible crops |
|---|---|---|---|---|---|
| `eco-carbon-cover` | `cover_crop` | 5 y | 1800 c/credit | model | corn, soybean, winter_wheat |
| `eco-water-quality` | `nutrient_management` | 3 y | 900 c/credit | soil_test | corn, soybean, winter_wheat, oats |
| `eco-biodiversity` | `habitat_strip` | 5 y | 2200 c/credit | remote_sensing | corn, soybean, pumpkin, alfalfa |

## What the probe observed

- `get_ecosystem_markets` returned `OK` with empty state on a fresh seed-1 run, and the catalog programs above.
- A completed work-order path (`WO-001`, `fertilize`, 1 acre) produced an operations log entry with `filedByAgent: false`; manual `file_log_entry` against the same order was refused with `ALREADY_FILED`.
- `enroll_ecosystem_market_season` rejected the enrollment with `FIELD_PRACTICE_INELIGIBLE` because no filed practice is visible.
- `enroll_ecosystem_market` accepted the enrollment with `pendingEvidence`, but `verify_ecosystem_credits` then returned `REJECTED` with `no_filed_practice:nutrient_management` and `missing_practice_action:fertilize`.

## Eligibility finding

The eligibility contract requires a verified record with the program's exact practice, eligible crop id, state-backed evidence, and settlement once-guard. The identity and rate tables are coherent. The problem is not catalog data; it is that the required `filedByAgent` evidence cannot be produced after a completed recordable work order (finding F1 in [findings-and-fixes.md](findings-and-fixes.md)).

Additionally, even with a verified record, no public enrollment path can create a record that expires inside the 365-day season:

- `ecosystemEnrollmentRecord` sets `endsYearIndex = startedYearIndex + contractYears`, and `contractYears >= 1`.
- `enroll_ecosystem_market_season` uses `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`, so it ends on the same day of the **next** crop year, never inside year 0.
- The probe's catalog enrollment ended at `endsYearIndex: 3, endsDay: 2`.

## Status

- Evidence class: `source-verified` + `runtime-probed` (`--seed 1`)
- Outcome: **orientation is clear, but the public loop is blocked at the evidence seam; in-season auto-settlement is unreachable**
