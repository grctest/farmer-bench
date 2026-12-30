# Cross-outlet parity

## Scope

Elevator, direct and spot outlets must price the same graded lot consistently.

## Design and code anchors

- `lat.md/marketing-channels.md#Direct channels` — the channel price is handed to
  `settledLotPriceCents`, so standing is applied once.
- `lat.md/marketing-channels.md#Elevator and freight` — each outlet uses
  `settledLotPriceCents` and the canonical grade rate.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — one shared
  price authority for every outlet.
- `src/farmbench/engine/markets.ts#sellSpotLot` — single settlement funnel; clamp
  re-derives the authoritative quote for sample-grade lots.

## Evidence class

`runtime-probed` (seed `1`) and `source-verified`.

## Runtime observations

Same lot on seed `1`: 100 bu corn, quote 460 c/bu, state grade `sample`,
`valueCents` 1e12, caller `grade: "US No. 1"`.

| Outlet | Applied grade | Effective/unit price | Revenue |
|---|---|---|---|
| `sell_spot` | `sample` | 391 (effective), field `priceCentsPerUnit` shows raw 460 | 39,100 |
| `settle_elevator` | `sample` | 391 | 39,100 |
| `sell_direct` (`direct_csa`) | `sample` | 391 settled (shown 434 = 391 × 1.11 standing premium) | 39,100 |

For `US No. 1` lots the same 460 c/bu base quote comes through spot and elevator
at 460, and `direct_csa` at 511 (= 460 × (1 + 22% × 50/100)). The direct premium
is the only difference, and it is engine-derived from the channel catalog and
standing, not caller input.

## Notes

- `sellSpotLot` refuses to settle a sample-grade lot at any price above the
  engine's sample quote even when the caller path passes a state-derived premium
  price; `effectiveGradeForLot(lot) === 'sample'` forces the authoritative quote.
- Unit handling is shared: oilseed pound lots convert on the catalog test weight
  and bunches are rejected by the bushel-only gate.

## Verdict

**Pass.** All three outlets converge on one graded quote authority; direct adds
only its declared engine premium. No outlet can be forced above the graded quote
by a caller mark.

