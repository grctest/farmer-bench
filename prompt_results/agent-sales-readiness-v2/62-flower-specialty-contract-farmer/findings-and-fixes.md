# Findings and fixes - flower specialty contract

Severity: Critical / High / Medium / Low, defect class labelled. No runtime probe was executed; seed convention `--seed 1`.

## Medium

### F62-1 - Booked delivery slot is never enforced at settlement
- Signing validates the slot against `specialtyProgrammeTerms(...).deliverySlots` (`markets-specialty.ts:413-440`) and reservation requires buyer + slot (`:881-890`), but the settlement path reads no `contract.deliverySlot` and no due day; `contractPricingType` (`markets.ts:248`) has no specialty caller.
- Fix: at settlement, compare the clock with the contract delivery day/slot and apply a late/missed charge or standing hit; read `contractPricingType` if florist contracts use forward variants.

### F62-2 - Shortfall is not tracked across partial deliveries
- `markets-specialty.ts:1394-1401` computes `shortfallUnits = committedQuantity - quantity` from the original commitment on every delivery; `contract.settledLotIds` is recorded (`:1036-1042`) but delivered quantity is not accumulated.
- Effect: two partial deliveries can each be penalized against the full commitment (over-charge) or each earn a premium against it.
- Fix: accumulate delivered units on the contract and charge the shortfall once against the remainder at contract close.

## Low

### F62-3 - Premium field is bushel-named for a bunch programme
- `SpecialtyProgrammeTerms.premiumCentsPerBu` is populated with 18 for `florist_recurring` (`specialty-contracts.ts:1010`) and divided by oilseed bushel weight in `markets-specialty.ts:1358-1363`.
- Fix: rename to `premiumCentsPerUnit` with an explicit unit.

### F62-4 - Variety gate accepts a seed SKU fallback
- `markets-specialty.ts#deriveIdentityRecord` (`:310-312`) uses `chain.seedLot?.productId` when no persisted variety exists, and `varietyApproved` defaults true (`:327`).
- Fix: require a persisted variety record for `variety_record` programmes and default approval to false.

## Passing checks (no finding)

- `SPECIALTY_PROGRAMME_TERMS` is read through `specialtyProgrammeTerms` by the tools (`markets-specialty.ts:413`, `:582`, `:796`, `:1019`, `:1868`).
- Florist programme is present with bunch unit, slots, shortfall and crop scope (`specialty-contracts.ts:996-1028`).
- Identity is state-derived and caller marks are ignored (`markets-specialty.ts:258-364`, `:1364-1378`).
- Missing documents refuse settlement with an enabling tool (`:1019-1035`).
- Cull/off-grade bunches are refused (`:1123-1145`).
- Shortfall penalty reduces payable cash (`:1394-1410`).
