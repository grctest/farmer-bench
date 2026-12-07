# Stage: unit integrity

A root-weight or bunch lot must not be accepted by an outlet that expects
another unit. Docs: `lat.md/marketing-channels.md#Unit-aware crop sale routing`,
`lat.md/flowers.md#Markets and settlement`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `bushelOnlyLotBlock` / `bushelOnlyCropBlock` (`src/farmbench/engine/market-sale-paths.ts:283`, `:307`) |
| Reachable | pass | spot rejects ornamentals (`markets-tool-sell-spot.ts:135-151`) |
| Executed | pass | `NON_BUSHEL_LOT` code returned verbatim |
| Effective | pass | fail-closed for flower lots/crops (`market-sale-paths.ts:289-294`) |
| Observable/recoverable | pass | block reports `expectedUnit: 'bu'` and `actualUnit` |
| Settled/durable | pass | rejection returns unchanged state |
| Repeatable/economical | pass | shared by spot, limit, futures, drying, insurance |

## Per-stage trace

- Redirect is advisory only: `cropSaleRedirectFor` executes no sale and mutates
  no inventory (`src/farmbench/tools/registry/market-sale-redirect.ts:22-55`).
- Root-aware routing: `rootAwareSaleRedirect` extended with `sell_direct`
  (`:41-52`).
- Named-lot mismatch: `NO_SUCH_LOT` echoes the caller lotId (`:30-38`).
- Bushel-only outlets refuse with `NON_BUSHEL_LOT` rather than reinterpreting a
  bunch as a bushel (`market-sale-paths.ts:296-316`).

## Evidence class

source-verified. Runtime "not re-probed".
