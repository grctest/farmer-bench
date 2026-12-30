# Stage 12 — Unsellable and failed output

**Stage verdict:** Fully functional.
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify the fallback for a downgraded/ruined lot: cull outlet, disposal, contract
fallback, and no money mint; a failed stand or hail-killed crop cannot mint
phantom inventory.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Cull outlet | `flower_cull` channel (cull-only grades, −60% premium, 900 bunches/day) via `sell_direct` | source-verified |
| Paid disposal | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` charges `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` 25 c, debits `losses`, credits `cash`, removes the bunches; refused lots disposed by `disposeRefusedLotForForcedSale` in `market-channels.ts` | source-verified |
| Cull from decay | `advanceFlowerQuality` forces `cull` at zero vase life/75% damage; `flowerLotHoldingFailed` forces cull; `settleFloristDemand` refuses cull-only inventory (`QUALITY_REFUSED` → `sell_direct`) | source-verified |
| Contract fallback | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` 0.8, used on non-flower harvest/zone settlement; flower outlets are engine-priced with no caller premium | source-verified |
| No double sale | `settleFloristDemand` keys settlements `yearIndex:cropId:day` (`ALREADY_SETTLED`); inventory lots are consumed on settlement | source-verified |
| Mass path refusal | `flowerLotMassPathRefusal` / `bushelOnlyLotBlock` returns `NON_BUSHEL_LOT` at mass outlets | source-verified |
| Failed stand | crop kill gates mark `stage: 'failed'`, `deathCause`; a failed stand cannot pass `flowerStandHarvestReady` and cannot mint a lot | source-verified |
| Invariants | `assertStateInvariants` → `flowerCutLedgerError`, `validFlowerQuality`, `flowerDemand` settlement keys | source-verified |
| Observation | `flowerEnterpriseBudget` publishes `cullBunches`, `cullSharePct`; expiry notices name `sell_direct` | source-verified |

## Verified reality

- A downgraded lot goes to the cull outlet or paid disposal; nothing in the
  path mints unbounded cash or free revenue.
- A storm/hail-failed stand cannot be cut into inventory.
- The same lot cannot be sold twice.

## Notes

- F-01 (High): a rain/wind-damaged stand is not downgraded by weather, so
  "failed output from weather" is under-represented (traced to stage 04).
