# Haircut and delay

## Scope

Are `BUYER_DEFAULT_HAIRCUT_PCT` and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` applied to the real cash timing and amount?

## What the design says

- [[lat.md/marketing-channels]] — "with `BUYER_DEFAULT_HAIRCUT_PCT` pricing a permanent default loss at the published `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` recovery rate".
- A buyer default is a 50% permanent loss on the receivable (`BUYER_DEFAULT_HAIRCUT_PCT = 0.5`), with a 30-day collection delay (`BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30`).

## Source truth

| Constant | Value | Live use | Verdict |
|---|---|---|---|
| `BUYER_DEFAULT_HAIRCUT_PCT` (`marketing-contracts.ts:147`) | 0.5 | `settleDueForwardContracts` line 1023 multiplies `receivableCents` | applied only when a `buyer_default:` marker exists |
| `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` (`marketing-contracts.ts:164`) | 30 | lines 1088 (collection due day) and 1150 (notice text) | never changes cash timing in practice |
| `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` (`marketing-contracts.ts:171`) | 0 | line 1090 multiplies the haircut | forces `collectionBooking = []` |

The haircut arithmetic is real: `haircutCents = Math.round(receivableCents * 0.5)`, `paidCents = receivableCents - haircutCents`, and the ledger posts `cash` debit `paidCents`, `marketing` debit `haircutCents`, `receivables` credit `receivableCents` (lines 1025-1060). The receivable is then zeroed and the contract is marked `settled`.

The delay is effectively a no-op: with `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`, `recoverableCents` is 0 and no `collection` scheduled item is created (`marketing-contracts.ts:1090-1104`). The `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` value only appears in a `COLLECTION_PENDING` notice that can never be emitted.

## Probe evidence (`--seed 1`)

- Probe `B3` (delivery day 10 morning): 100 bu corn deferred-pay → `receivableCents: 46000`.
- Probe `D1` (crafted marker, payment day 20 evening): `cashDelta: 23000`, `acceptedReceivable: 46000`, `scheduledCollections: []`, notices `["BUYER_DEFAULT","BUYER_DEFAULT_WRITE_OFF"]` — the `WRITE_OFF` notice text says "permanently written off under the published buyer-default haircut".
- Probe `B4` (live flow, no marker): `cashDelta: 46000` — the full receivable lands; the haircut constant is never consulted.
- Probe `C1` (365-day walk): no collection row, no haircut.

## Findings

### F-01 (Critical) — the haircut is unreachable in live play

`BUYER_DEFAULT_HAIRCUT_PCT` only drives the posted amount when `(next.programsState?.applications ?? []).includes(buyerDefaultKey(contract.id))` is true (`marketing-contracts.ts:1019-1025`). No code path in `src/` writes `buyer_default:` — see [04-blacklist.md](04-blacklist.md) and [findings-and-fixes.md](findings-and-fixes.md) F-01. Probe `B4` shows the live deferred-pay cycle paying 100% of the receivable; probe `C1` shows the 365-day walk never producing a default.

**Fix:** add a real buyer non-payment event (a seeded draw from buyer standing inside `settleDueForwardContracts` when the payment is due) that writes `buyerDefaultKey(contract.id)` before the haircut read; keep the haircut arithmetic as-is.

### F-07 (Medium) — the 30-day delay never changes cash timing

`BUYER_DEFAULT_COLLECTION_DELAY_DAYS` is applied only to the due date of a `collection` row that is never created because `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`marketing-contracts.ts:1087-1104`). A reader of the docs would expect a 30-day delayed receipt; the code delivers an immediate permanent write-off.

**Fix:** publish the recovery in the observation (`buyerTerms` already has fee-bands; add `buyerDefaultHaircutPct`, `buyerDefaultCollectionDelayDays`, `buyerDefaultCollectionRecoveryPct`) so the agent sees the delay is zero-recovery; or calibrate a non-zero recovery so the delay is real.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **not in live play** — the haircut math is real and posts to the ledger, but the marker is never written; the delay constant has no cash effect because recovery is zero.
