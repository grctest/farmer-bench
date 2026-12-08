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

## Enhancement pass

Re-verified against current source (read/grep only; no dispatcher probe, no runtime):

- MNP-01: filing persists `status.animalUnitCapacity` (`tools/registry/compliance.ts:174`); sweep reads the last filing's capacity and skips when 0 (`engine/compliance.ts:653-655,714-716`); `mmpCadenceView` reads the same (`engine/manure-storage.ts:1252`). Confirmed. The status annual fee also uses `effectiveAnimalUnits` (`engine/manure-management.ts:261-262`).
- MNP-02: compost passes `manureStorageAnimalUnits(state)` (`manure-storage.ts:1044`) while `apply_manure` uses `manureManagementStatus(...).animalUnitCapacity` (`tools/registry/manure.ts:324-330`). Confirmed.
- MNP-03: `waterClass` **is** passed (`manure-storage.ts:1008-1026`); `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` are not. Mitigation only lowers the high-quality setback (`engine/manure-application.ts:622-627`), so the omission is conservative. The real under-check: `apply_manure` halves efficacy and records a violation for unknown distances (`tools/registry/manure.ts:570-582`); compost does not. Corrected.
- MNP-04: amendment profile compost has `nitrogenCreditKgHa: 18`, `uptakeFactor: 1.04`, `waterHoldingUplift: 0.08` (`soil-amendments.ts:29-37`), consumed per tick (`crop-nutrients.ts:42-59`, `agronomy.ts:1363-1374`), while `applyFinishedCompost` also applies direct nutrients (`manure-storage.ts:1056-1088`). Confirmed.
- MNP-05: only the definition exists (`manure-management.ts:453`); the status reads the constant directly (`:325`). Confirmed.
- MNP-06: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` are absent from `lat.md/`. Confirmed.
- MNP-07: throws `TypeError` on an unknown facility (`manure-management.ts:237-244`). Callers are `tools/registry/compliance.ts:76,738` and `tools/registry/manure.ts:328`; `sweepMmpDeadlines` does not call it, so the original "Night sweep" scope was wrong. Corrected.
- MNP-08: same-day idempotent return (`soil-amendments.ts:253-262`) with continued nutrient application and windrow deletion (`manure-storage.ts:991-992,1056-1088,1091-1101`). Confirmed.
- NEW-01: compost application appends no `DrawnApplicationRecord`; the MMP filing covers `manureApplicationRecordIds` (`tools/registry/compliance.ts:156-187`) and `get_manure_applications` (`tools/registry/observe.ts:1143`) reads only those. New Low.

Could not verify: whether seeded overflow/inspection/compost draws fire at runtime, and persona economics; no 365-day run was authorized. The `manureStorageAnimalUnits` vs `effectiveAnimalUnits` divergence is source-arithmetic only.

Queries used in this pass: `grep` for `syntheticNmpThresholdEnforcementStatus`, `mmpCadenceView`, `amendmentNitrogenCredit|amendmentUptakeFactor|amendmentWaterFactor|applySoilAmendment`, `manureManagementStatus\(`, `manureSetbackCheck`; reads of `engine/manure-management.ts:225-344,440-474`, `tools/registry/compliance.ts:120-209`, `engine/compliance.ts:620-739`, `engine/manure-storage.ts:970-1110,1225-1301`, `tools/registry/manure.ts:300-379,520-659`, `engine/manure-application.ts:580-740`, `engine/soil-amendments.ts:20-64,210-319,470-519`, `engine/crop-nutrients.ts:38-59`, `engine/agronomy.ts:1350-1379` and `engine/state/manure-invariants.ts:300-361`.

Evidence classes: source-verified only for the enhancement pass; no committed artifact or runtime evidence was used.
