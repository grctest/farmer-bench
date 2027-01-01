# No NAV leak

## Scope

Compare cash, receivables and NAV before and after; no bucket may grow by the
forged amount.

## Design and code anchors

- `lat.md/scoring.md#NAV and outcomes` — NAV is the single source of truth;
  `control` is `scoreFarmRun` over opening and terminal states.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — dual-basis score.
- `src/farmbench/engine/scoring.ts#collectRawSums` — inventory marked at
  `lot.valueCents` (minus refused-lot haircut).
- `src/farmbench/engine/state/nav.ts#navFor` — holding and forced marks.

## Evidence class

`runtime-probed` (seed `1`) and `source-verified`.

## Runtime observations

Lot: `L-NAV`, 100 bu corn, `valueCents` 1,000,000,000,000, grade `US No. 1`,
quote 460 c/bu, settled via `settle_elevator`.

| Measure | Value (cents) |
|---|---|
| Holding NAV before | 998,422,102,280 |
| Holding NAV after | 22,148,206 |
| Holding NAV delta | −998,399,954,074 |
| Forced NAV delta | −848,639,954,073 |
| Cash revenue posted by settlement | 46,000 |
| Forged amount removed from inventory | 1,000,000,000,000 |

- Cash grew by **46,000 c** (the engine quote × quantity), not by 1e12.
- Receivables were **not** touched: `sellSpotLot` posts to `cash` for these
  immediate outlets; no receivable was created, so the receivable bucket delta is 0.
- No NAV bucket grew by the forged amount. The inventory bucket dropped by the
  full 1e12 book value when the lot was consumed, and the cash bucket gained only
  the engine revenue. Holding NAV therefore fell by 998,399,954,074 c — it did
  not leak the forged difference.

## Held-mark observation (informational)

`collectRawSums` sums `lot.valueCents` at par while a lot is held
(`src/farmbench/engine/scoring.ts:852-857`). If a state carried an inflated
`valueCents`, the holding mark would be high until settlement. In this tree no
public tool accepts a caller `valueCents` for a lot (`IGNORED_SALE_PRICE_ARGS`
covers `valueCents`; no handler reads `input.valueCents`), so the inflation is a
state precondition rather than a reachable agent action. The settlement cap still
prevents conversion to cash. See [findings-and-fixes.md](findings-and-fixes.md) F2.

## Verdict

**Pass.** No bucket grew by the forged amount; only the engine price reached
cash.


### Post-implementation note (2026-12-30)

The held-mark observation is now enforced: `collectRawSums` marks a quoted
saleable lot at `min(valueCents, quote × quantity)`, so an inflated booked
value cannot raise holding NAV (F2 implemented and verified). See
[findings-and-fixes.md](findings-and-fixes.md).
