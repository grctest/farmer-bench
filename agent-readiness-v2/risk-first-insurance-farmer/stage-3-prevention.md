# Stage 3 — Prevention

Can the agent keep upkeep, payroll, tax, lender covenants and security controls current, and are those actions real mutations with observable effects?

## Intended behavior (design docs)

`lat.md/machinery-labor#Inputs and upkeep` describes deferring and completing upkeep with time-weighted accrual. `lat.md/finance#Obligations, tax, and bankruptcy` says wages, tax, property tax and covenants settle at Night and feed the bankruptcy gate; `lat.md/finance-night#Insurance and payroll`, `#Tax and obligations`, `#Lending and covenants` detail the passes. `lat.md/compliance-trade#Employment compliance and PPE` and `lat.md/land-water#Farm security` describe PPE and security controls that reduce loss rolls.

## What works now

- `defer_upkeep` is a real mutation with hours/materials/debt points and a bounded ledger (`src/farmbench/tools/registry/finance.ts:560`), and neglect accrues Nightly via `applyUpkeepDeferredAccrual` (`src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`).
- `pay_payroll`, `pay_estimated_tax`, `file_tax_return`, `repay_operating_line`, `buy_ppe` and the farm-security tools are registered and reach real handlers; PPE measurably scales injury rolls and security controls feed the Night theft multiplier via `theftDeterrenceFactor` (`lat.md/compliance-trade`, `lat.md/land-water#Farm security`).
- Lender covenants, interest accrual and settlement sweeps genuinely run at Night (`src/farmbench/engine/finance/lending-night.ts`; `lat.md/finance-night#Lending and covenants`), and an `insurance_maintained` covenant reads the policy count (`src/farmbench/engine/lender.ts:560`).
- The payable wall is visible without an explicit call (`Observation.cashFlow` from `upcomingObligationItems`; `src/farmbench/engine/observe.ts:795`, `:827`).

## What is broken or missing now

1. **RF-6 (still-open) — no tool completes upkeep.** `completeUpkeepItem` is defined at `src/farmbench/engine/upkeep.ts:164` and exported only through public barrels (`engine.ts:383`, `engine-finance.ts:264`); there is no registration in `src/farmbench/tools/registry`. The only agent-accessible upkeep mutation increases deferral debt. The documented defer/complete loop is half-exposed.
2. **RF-15 (still-open) — compliance coverage-void outcomes never reach insurance.** `COMPLIANCE_FILING_REQUIREMENTS` declares `missedOutcome: 'coverage_reduced_or_voided'` for acreage report and insurance sales closing (`src/farmbench/engine/compliance-system.ts:53-80`, lines 62 and 71), but `sweepComplianceFilings` only penalizes filed-but-late items with positive daily penalties and never applies the void outcome (`src/farmbench/engine/compliance.ts:233-241`). A separate final-planting *yield-factor* void exists in `src/farmbench/engine/crop-completion.ts:400-407`, but it is not tied to the compliance filings or to the policy's indemnity.
3. **Covenants are not observable before they bite (still-open).** `checkLenderCovenants`/`covenantRemedy` run Nightly but there is no `get_lender_covenants` tool; the agent sees only the generic cash alert and after-the-fact notices.
4. **The upkeep debt ledger is realism-gated (still-open).** `get_upkeep` only returns the debt ledger and `debtByCategory` "under realism_v1" (`src/farmbench/tools/registry/finance.ts:681-721`, description at `:686`), so a standard-ruleset defensive farmer cannot see the debt it accrues.

## Exact fixes

- Register `complete_upkeep { itemId }` (action `complete_upkeep`, phases M/A/E) calling `completeUpkeepItem`, posting the real labour/materials cost and clearing the deferred item; add it to `input-schema-fallbacks.ts` and to `PROFIT_OPPORTUNITIES`.
- Either apply `coverage_reduced_or_voided` in `insuranceSettlementNight` when the matching filing is missing/late, or delete the misleading `missedOutcome` values and document that only the program gate enforces acreage reports (RF-15).
- Expose `get_lender_covenants` and surface the upkeep debt ledger on the standard ruleset.

## Fixed-seed evidence (seed 1)

Static: `completeUpkeepItem` occurs only in `engine/upkeep.ts:164` and the two public barrels — no tool registration. `COMPLIANCE_FILING_REQUIREMENTS` still declares `coverage_reduced_or_voided` while `sweepComplianceFilings` has no branch applying it to a policy.
