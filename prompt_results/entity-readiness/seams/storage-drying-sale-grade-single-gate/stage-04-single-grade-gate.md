# Stage 4 - Single grade gate

`effectiveGradeForLot` is meant to be the one grade every outlet consumes - but
`settle_specialty_contract` never calls it and never runs the hold gate.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Shared grade gate | `effectiveGradeForLot` (refusal, crop matrix, bruise, chilling, bin-heating/co-storage risk -> `sample`) | source-verified `src/farmbench/engine/drying.ts:1383-1479` |
| Shared hold gate | `lotGradeHoldQuarantineBlock` | source-verified `src/farmbench/engine/food-safety.ts:553-588` |
| Full consumption gate | `lotConsumptionBlock` = hold + traceability + residue | source-verified `food-safety.ts:858-920` |
| Elevator outlet | applies `effectiveGradeForLot` then mixing grade | source-verified `src/farmbench/tools/registry/logistics.ts:1733-1745` |
| Spot quote | applies `effectiveGradeForLot` | source-verified `src/farmbench/engine/markets.ts:874`, `:1036` |
| Direct channel | applies both | source-verified `src/farmbench/tools/registry/market-channels.ts:187`, `:251` |
| Night limit fill | applies hold + byproduct gate, prices via `spotQuoteForLot` | source-verified `src/farmbench/engine/market-system.ts:1540-1560`, `:1750-1760` |
| Specialty contract | `settle_specialty_contract` uses `lot.grade` directly | source-verified `src/farmbench/tools/registry/markets-specialty.ts:811`, `:1259-1266`, `:1272-1305` |
| Specialty quality inputs | `settledLotPriceCents` with `lotQualityPricingInputs` (DON, moisture, bruise, refusal reason) | source-verified `markets-specialty.ts:1272-1305`, `src/farmbench/engine/market-sale-paths.ts:182-229` |
| Specialty hold gate | absent | source-verified (no `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock` import or call in `markets-specialty.ts`) |
| Caller grade label | not read; `contaminated: true` can only downgrade | source-verified `markets-specialty.ts:1259-1266` |

## Trace

The shared gate resolves the persisted grade through refusal, crop-quality
matrix, bruise/chilling ceilings and the bin-air mycotoxin index (including
co-storage contagion). Every inspected grain outlet applies it - elevator
(`logistics.ts:1738`), spot (`markets.ts:874`), direct (`market-channels.ts:187`)
and Night limit fills (`spotQuoteForLot`). `settle_specialty_contract` resolves
its own grade from `lot.grade` (`markets-specialty.ts:1259-1266`) and prices it
(`:1272-1305`); it applies DON/moisture/refusal dockage through
`lotQualityPricingInputs` but not the bin-heating/chilling dimensions and no
hold/quarantine/traceability/residue gate.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - a signed specialty contract and a matching lot.
- Executed: **pass** - settlement consumes the lot once.
- Effective: **fail** (F1) - a heating, chilled or held lot that spot and the
  elevator grade `sample` can settle here at its persisted grade.
- Observable: **pass** - the result reports the settlement and conditions.
- Durable: **pass** - lot consumed, cash posted.
