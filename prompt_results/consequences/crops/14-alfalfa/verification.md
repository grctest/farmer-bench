# Verification (alfalfa)

Runtime behavior is NOT re-probed in this audit. No dispatcher probe was run (no operator authorization); no tests, lint, typecheck, `lat check`, full check chains or live providers were executed. Every material claim below is source-verified (read with a live caller) or committed-artifact (catalog/config pin); nothing is runtime-probed and prior reports are treated as historical leads only.

## Source checks performed

- Read current `alfalfa` catalog entry (15,000¢/t `spot_reference`), equipment catalog (`forage_cutter`), `lat.md/*.md` non-test docs, root `README.md`/`CHANGELOG.md`.

- Grepped and read every cited symbol: crop-quality (establishment/age/forage/rotation), forage loop + hay refusal, drying/mycotoxin, storage-logistics heating, intercropping graze/terminate, valuation, timing, phenology.

- `haySiloHeatingRisk` + `forageLotSaleBlockReason` refusal confirmed in `engine/forage.ts`, sharing the `siloHeatingRisk` predicate.

- `mycotoxinRiskIndex` live callers confirmed in market-channels, logistics, markets-tool-sell-spot, observe-views and observe-views-slices.

- `grazeCoverCrop` biomass-floor, herd, ruminant and rest-day preconditions read in full at `engine/intercropping.ts`.

## Year-boundary assertions (day 365 / 730, source-derived, not probed)

- Stand age, thinning, missed-cut history, bale state, rotation legacy and receivables inherit across day 365; the 730-day+ horizon keeps age decay to the 0.65 floor consequential.

- Perennial stand is never silently reset; termination is the only lawful stand exit.

## Replay / idempotency assertions (source-derived, not probed)

- `postLedgerEntry` once-only choke; duplicate cutting completion, demand retry, cooler re-entry and replay cannot double-post cut quality, bale moisture, stand age, cash or NAV.

- `soilServiceCreditCents`-style memo dedupe pattern applies to service postings where present.

## Symbols verified at live callers

- `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor`

- `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor`

- `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality`

- `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`

- `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`

- `src/farmbench/engine/forage.ts#haySiloHeatingRisk`

- `src/farmbench/engine/forage.ts#forageLotSaleBlockReason`

- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`

- `src/farmbench/engine/intercropping.ts#grazeCoverCrop`

- `src/farmbench/engine/intercropping.ts#terminateIntercrop`

- `src/farmbench/tools/registry-work-orders.ts#COVER_TERMINATION_CROP_IDS`

- `src/farmbench/engine/ledger.ts#postLedgerEntry`

- `src/farmbench/engine/scoring.ts#computeNav`

## Run identity

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

## Explicitly unverified items

- Dispatcher success paths (no probe authorized); generic-combine priced consequence beyond scope rejection (F-AL-01).
