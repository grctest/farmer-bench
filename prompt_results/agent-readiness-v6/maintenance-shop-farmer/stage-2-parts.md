# Stage 2 - Parts (order, lead time, on-hand)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_shop action=order` in `shopToolEntries`; `partId`/`part_id` alias read via `stringArgAny`. |
| Reachable | pass | Requires cash; `SHOP_PARTS` is the closed part authority. |
| Executed | pass | `src/farmbench/engine/shop.ts#orderParts` validates the part id, integral quantity >= 1, the `MAX_PARTS_LINES` line cap, cash, then posts `repairs`/`cash` through `postLedgerEntry`. |
| Effective | pass | Arrival is `addInfoDays(now, profile.leadDays)`; `src/farmbench/engine/shop.ts#onHandParts` excludes in-transit stock until the arrival ordinal, so a part cannot be used early. |
| Observable / recoverable | pass | `manage_shop status` lists parts with `arrivesDay`/`arrivesYearIndex`; insufficient funds returns `INSUFFICIENT_FUNDS` without mutation. |
| Settled / durable | pass | Cash and ledger agree (`accountBalanceCents(ledger,'cash')`); duplicate lines merge by `partId`. |
| Repeatable / economical | pass (technical) | Repeat orders accumulate quantity; the `arrivesDay ?? arrival` rule keeps the first promised arrival. |

## Trace

- Tool/action: `manage_shop {action:'order', partId, quantity}`.
- Registration/availability: `shopToolEntries`.
- Handler: `invoke` case `order` -> `orderParts`.
- Engine mutation: parts line quantity/arrival + ledger posting.
- Night caller: none.
- Persisted state/invariants: `ShopState.parts` bounded by `assertShopState` (12 lines, non-negative quantities).
- Observation/alert: shop status.
- Ledger/NAV: `repairs` debit, `cash` credit.
- Exact symbols: `orderParts`, `onHandParts`, `SHOP_PARTS`, `MAX_PARTS_LINES`.

## Notes

Year boundary is handled by ordinal arithmetic in `onHandParts` (`arrivesYearIndex * 365 + arrivesDay`). No defect found.
