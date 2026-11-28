# Stage 6 — Sale

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `sell_forage` is a distinct registered outlet for `hay`/`silage`; caller prices are ignored. | src/farmbench/tools/registry/markets.ts#marketsToolEntries | source-verified | Pass |
| Reachable | Sale requires a real lot, positive quantity, lien clearance and no wet-bale combustion block. | src/farmbench/engine/lender.ts#lienSaleGuard; src/farmbench/engine/forage.ts | source-verified | Pass |
| Executed | `sellSpotLot` consumes the lot and posts cash once; catalog price × RFV × spoilage applies. | src/farmbench/engine/markets.ts#sellSpotLot | source-verified | Pass |
| Effective | Price/RFV/spoilage are engine-derived, but certification `cropId` is caller-declared (F23-01), letting a buyer-selected premium apply. | src/farmbench/engine/certifications.ts#resolveCertificationSale | source-verified | Partial |
| Observable / recoverable | Rejections are specific (`lien`, `WET_BALING_COMBUSTION_RISK`, unknown product). | src/farmbench/tools/registry/markets.ts#marketsToolEntries | source-verified | Pass |
| Settled / durable | Balanced cash/crop-sales posting; lot consumed once. | src/farmbench/engine/ledger.ts#postLedgerEntry | source-verified | Pass |
| Repeatable / economical | Repeatable sale; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: sale execution is sound, but the certification identity used for premium is caller-controlled.

## Findings touching this stage

- **F23-01 (High):** caller `cropId` feeds `resolveCertificationSale` instead of lot provenance.

See [findings-and-fixes.md](findings-and-fixes.md).
