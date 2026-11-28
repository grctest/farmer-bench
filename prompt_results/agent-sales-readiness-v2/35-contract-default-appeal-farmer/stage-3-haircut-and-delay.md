# Stage 3 — Haircut and delay

Design intent: a default must take a 50% haircut and a published delay must change cash timing.

**Status: haircut is real; the delay constant does not change cash timing. (source-verified)**

`BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:142`) drives `haircutCents` at `:781-784`; the ledger posts `paidCents` to cash, `haircutCents` to `marketing`, and the full receivable as a `receivables` credit (`:785-811`), then zeroes `receivableCents` (`:820-834`). A genuine 50% loss.

`BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:150`) only computes `collectionDay = paymentDay + 30` (`:848-850`) and a notice string (`:912`). Since `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`), `recoverableCents = round(haircutCents × 0) = 0` (`:851-853`), the `collectionBooking` array stays empty (`:854-871`), and the haircut is written off immediately with a `BUYER_DEFAULT_WRITE_OFF` notice (`:916-927`).

**Finding (medium, source-verified):** the delay constant has no observable cash-timing effect — the mechanic is inert. Fix: set a positive published recovery rate (e.g. 0.25) so a delayed collection is booked and `settleDueCollections` lands cash on day+30, or remove the delay constant and document an immediate permanent write-off.

Live chain: `settleDueForwardContracts` (`:754`) → haircut (`:782`) → ledger (`:785`); delay (`:850`) → empty `collectionBooking` (`:855`).
