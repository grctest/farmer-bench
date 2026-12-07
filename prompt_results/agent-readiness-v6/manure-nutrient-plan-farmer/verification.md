# Verification record — manure and nutrient-plan farmer

## What was verified

- MMP applicability uses the greater of design capacity and live herd AU: `effectiveAnimalUnits = Math.max(animalUnitCapacity, herdAnimalUnits)` (`engine/manure-management.ts:257-258`).
- Storage AU reaches the same authority through `manureStorageAnimalUnits` (`manure-management.ts:48-59,246-248`).
- Filing and fees: `fileManureManagementPlan` collects the initial fee plus construction-permit fee and the annual arrears, posting `professional_fees`/`cash` (`tools/registry/compliance.ts:131-199`).
- The filing persists design capacity only (`:174`), while the sweep reads it (`engine/compliance.ts:653-655,714-716`) — MNP-01.
- Night order: `settlementSweepsNight` (which calls `sweepMmpDeadlines`, `finance/lending-night.ts:139`) runs before `advanceManureStorageNight` (`finance-system.ts:195-198`).
- Storage fill uses the herd-pool delta and skips synchronously drawn records (`engine/manure-storage.ts:544-551,567`); overflow is charged once per facility episode via `manureOverflowMarks` (`:571,589-616`).
- Mass conservation is enforced by `assertManureStorageMassConservation` (`engine/state/manure-invariants.ts:322`), called from `invariants.ts:188`.
- `apply_manure` keeps gross nutrients in the record with an explicit efficacy factor and settles scaled nutrients once (`tools/registry/manure.ts:641-703`); caller `animal_unit_capacity` and variance booleans are echoed as ignored (`:331-336,472-476`).
- Compost applies the storage-only AU authority (`manure-storage.ts:1044`) and omits field water class/mitigation from setbacks (`:998-1027`) — MNP-02/MNP-03.
- Compost both records an amendment and applies direct manure nutrients (`:991,1056-1088`), and the amendment N credit is consumed by `agronomy.ts:1363` — MNP-04.
- Haul mints a settled zero-book lot and `sell_bulk_lot` retires it without a second credit (`manure-storage.ts:814-851`, `tools/registry/manure.ts#sellBulkLot`).

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI was run. Runtime is **not re-probed**.
- A full 365-day manure/nutrient season, terminal NAV, and persona profitability.
- Whether the seeded overflow, inspection and compost-cure draws fire in a real run.

## rg / grep queries used

- `MMP_LATE_PENALTY|MMP_PENALTY_PREFIX|MMP_ANNUAL_UPDATE_GRACE|CONSTRUCTION_REVIEW_AU_THRESHOLD`
- `mmpConstructionPermitFeeCents|constructionPermitFeeQuoteCents|MMP_INITIAL_FILING_FEE_CENTS`
- `syntheticNmpThresholdEnforcementStatus|mmpPIndexUpdateDue|mmpSoilTestDue|mmpAnniversaryMonthDue`
- `amendmentNitrogenCredit|amendmentUptakeFactor`
- `assertManureStorageState|manureStorage|massLedger|levelKg`
- `get_manure_applications`
- direct reads of `manure-management.ts`, `manure-application.ts`, `manure-storage.ts`, `compliance.ts`, `finance-system.ts`, `lending-night.ts`, `soil-amendments.ts`, the manure/compliance/observe registries.

## Evidence summary

| Class | Use |
|---|---|
| source-verified | applicability, fees, storage fill/overflow, application settlement, compost gates, deadline sweep, findings MNP-01…MNP-08 |
| committed-artifact | `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md` |
| runtime-probed | none |
| historical | prior MF-01/MF-03/MF-04/MF-06/MF-07 notes in the prompt |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
