# The flower-specialty-contract farmer — agentic readiness audit

This folder audits FarmBench under one narrow sales lens: **recurring florist contracts book delivery slots, lock identity and variety, charge shortfall, and settle from filed terms while caller marks are ignored**. The persona signs a recurring florist programme, files documents, books delivery slots, keeps variety identity intact, delivers to the slot and reconciles the premium to cash. It then tries a wrong-variety delivery, a missed slot and forged caller identity marks. Grain identity preservation is out of scope. Every finding is re-derived from current source.

## Scope and method

- Design intent grounded directly in root `README.md` and the non-test docs `lat.md/compliance-trade.md#Compliance and trade integrity#Specialty contracts and identity preservation` (43–47), `lat.md/marketing-channels.md#Marketing channels#Specialty contracts` (7–11) and `#Forward contracts and collections` (19–23), `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` (19–23), `lat.md/events-markets.md#Markets and risks#Contracts and futures` (13–17), plus `lat.md/validity.md`, `lat.md/validity-evidence.md` and `lat.md/agent-readiness.md`. No test/cache/plan/deferred doc was read.
- Section-4 symbols traced to definitions and all callers: `SPECIALTY_PROGRAMME_TERMS`/`specialtyProgrammeTerms` (`engine/specialty-contracts.ts:610,907-917`), `identityPreservedSettlementCents`/`contractSettlementCents` (`:322-340,168`), `specialtyIdentityGates`/`SpecialtyIdentityRecord`/`specialtyIdentityFailures` (`:971-1026,936-952,1028-1034`), `cleanoutComplete`/`cleanoutEvidenceStatus` (`:246-250,231`), `ForwardMarketingContract`/`ContractDeliverySlot`/`contractPricingType` (`engine/markets.ts:143-174,127,129-133`), `specialtyMarketToolEntries`/`deriveIdentityRecord` (`tools/registry/markets-specialty.ts:368,269-364`), `settledLotPriceCents`/`contractFallbackPriceCents` (`engine/market-sale-paths.ts:123-208,20-22`).
- **Runtime probe unavailable.** `command -v bun` is empty; `package.json` pins `bun@1.3.14`. The exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) was not executed and no result was fabricated (F-10). No live model provider was invoked.
- Cross-tree keyword sweep: `florist`, `bunch`, `bouquet`, `wreath`, `sunflower_flowers`, `ornamental` occur **zero times** in `src/farmbench/**` and non-test `lat.md/**`. There is no recurring florist programme, identity record or delivery slot anywhere.

## Verdict

**Not ready (pre-implementation source).** The specialty-contract machinery is real: `specialtyIdentityGates` fails closed from persisted seed/field/hygiene records (`specialty-contracts.ts:971-1026`), `deriveIdentityRecord` rebuilds identity from state (`markets-specialty.ts:269-364`), IP premium and shortfall reach cash (`markets-specialty.ts:1214-1260`, `marketing-contracts.ts:1178-1250`), and the tools register (`tools/registry.ts:163`). But `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:610`) contains only grain/oilseed/produce programmes; `specialtyProgrammeTerms('florist_*')` throws `unknown specialty programme` (`:913-915`), so no florist contract can be signed, filed or settled. Critical gaps F-01/F-02; High gaps F-03/F-04/F-05.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Programme/identity/contract reads are live; no florist programme or slot is discoverable. |
| 2. Programme terms | [stage-2-programme-terms.md](stage-2-programme-terms.md) | `SPECIALTY_PROGRAMME_TERMS` is authoritative for grain/oilseed/produce; no florist row. |
| 3. Identity and variety | [stage-3-identity-and-variety.md](stage-3-identity-and-variety.md) | Gates are state-derived and caller-forge closed; no flower variety record exists. |
| 4. Delivery slots | [stage-4-delivery-slots.md](stage-4-delivery-slots.md) | Slots bind due days and pricing variants generically; no florist contract can carry one. |
| 5. Shortfall | [stage-5-shortfall.md](stage-5-shortfall.md) | Forward shortfall posts a real buyback and standing hit; specialty caller discount is clamped but accepted. |
| 6. Documents and gates | [stage-6-documents-and-gates.md](stage-6-documents-and-gates.md) | Cleanout/doc gates fail closed; no flower document set or filed record. |
| 7. Tools and caller marks | [stage-7-tools-and-caller-marks.md](stage-7-tools-and-caller-marks.md) | Tools register and identity is rebuilt from state; forged marks have no flower programme to target. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | IP/shortfall cash is real for analogues; no florist contract counterfactual is attested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol fixes and fix order. |

## Cross-cutting facts (source-verified)

- `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:610-810`) includes `ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `food_grade_oats`, `ip_sorghum`, `sunflower_oil` (`:757-780`), `ethanol_processor`, `fresh_pumpkin` and others. `specialtyProgrammeTerms` (`:907-917`) throws for an unknown id; `specialtyProgrammePremiumCentsPerBu` (`:920-930`) returns zero for one.
- `specialtyIdentityGates` (`specialty-contracts.ts:971-1026`) evaluates approved SKU, isolation, cleanout evidence, off-type tolerance, refuge and audit from a `SpecialtyIdentityRecord` (`:936-952`), waiving only gates whose document is absent from the programme; `specialtyIdentityFailures` (`:1028-1034`) names failed gates.
- `deriveIdentityRecord` (`markets-specialty.ts:269-364`) rebuilds identity from seed chain, field hygiene, machine cleanout records, bin prep and field/lot state; `sampleId`/`sampledYearIndex`/`sampledDay` at `:360-362` are computed from the current clock, not from a filed sample record (F-04).
- `identityPreservedSettlementCents` (`specialty-contracts.ts:322-340`) pays a per-bushel premium on a conforming lot and falls back to `failedLotPriceCents` (`:297-299`, 40¢/bu discount at `:294`); `contractSettlementCents` (`:168`) is re-exported by `market-sale-paths.ts:16`.
- `ForwardMarketingContract` (`markets.ts:143-174`) carries `deliverySlot`, `deliveryDay`, `pricingVariant`, `shortfallQuantity` and `settlementCents`; `ContractDeliverySlot` is `:127` and `contractPricingType` is `:129-133`.
- Tool wiring: `specialtyMarketToolEntries` (`markets-specialty.ts:368`) registers `sign_specialty_contract` (`:372`), `file_specialty_document` (`:533`), `sample_lot` (`:598`), `record_isolation` (`:671`), `get_specialty_terms` (`:738`) and `settle_specialty_contract` (`:784`); it is spread into the dispatcher at `tools/registry.ts:163`.
- Settlement: `markets-specialty.ts:1214-1260` applies `contractSettlementCents` and `identityPreservedSettlementCents` (IP premium per bushel divided by `oilseedLbPerBushel` for lb lots at `:1219-1230`); caller price/discount/identity aliases are echoed at `:1203-1242`. Forward shortfall posts a buyback and standing marker at `marketing-contracts.ts:1178-1250`, with a 15¢/unit penalty (`:131`).
- Evidence: `docs/reference/scripted-year-baseline.json` records seed 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢ (all unprofitable) and 113 counterfactuals; `39-specialty-contract-farmer` is present but no florist-contract lens. Root `README.md:3` quotes different figures (F-10).
