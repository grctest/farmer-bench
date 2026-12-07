# Gate 9 — Settled and durable

Verdict: **Pass**.

| Posting | Once-only mechanism | Symbol | Evidence |
|---|---|---|---|
| Storage shrink | one Night loss posting | `postMarketRealizedLoss` (`engine/market-system.ts:630`) | source-verified |
| Heating loss | one Night posting | `engine/market-system.ts:637` | source-verified |
| Drying fee + fuel | one call, ledger lines | `dryBatch` (`tools/registry/storage.ts:1013`, `:1027`) | source-verified |
| Bin prep | one ledger post per call | `prepBin` (`:614`) | source-verified |
| Pest bait | one ledger post | `baitStoragePests` (`engine/storage-logistics.ts:534`) | source-verified |
| Isolation | keyed once per lot/year/day | `postOnceKeyedLedgerEntry` used `tools/registry/storage.ts:1532` | source-verified |
| Explosion loss + liability | one post each | `applyStorageExplosion` (`engine/infrastructure-assets.ts:2292`, `:2302`) | source-verified |
| Cleanup | dead helper (F1) | `cleanStorageStructure` (`:2103`) | source-verified |

Invariants: `assertStateInvariants` (`engine/state/invariants.ts`) is the durable check. NAV includes inventory valuated from persisted lots and structures from condition.
