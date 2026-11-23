# Stage 3 — Haircut and delay

The persona's headline claim is a 50% haircut and a 30-day delay. Both constants exist and the haircut arithmetic is real, but the branch is unreachable (no marker writer), the haircut is fully reversed by the later full-value collection, and the delay constant does not drive the timing — a literal `30` does. This stage is the central break in the loop.

## What works

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:51`) is applied to the outstanding receivable at `:508-510`, producing `paidCents = receivableCents - haircutCents` (`:511`) that is actually debited to cash in the balanced posting (`:518-523`). The haircut amount is also debited to `marketing` (`:524-532`), so the books stay balanced. [[lat.md/marketing-channels#Forward contracts and collections]]
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:59`) is exported (with a type-level assertion in `tests/unit/engine/markets-slot-depth.test.ts:296,512`) and its value is used in the human-readable `COLLECTION_PENDING` notice (`:634`).
- The default branch emits distinct, real notices — `BUYER_DEFAULT` (`:616-625`) and `COLLECTION_PENDING` (`:626-637`) — and increments the `defaults` counter (`:604`).
- `forwardDefaultOutcome` (`src/farmbench/engine/transaction-friction.ts:214-239`) publishes a negative result (`netLossCents`, `standingHit: 25`, `salesLiened: true`, `blacklisted: true`) and is used by the *shortfall* default path at `marketing-contracts.ts:865-870`, so default economics are not entirely imaginary.

## What is broken or missing for an AI agent

- **F-01 — the haircut branch cannot fire.** It is gated solely on `(next.programsState?.applications ?? []).includes(buyerDefaultKey(contract.id))` (`marketing-contracts.ts:505-507`). Caller trace for `buyerDefaultKey`: definition `:54-56`, read `:506`, used by `clearBuyerDefaultMarkers` at `:74`, imported by `market-channels.ts:23,124`, and injected only by tests (`tests/unit/engine/markets-slot-depth.test.ts:245,267,348`; `tests/unit/engine/markets-lien-buyer-default.test.ts:225,254`). No production writer exists, so the haircut never touches cash or receivables in a season.
- **F-03 — the "haircut" nets to zero.** The haircut half is re-booked as a full-value delayed collection (`marketing-contracts.ts:571-593,639-649`), and `settleDueCollections` posts `amountCents` in full to cash (`:98-106`). After the 30-day delay the farm has received 100% of the receivable; there is no permanent 50% loss, only a timing shift. The comment at `:568-570` states this explicitly, contradicting the doc framing of `BUYER_DEFAULT_HAIRCUT_PCT` as "pricing default".
- **F-04 — the delay constant is decorative.** The actual due day is `const collectionDay = (contract.paymentDay ?? postingClock.day) + 30` (`marketing-contracts.ts:575`), a literal. `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` appears only in the notice message (`:634`). Changing it to, say, 7 would change what the agent is told but not when cash lands — a textbook uncalibrated/advisory seam.
- `forwardDefaultOutcome.salesLiened` and `.blacklisted` (`transaction-friction.ts:236-237`) are computed but never read in the settlement path; the blacklist is applied by independent literal code at `marketing-contracts.ts:605-609` and `:882-886`. The helper overstates what it governs.

## How to fix

1. Write `buyerDefaultKey` into `programsState.applications` on default (stage 1) so `:505` can see it.
2. Pick one economic meaning and make code, constant and docs agree: either write the haircut off permanently (delete the `collectionBooking` at `:571-593`) or rename the mechanic to "deferred-pay collection delay" and stop calling it a haircut.
3. Replace the literal `+ 30` at `:575` with `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` and add a fixed-seed assertion that cash lands exactly that many days later.
4. Consume `salesLiened`/`blacklisted` from `forwardDefaultOutcome` instead of duplicating literal blacklist pushes.

## Evidence

Source-verified: `marketing-contracts.ts:51,59,505-511,518-539,563-593,616-649,654`; `transaction-friction.ts:196-239`; `market-channels.ts:23,124`; `tests/unit/engine/markets-slot-depth.test.ts:245,251,267,282,286,296`. [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/validity#Calibration and performance]]. Fixed-seed probe unavailable, see folder README.
