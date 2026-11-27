# Stage 3 — Transition definition

The agent needs `ORGANIC_TRANSITIONAL_DEFINITION` honoured by the sale path so a certificate can pay within one 365-day run. **Works:** the catalog already ships a 0-year `organic_transitional` profile and all three sale paths resolve it through the same catalog definitions; the engine constant is now only a fallback duplicate.

## What works

- `ORGANIC_TRANSITIONAL_DEFINITION` declares `transition_years: 0`, `premium_pct: 9`, `audit_probability_pct: 35`, `fee_cents_per_acre: 1500`, `annual_record_requirement: 2`, `crop_ids: ['*']` (`src/farmbench/engine/certifications.ts:23-35`).
- `certificationStatus` returns `certified` once the transition ordinal has elapsed (`:63-89`); with 0 years, `createCertificationApplication` (`:335-392`) makes the application immediately eligible.
- `certificationsWithTransitional` (`:106-116`) appends the profile only when the catalog lacks it, so a dispatcher run uses the catalog definition. Sale paths obtain definitions from `context.catalog.certifications.certifications`: `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:275-284`), `sell_direct` (`market-channels.ts:559`) and `sellLivestockProduct` (`registry-livestock-sales.ts:441-452`). [[lat.md/catalog-domains]]

## What is broken or missing for an AI agent

- **F-07:** the constant is a fallback-only duplicate of the catalog entry; without an invariant test, premium/fee/audit probability can drift between the two sources.
- `get_certifications` marks longer-transition programs with `unreachableThisRun` (`src/farmbench/tools/registry/certification.ts:258-261`), but the observation slice does not carry that flag, so an agent driven by observations may waste an application on `organic`.
- A failed audit's suspension is effectively a 365-day transition (F-01), which reintroduces the unreachable-premium problem the 0-year profile was meant to solve.

## How to fix

1. Delete the engine constant and load the catalog entry in `certificationsWithTransitional`, or add an invariant test asserting field-by-field equality.
2. Publish `unreachableThisRun` and `suspendedUntil` in the observation credentials slice.
3. Make reinstatement reachable within the run (F-01) so one failed audit does not consume the whole horizon. [[lat.md/validity#Calibration and performance]]

## Evidence

`src/farmbench/engine/certifications.ts:23-35,63-89,106-116,335-392`; `src/farmbench/tools/registry/certification.ts:27-33,258-261`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:275-284`; `src/farmbench/tools/registry/market-channels.ts:559`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:441-452`. [[lat.md/compliance-trade#Certifications]] Probe unavailable (shared-mount EIO).
