# Verification - identity-preserved/malting contract grower

## Recorded inputs

Seed `25`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `specialtyContractDeadlines` (no caller) | `src/farmbench/tools/registry/markets-specialty.ts:102` |
| `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms`, `settle_specialty_contract` | `src/farmbench/tools/registry/markets-specialty.ts:372,560,625,698,765,811` |
| `specialtyIdentityGates`, `identityPreservedSettlementCents`, `maltingBarleySettlementCents`, `cleanoutEvidenceStatus`, `cleanoutComplete`, `ipPremiumCents`, `failedLotPriceCents`, `stewardshipAudit`, `programmeIdForContract`, `seedSkuGateMet` | `src/farmbench/engine/specialty-contracts.ts:1190,356,498,265,280,227,331,396,594,617` |
| `barleyProteinPctFromNitrogen`, `maltingBarleyQuality` | `src/farmbench/engine/crop-nutrients.ts`; `src/farmbench/engine/crop-quality.ts` |
| `refugeOrderGate`, `seedOrderRefugeCheck`, `requireSeedInventoryForPlantOrder` | `src/farmbench/engine/input-market.ts` |
| Outlet parity | `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` |

## What the source establishes

- The specialty/IP loop has live signing, filing, identity gates, settlement and outlet parity; one exported deadline helper is dead.

## What the source cannot establish

- Whether the specialty premium exceeds the contract's real costs in a 365-day run on a fixed seed.
- Runtime dispatcher success (no probe run).
