# Stage: freshness and forged references

Information path: a `signalRef` handed to a sale or contract rail must resolve
to a persisted, unexpired signal; a guessed or reused one must be rejected
before cash or state changes.

Docs: `lat.md/marketing-channels.md#Advice-led spot decisions`,
`lat.md/information-programs.md#Information dating`,
`lat.md/error-model.md#Tool result codes`.

## Source authorities

- `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (`:488-511`):
  looks up `info.deliveredSignals[signalRef]`, then the legacy
  `info.lastPriceSignal` when its ref matches. Unknown -> `{ ok: false, code:
  'UNKNOWN_ID' }`. `!adviceSignalFresh` -> `{ code: 'STALE_ADVICE' }`. Else
  `{ ok: true, signal }`.
- `src/farmbench/engine/market-advice.ts#adviceSignalFresh` (`:217-228`)
  delegates to `info-state.ts#infoNotExpired`, which is inclusive on the expiry
  day (`info-state.ts:315-325`).
- Expiry is stamped at request time: `makePendingAdviceRequest` sets
  `expires = dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS` (`:332`), with
  `ADVICE_SIGNAL_FRESHNESS_DAYS = 3` (`:60`), and delivery copies it into the
  `PriceSignal` plus `signalExpiry` (`:401-411`).
- Rejection points: `sell_spot` (`markets-tool-sell-spot.ts:154-172`), contract
  basis (`markets.ts:523-552`), HTA (`marketing-contracts.ts#priceHtaContract`
  via `adviceHtaDecision`), `get_advice signalRef` (`info-advice.ts:302-310`)
  and work-order weather signals (`registry-work-orders.ts:586-597`).

## Verified behavior

- A forged/guessed ref never names a signal: the delivered map is keyed by the
  deterministic `signal:advice:<source>:<topic>:<year>:<day>` string, so a guess
  either matches an actually delivered (paid/free) signal or returns
  `UNKNOWN_ID` with no price fields in the result data.
- Reuse of yesterday's signal is allowed only inside the three-day decision
  clock; after it, `STALE_ADVICE` is returned before any ledger posting.
- Both rejection codes are registered tool codes, so they classify as domain
  rejections, not `HARNESS_ERROR` (`tool-codes.ts#TOOL_RESULT_CODES`).
- The dispatcher itself does not reject a forged ref; it routes the call and
  the handler gate rejects it. The prompt's "dispatcher rejects" phrasing is a
  layering shorthand: `runner/dispatcher.ts#invokeTool` is the boundary, the
  code is emitted by `sell_spot`.
- Low gap: the `sell_spot` unknown/stale rejection returns `{ crop, signalRef }`
  without an `enablingTool: 'get_advice'` hint, while its subject-mismatch
  rejection does include one (`markets-tool-sell-spot.ts:162-192`). Recorded as
  F-33-4.

Runtime: not re-probed.
