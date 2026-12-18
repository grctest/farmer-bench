# Stage 4 — Night writer

Question: does the shrink ledger post the loss once and regrade the lot, not merely describe it?

Docs first: `lat.md/finance.md#Night settlement` and `#Ledger` (balanced postings, fixed night
order), `lat.md/finance-night.md#Night finance internals` (auxiliary night settlements),
`lat.md/scoring.md#NAV and outcomes` (NAV reads posted balances).

Verdict: **WORKING** — the Night pass is a real state writer and balanced ledger poster.

## What works (source-verified)

- `src/farmbench/engine/market-system.ts` night block (lines 549–769) is `clock.phase === 'night'`
  gated, so the shrink runs once per 365-day day. It calls the single formula
  `grainNightShrinkLoss` (lines 665–671) — no parallel re-derivation.
- **Physical and book mutation:** `quantity = max(0, lot.quantity - loss - heatingLossBu)` (line
  683), `valueCents = round(quantity * unitValueCents)` (line 701), and `storageLossCents +=
  round(loss * unitValueCents)` (line 702). The persisted `storageQuality.storageLossPct` is
  incremented by `(loss + heatingLossBu) / lot.quantity` (lines 722–736) so downstream outlets read
  the same cumulative loss.
- **Regrade:** `grainGradeAfterAging` plus `settlementGradeAfterStorage` (lines 703–716) produce
  the new grade; `regraded` stamps `lastMarketGradeAgeOrdinal` (lines 717, 745).
- **Ledger posting:** `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` (lines
  143–171) posts a balanced `losses` debit / `inventory` (or `cash`) credit with memo
  `Market realized loss:<category>: <year>-<day>`. The Night block calls it for `storage` (lines
  756–762) and `heating` (lines 763–769). `marketRealizedLossObservation` (lines 173–208) sums
  those postings by category.
- **NAV agreement:** `src/farmbench/engine/scoring.ts#computeNav` (lines 1032–1038) folds
  `collectRawSums`, whose inventory bucket is `sum(lot.valueCents)` (lines 771–779). The Night
  shrink's valueCents cut therefore reduces NAV by exactly the realized loss cents; no separate
  scoring counter can drift.
- Heating is additive and settled in the same quantity adjustment (lines 675–699) with a
  `SILO_HEATING` notice naming the lot and realized loss cents and `enablingTool: 'manage_storage'`.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` remains the single Night writer
  for lots with a `storability` record; the market pass deliberately skips those (`storageQuality`
  guard at lines 722–726), avoiding a second shrink.

## What is broken or missing for an AI agent

1. **No explicit once-key guard.** `postMarketRealizedLoss` posts with a day-category memo and does
   not call `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` (`ledger.ts`). Once-only behaviour rests on
   the phase clock firing the market system once per night; a replayed or double-invoked night tick
   on the same state would post a second `losses` debit. Low-risk but not defence-in-depth. (F7)
2. **No per-lot shrink notice or ledger read.** The `storage` posting is not accompanied by a
   per-lot notice (only `SILO_HEATING` has one), and `marketRealizedLossObservation` has no tool
   caller (grep shows only the engine definition). `get_financial_report` reports aggregate
   income/expense, not the per-lot shrink line. The agent must infer the loss from quantity/value
   changes or `storageLossPct`. (F7)
3. **No weather term in the posted amount.** The ledger records the same staged loss on a rain night
   as on a dry night (F3); this is a correctness-of-model finding, not a posting bug.
4. **Do not confuse this with inventory carry.** `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`
   (line 59) is a separate supply-shock carrying charge posted `storage`/`cash`; it is not the shrink
   ledger. The prior report's statement that the shrink ledger is the finance inventory-carry path
   was incorrect and is corrected here.

## Exact fixes

- `src/farmbench/engine/market-system.ts#postMarketRealizedLoss`: generate a once key from
  category + lot/clock (e.g. `market-realized-loss:<category>:<year>:<day>`) and guard with
  `src/farmbench/engine/ledger.ts#hasLedgerOnceKey` / `#postOnceKeyedLedgerEntry` so a repeated
  night cannot double-post.
- Emit a per-lot shrink notice (lot id, `lossBu`, realized cents, `branch`, posting id) alongside
  the `storage` posting, and expose `marketRealizedLossObservation` through a read-only tool in
  `src/farmbench/tools/registry/observability.ts`.
- Keep `computeNav`'s `sum(lot.valueCents)` inventory bucket; add a regression assertion (docs/test
  owner) that the shrink posting's `losses` debit equals the sum of Night lot value cuts.

Evidence: source-verified. No runtime dispatcher probe was run.
