# Verification record: manure pit

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/manure-storage.ts` (`MANURE_STORAGE_KINDS` `:89`; `COMPOST_TURNS_REQUIRED` `:102`; `MAX_MANURE_FACILITIES` `:111`; `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` `:318`; `manureFacilityRegistrationCostCents` `:326`; `registerManureFacility` `:343`; `manureReconciliation` `:447`; `dailyManureKg` `:528`; `advanceManureStorageNight` `:559`; `haulManure` `:747`; `buildCompostPile` `:862`; `turnCompost` `:936`; `applyFinishedCompost` `:985`; `manureAlerts` `:1169`)
- `src/farmbench/engine/finance-system.ts:186`
- `src/farmbench/engine/manure-management.ts` (`MMP_ANIMAL_UNIT_THRESHOLD` `:17`; fees `:19-25`; `mmpCadenceStatus` `:152`; `manureManagementStatus` `:204`; `manureManagementAnnualFeeCents` `:328`)
- `src/farmbench/engine/waste-system.ts` (`manureStorageSafe` `:421`)
- `src/farmbench/engine/state/manure-invariants.ts`

## Limits

- No 365-day run proves mass balance across the year boundary or economics.
