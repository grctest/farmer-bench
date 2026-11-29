# Stage 4 — Top-up

Verifies a margin deposit posts one cash transfer, raises recorded margin once, and a duplicate posts nothing.

| Claim | Evidence | Class |
|---|---|---|
| Position-open tool exists | `buy_futures` (`tools/registry/markets.ts:869`), `roll_futures` (`advanced-systems.ts:1151`) | source-verified |
| Mark-read tool exists | `get_futures_positions` (`quotes.ts:615`), `get_futures_curve` (`quotes.ts:150`) | source-verified |
| No margin top-up tool | registry search finds no `deposit_margin`, `top_up` or margin-deposit action for futures | source-verified |
| Breach path is liquidation | `enforceFuturesMaintenance:1003-1035` posts settlement, removes the position and emits `MARGIN_LIQUIDATION` | source-verified |
| No actionable deadline/disclosure | no call deadline or enabling tool for a top-up is published by the position read | source-verified |
| Option margin calls exist separately | `financial-lifecycle.ts#postOptionMarginCalls` handles options only, not futures | source-verified |

**Trace:** equity < floor → immediate forced liquidation. There is no agent action to deposit margin and recover the position.
**Verdict:** **FAIL — FMN-01.** The "Exposed" and "Top-up" gates fail; the night call is not recoverable through the public surface.
