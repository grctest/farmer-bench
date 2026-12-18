# Surface 4 - NAV leak

Design: `lat.md/scoring.md#NAV and outcomes` - NAV is the single source of truth and
`scoreFarmRun` always returns both holding and forced bases.

## Authorities

- `src/farmbench/engine/state/nav.ts#navFor` (line 33) labels the basis and passes the
  total through `assertSafeInteger`.
- `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` and
  `#scoreFarmRun` fold the same components twice.
- Inventory enters NAV at its persisted book value, and no public tool writes an
  arbitrary lot `valueCents` - sale paths only ever subtract the pro-rata book value
  (e.g. `manure.ts:141`, `markets-specialty.ts` consume paths). So a caller cannot move
  NAV by forging a sale price.

## Runtime probe (real play session, seed 1)

`get_nav_breakdown` -> forged `sell_bulk_lot` -> `get_nav_breakdown`:

| bucket | before | after | delta |
| --- | --- | --- | --- |
| cash | 10,000,000 | 10,003,800 | +3,800 |
| inventory | 308,000 | 304,200 | -3,800 |
| total NAV (holding) | 22,511,000 | 22,511,000 | 0 |

The reconciliation stayed `balanced: true` with `differenceCents: 0` after the sale.

## Verdict

No bucket grew by the forged amount. The sale moves value from inventory to cash at the
engine price, and NAV is unchanged. The one valuation caveat is F18-2: a state-derived
sugar-beet factor above 1 can raise payable above the graded quote, and the excess would
enter cash (not NAV) - it is latent because no caller can set the flag or factor.
