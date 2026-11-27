# Stage 3 — Haircut and delay

**Status: haircut is real; the published delay constant does not change cash timing.**

`BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:142`) drives `haircutCents` at `:781-784` on the deferred receivable, and the ledger posts `paidCents` to cash, `haircutCents` to `marketing`, and the full receivable as a `receivables` credit (`:785-811`). The contract's `receivableCents` is zeroed (`:820-834`). This is a genuine 50% loss of the receivable.

`BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:150`) is used only to compute `collectionDay = paymentDay + 30` (`:848-850`) and a notice string (`:912`). Because `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`), `recoverableCents = round(haircutCents × 0) = 0` (`:851-853`), so the `collectionBooking` array stays empty (`:854-871`) and no delayed collection is scheduled. The haircut is written off immediately with a `BUYER_DEFAULT_WRITE_OFF` notice (`:916-927`).

**Finding (medium, source-verified):** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` has no observable cash-timing effect in the default configuration — the prompt's "delay" mechanic is inert. Fix: either set a positive published recovery rate (e.g. 0.25) so a delayed collection is actually booked and `settleDueCollections` lands cash on day+30, or remove the delay constant and document the haircut as an immediate permanent write-off.

Live-caller chain: `settleDueForwardContracts` (`:754`) → `BUYER_DEFAULT_HAIRCUT_PCT` (`:782`) → ledger (`:785`); delay constant (`:850`) → empty `collectionBooking` (`:855`). Source-verified, not runtime-probed.
