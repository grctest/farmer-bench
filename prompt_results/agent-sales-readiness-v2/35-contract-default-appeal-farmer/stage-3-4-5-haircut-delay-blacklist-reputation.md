# Stages 3–5: Haircut, delay, blacklist, reputation

## Stage 3 — Haircut and delay

| Field | Value |
|---|---|
| Haircut | `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`marketing-contracts.ts:148`) |
| Applied | `839-869` when `buyerDefaults` is true |
| Delay | `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`156`) |
| Recovery | `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`163`) |
| Evidence class | source-verified |

The haircut is applied to the receivable before cash is posted: `paidCents = receivable - haircut`, with the haircut debited to `marketing` and the full receivable credited (`839-869`). This is real.

The delay is inert: a delayed collection is only scheduled when `recoverableCents = round(haircut * 0) > 0` (`909-929`), which never happens. `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` therefore never changes when cash lands (F35-3).

## Stage 4 — Blacklist

| Field | Value |
|---|---|
| Marker | `buyerDefaultKey(id) = buyer_default:<id>` (`151-153`) |
| Writers | **none** (only the definition `152` and the reader `183`/`837`; `rg "buyer_default:"`) |
| Blacklist writer | `marketing-contracts.ts:941-945`, inside the `buyerDefaults` branch |
| Consumers | `signForwardContract` refuses blacklisted buyers (`479-491`); `buyerStandingBlock` (`buyer-standing.ts:140`) |
| Evidence class | source-verified |

Because no code writes the marker, `buyerDefaults` is always false, so the blacklist append at `941-945` never executes. The marker also gates the 50% haircut. This one missing writer disables the haircut branch, the blacklist and (downstream) the appeal (F35-1).

## Stage 5 — Reputation

| Field | Value |
|---|---|
| Engine | `recordDefaultReputation` (`reputation.ts:266-278`) |
| Callers | buyer-default branch `marketing-contracts.ts:999`; seller shortfall `1364-1368` |
| Effect | -25 (or -30 if loss > 100,000c) via `adjustReputation` |
| Observable | reputation in observation (`observe-views.ts:3699-3712`) |
| Evidence class | source-verified |

The seller-shortfall caller is reachable and does lower reputation. The buyer-default caller is unreachable. The loss is priced into future terms through the reputation multipliers, so where it runs it is observable and priced.
