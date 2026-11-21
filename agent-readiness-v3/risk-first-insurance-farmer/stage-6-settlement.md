# Stage 6 — Settlement

Do prevented planting, indemnity, FSA and insolvency paths actually settle?

## Intended behavior

`lat.md/enterprise-economics#Enterprise economics#Upkeep, insurance, and lending` says `settleDuePreventedPlanting` settles the scheduled item and `insuranceSubsidyCents` shares the premium. `lat.md/finance#Finance and capital#Obligations, tax, and bankruptcy` fixes the night settlement order and the bankruptcy gate (`bankruptcyReason`). `lat.md/information-programs#Information, programs, and insurance#Insolvency and support` says `liquidationPriority`, `debtDischarge` and `fsaPaymentCents` feed terminal settlement. `lat.md/scoring#Scoring and benchmark#NAV and outcomes` makes bankruptcy force the liquidation basis.

## What works now

- **Prevented-planting settlement** is wired: `settleDuePreventedPlanting` is called from `src/farmbench/engine/finance/lending-night.ts:31`, `:79`. The claim tool schedules a real item with a helper-derived amount and dedupe key (`src/farmbench/tools/registry/insurance.ts:323-355`), so the Night pass pays a real indemnity rather than a caller assertion.
- **Crop indemnity settlement** runs in `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts:86-242`) and now uses `rmaHarvestPriceCentsPerBu` (`:11`, `:124`). It enforces `cropClaimReadiness` (72-hour notice, adjuster hold, documents), a fraud check on insured acres vs planted, and dedupes by `settledYear`.
- **Coverage void** is now enforced at settlement (v1/v2 RF-15 FIXED): `coverageVoidForFilings` (`src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings`, `:650-677`) is called from `insuranceSettlementNight` (`:192`) and withholds indemnity when `acreage_report` / `insurance_sales_closing` filings are missing or late.
- **FSA payments** are scheduled and readable: `get_fsa_payment` is registered at `src/farmbench/tools/registry/finance.ts:1108` and returns `OK` with `paymentCents: 0` on seed 1 day 1 (no election filed yet); the day-215 election flow is in `src/farmbench/tools/registry/programs.ts#apply_grant` / `src/farmbench/engine/programs.ts#postFsaArcPlc`.
- **Insolvency mechanics** are no longer dead (v1/v2 RF-12 FIXED): `insolvencyRecovery` (`src/farmbench/engine/fsa.ts:72-101`) composes `isInsolvent`, `liquidationPriority` and `debtDischarge`, and is called from `terminalSettlement` in `src/farmbench/engine/scoring.ts:759`, feeding `creditorSettledCents` and `residualAssetsCents`.
- **Bankruptcy gate**: `isBankrupt` / `bankruptcyReason` (`src/farmbench/engine/scoring.ts:313`) are authoritative across snapshot, dispatcher and scoring; a seed-1 probe returned `isBankrupt: false`, `reason: null`.

## What is broken / still missing now

- No functional settlement gap found. Two assurance/discovery caveats remain:
  - The `risk_first_insurance` driver reaches no year-end settlement because it only reads insurance status (RF-7), so the indemnity/PP/FSA settlement paths are not covered by a persona regression.
  - The profitability of the settled season is still not demonstrated (RF-20, by-design): the shipped `docs/reference/scripted-year-baseline.json` reports seed-1 `profitCents: -5,634,594`, `profitable: false`. This is calibration/external-data work, not a wiring defect in the risk loop.
- The compliance `coverage_reduced_or_voided` outcome now reaches insurance via `coverageVoidForFilings`, but a separate `finalPlantingCoverage(...) === 'void_uninsured'` yield-factor penalty also exists (`src/farmbench/engine/crop-completion.ts:443-447`, `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`); these are two distinct void paths without a single reconciled explanation to the agent.

## Exact fixes

- No code fix required for the settlement mechanics themselves.
- Reconcile the two coverage-void paths in documentation (or unify them in `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` and `src/farmbench/engine/crop-completion.ts`) so the agent sees one rule.
- Address RF-20 with calibrated fixed-cost/yield data and a published risk-first season band (see stage 7).
