# Stage — Saved seed and relicensing — Flower seed and plug SKUs — Partially functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| SAVED_SEED_PRICE_SHARE / relicenseSeedLot live | SV | `input-market.ts:285,467` | PASS |
| Generic license gate live | SV | `varieties.ts#seedLotPlantingEligibility:334` | PASS — SEED_LICENSE_REQUIRED → relicense_seed |
| Flower-specific saved-seed rule | SV | `no flower branch in seedLotPlantingEligibility` | GAP — F-04 |

## Complete trace

- **Tool**: `relicense_seed` enabling tool from the license gate.
- **Schema**: lotId admitted; no caller can flip traitLicensed directly.
- **Availability**: Offered only when SEED_LICENSE_REQUIRED is returned.
- **Handler**: `relicenseSeedLot` returns a new lot record with traitLicensed true.
- **Mutation**: Lot license flag persists; saved seed keeps 0.8 vigor until germ-tested.
- **Night**: No Night caller needed for relicensing.
- **State**: SeedLotState persists license and germ-test fields.
- **Observation**: Untested saved seed warning and enabling tool disclosed at plant order.
- **Ledger**: Saved seed priced at 30% share through the input-market path.

## Open findings for this stage

- `F-04` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. Open finding(s) carried here: `F-04`. No runtime provider or full suite was run.
