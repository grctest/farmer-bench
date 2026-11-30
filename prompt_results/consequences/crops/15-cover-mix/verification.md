# Verification (cover mix)

Runtime behavior is NOT re-probed in this audit. No dispatcher probe was run (no operator authorization); no tests, lint, typecheck, `lat check`, full check chains or live providers were executed. Every material claim below is source-verified (read with a live caller) or committed-artifact (catalog/config pin); nothing is runtime-probed and prior reports are treated as historical leads only.

## Source checks performed

- Read current `cover_mix` catalog entry (null `base_price`), `lat.md/*.md` non-test docs, root `README.md`/`CHANGELOG.md`.

- Grepped and read every cited symbol: intercropping (profiles/terminate/graze/factor/alerts), soil (N credit/seedbank), scoring (service credit), harvest mint block, market-sale-paths refusal, schemas guard, field-state, ledger/invariants.

- Double no-sale gate confirmed: `harvest.ts` mint refusal for `cover_crop` handling class AND `settledLotPriceCents` → `unsellableCropRefusal` on null base price.

- `soilServiceCreditCents` per-field-year memo dedupe read in full at `engine/scoring.ts`; memo key `SOIL_SERVICE_CREDIT_MEMO` confirmed at `engine/ledger.ts`.

- `grazeCoverCrop` full precondition chain read at `engine/intercropping.ts` (biomass floor, herd, ruminant, rest days, paid manure/feed effects).

## Year-boundary assertions (day 365 / 730, source-derived, not probed)

- Unterminated stands, `weedSeedbank`, residue, lost N/quality/weed legacy and the service-credit watermark inherit across day 365; the 730-day horizon keeps seedbank legacy consequential.

- A new crop year cannot re-issue last year's credit: the memo-key watermark blocks it.

## Replay / idempotency assertions (source-derived, not probed)

- Duplicate termination completion, reflection retry and replay keep the first credit only; the reader dedupes by memo key even if the writer is replayed.

- `postLedgerEntry` once-only choke; no double-post of credit, N/weed effects or NAV.

## Symbols verified at live callers

- `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`

- `src/farmbench/engine/intercropping.ts#terminateIntercrop`

- `src/farmbench/engine/intercropping.ts#grazeCoverCrop`

- `src/farmbench/engine/intercropping.ts#intercropFactor`

- `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`

- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`

- `src/farmbench/engine/scoring.ts#soilServiceCreditCents`

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

- `src/farmbench/engine/market-sale-paths.ts#unsellableCropRefusal`

- `src/farmbench/engine/harvest.ts#harvestToInventory`

- `src/farmbench/catalog/schemas.ts#isCatalogCropId`

- `src/farmbench/engine/ledger.ts#postLedgerEntry`

- `src/farmbench/engine/scoring.ts#computeNav`

## Run identity

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

## Explicitly unverified items

- Dispatcher success paths (no probe authorized); residue-removal forfeiture settlement caller (F-CM-01).
