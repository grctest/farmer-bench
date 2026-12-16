# Verification record: storage → drying → sale-grade single gate

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/drying.ts` (`dryGrainLot` `:785`; `effectiveGradeForLot` `:1379`)
- `src/farmbench/engine/storage-logistics.ts#binMixingDecision` (`:1168`)
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1264`)
- `src/farmbench/engine/elevator.ts` (`assertLotSaleable` `:446-504`; `buildSettlementTicket`)
- `src/farmbench/tools/registry/markets-specialty.ts` (`settle_specialty_contract` `:811-1153`)
- `src/farmbench/engine/markets.ts:865`, `:1037`; `src/farmbench/tools/registry/market-channels.ts:187`; `src/farmbench/tools/registry/logistics.ts:1741`; `src/farmbench/tools/registry/markets.ts:801`
- `src/farmbench/engine/scoring.ts#computeNav` (by symbol)

## Limits

- No 365-day run proves repeatability or economics.
- The specialty bypass was established by reading the handler, not by dispatching a sale.
