# Verification (sugar beet)

Runtime behavior is NOT re-probed in this audit. No dispatcher probe was run (no operator authorization); no tests, lint, typecheck, `lat check`, full check chains or live providers were executed. Every material claim below is source-verified (read with a live caller) or committed-artifact (catalog/config pin); nothing is runtime-probed and prior reports are treated as historical leads only.

## Source checks performed

- Read current `sugar_beet` catalog entry, equipment catalog (`beet_defoliator_lifter`), `lat.md/*.md` non-test docs, root `README.md`/`CHANGELOG.md`.

- Grepped and read every cited `src/...#symbol`: timing curves, phenology, crop-quality (sugar/holding/protect), storage registry (`protectClampPaid`), machinery scope, market-sale-paths, elevator, ledger/scoring/invariants.

- `protectClampPaid` registration confirmed in `storageToolEntries`; `protectClampLot` import confirmed at `tools/registry/storage.ts`.

- `rootHoldingWindowStatus` readers confirmed at `tools/registry/observability.ts` and `observe-views-slices.ts`.

- `CONTRACT_GATED_CROPS` alias and 0.8x fallback copy confirmed at `timing-curves.ts` and `observability.ts`.

## Year-boundary assertions (day 365 / 730, source-derived, not probed)

- Failed stands, `rotationPathogenPressure`, clamp stamps, sample lots and receivables inherit into the new crop year; no silent reset.

- 730-day horizon keeps the three-year rotation pressure consequential for the follower stand.

- Service/settlement keys and the 0.95 cumulative-loss cap prevent double-counting across rollover.

## Replay / idempotency assertions (source-derived, not probed)

- `postLedgerEntry` is the once-only choke; duplicate scheduler completion, reflection retry and replay cannot double-post tare, rot, grade, cash or NAV.

- Clamp protection applies +0.1 storability once (0.95 cap); a second call cannot stack beyond the cap or recharge for free.

## Symbols verified at live callers

- `src/farmbench/engine/timing-curves.ts#contractSaleMode`

- `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`

- `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`

- `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`

- `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`

- `src/farmbench/engine/crop-quality.ts#sugarBeetValueFactorForMeasuredQuality`

- `src/farmbench/engine/crop-quality.ts#rootHoldingDays`

- `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus`

- `src/farmbench/engine/crop-quality.ts#protectClampLot`

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`

- `src/farmbench/tools/registry/storage.ts#protectClampPaid`

- `src/farmbench/tools/registry/storage.ts#PROTECT_CLAMP_COST_CENTS`

- `src/farmbench/engine/machinery.ts#headerCoversCrop`

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

- `src/farmbench/engine/ledger.ts#postLedgerEntry`

- `src/farmbench/engine/scoring.ts#computeNav`

## Run identity

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

## Explicitly unverified items

- Dispatcher success paths (no probe authorized); defoliation-timing-to-grade pricing caller (F-SB-01); plow-obligation enforcer (F-SB-02).
