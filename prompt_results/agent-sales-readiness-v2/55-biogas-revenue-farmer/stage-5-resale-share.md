# Stage 5 - Resale share

Is `DIVERSIFIED_RESALE_SHARE` applied to digester disposal in a real sale?

## Design intent

- `lat.md/enterprise-economics.md#Energy lifecycle` - retirement books each asset's decommission liability once and discharges it once; disposal proceeds price the structure's already condition-adjusted resale once. A pledged asset cannot be sold before lien release (`lat.md/finance.md#Lender covenants and collateral`).

## Live trace

- `DIVERSIFIED_RESALE_SHARE = 0.6` (`src/farmbench/engine/diversified-enterprises.ts:266`), read at `:432` (energy NAV delta), `:808` (energy conversion), `:1092` (`digesterNavDeltaCents`) and `:1233` (digester structure `resaleValueCents`).
- Tool `retire_enterprise` (`src/farmbench/tools/registry/diversification.ts:641-726`) -> `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` (`:1407-1548`):
  - `diversifiedDisposalProceedsCents` (`:468-475`) reads `structure.resaleValueCents`;
  - decommission payable discharged once per asset (`:1429-1435`, `:1473-1502`);
  - disposal proceeds posted as debit `cash` / credit `other_income` (`:1451-1472`);
  - structures, digester records and (for energy) field seams removed together (`:1503-1535`).
- `src/farmbench/tools/registry/structures.ts#structureInUse` refuses `sell_structure` when a structure backs a digester (`structures.ts:144-150`, reason `structure backs a digester`), so retirement is the only disposal path. This closes the earlier NEW-01 finding.

## Probe (seed 1)

After build (structure resale 1,200,000c) and settlement:

```
{"tool":"retire_enterprise","args":{"target":"digester"},"ok":true,"code":"OK",
 "cashCents":9982604,
 "data":{"target":"digester","retired":1,"realizedProceedsCents":1200000,
         "releasedDecommissionLiabilityCents":200000,
         "decommissionCashPaidCents":200000,"unpaidDecommissionCents":0}}
```

NAV was unchanged by retirement (22,512,952 before and after): +1,200,000 cash proceeds -1,200,000 structure -200,000 payable +200,000 cash paid nets to zero. The 60% share reached cash.

## Verdict

**Works** as a real sale: the 60% resale is realised in cash, and the decommission liability is discharged once.

## What is broken or missing

1. **Lien bypass** (BR-02): `retire_enterprise` never calls `lienSaleGuard`, while `sell_structure` (`structures.ts:230`) and every other collateral sale do. `pledge_collateral` accepts a structure id (`src/farmbench/tools/registry/finance-credit.ts:781-893` -> `src/farmbench/engine/lender.ts#resolveCollateralValueCents` `:706-741`), so a pledged digester can be retired and its proceeds taken without a lien release.
2. **Stranded digestate** (BR-12): retirement leaves digestate inventory behind (probe: lot `DIGESTATE-DIGESTER-0-1-0`, 1 kg, 2c) with no sale path and `apply_digestate` refused until a rebuild.

The condition basis itself is sound: `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (`:21-31`) writes through `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (`:540-552`), so the stored resale stays condition-adjusted and retirement pays it once without a second haircut.

## Fix

- Call `lienSaleGuard(state.programsState?.applications ?? [], asset.id)` for every removed structure before paying proceeds; return `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`.
- Clear or convert digestate lots on retirement (or let `apply_digestate` consume remaining lots without a live digester).
