# Stage 1 - Orientation

Does `buildObservation` surface moisture, shrink and drying terms before the
agent markets a lot?

## Trace

The sales slice (`src/farmbench/engine/observe-views.ts:780`) publishes per lot:
`moisturePct` (`:846`), `wetHoldingHours`/`wetHoldingLimitHours` (`:851-852`),
`moistureDiscountCents` and `projectedMoisturePct` from
`moistureSettlementPreview` (`:816-822`, `:853-854`), `mycotoxinRiskIndex`
(`:805-815`), the authoritative `spotQuoteCentsPerUnit` (`:823`, `:855`) and
`enablingTool: 'sell_spot'` (`:870`). The shape is `SaleableLotObservation`
(`observe.ts:1596`).

Shrink and drying fees are **not** itemized in observation; they are computed
inside `sell_spot` at sale time and returned in its result
(`markets-tool-sell-spot.ts:898-908`). The agent can see the moisture preview but
not the exact shrink/fee before calling.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Moisture | `quality.moisturePct` | observe-views.ts:846 | source-verified |
| Moisture discount preview | `moistureSettlementPreview` | observe-views.ts:816-854 | source-verified |
| Wet-holding clock | hours + limit | observe-views.ts:851-852 | source-verified |
| Shrink/fee detail | only in `sell_spot` result | markets-tool-sell-spot.ts:898-908 | source-verified |
| Enabling tool | `sell_spot` | observe-views.ts:870 | source-verified |

## Assessment

Observable for moisture and risk; shrink/drying are disclosed only after the
sale. `manage_storage` (dry/prep status) is the enabling tool for wet lots but is
not surfaced on this row.
